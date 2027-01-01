#!/usr/bin/env python3
"""Append-only project events in Git; rebuildable SQLite3 projections (no server)."""
import argparse
import datetime as dt
import hashlib
import json
import re
import sqlite3
import subprocess
import time
import uuid
from pathlib import Path

UID = re.compile(r"^[a-z][a-z0-9-]*(?:\.[a-zA-Z0-9_-]+)+$")
EVENT = re.compile(r"^event\.[0-9a-f]{32}$")
STATES = ("planned", "active", "blocked", "qualified", "released", "done", "cancelled")
FIELDS = {"uid", "entity", "op", "at", "state", "summary", "reason", "ref", "next", "related"}


def git(*args):
    return subprocess.check_output(["git", *args], text=True).strip()


def valid_uid(value):
    return isinstance(value, str) and UID.fullmatch(value) is not None


def validate(e, path, *, historical=False):
    if not isinstance(e, dict) or set(e) != FIELDS:
        raise ValueError(f"Invalid event fields: {path}")
    # New appends retain UUID + matching filename. Existing connector-authored
    # records have namespaced IDs and, occasionally, a distinct source filename.
    event_uid = e["uid"]
    legacy_id = historical and valid_uid(event_uid) and event_uid.startswith("event.") and valid_uid(path.stem) and path.stem.startswith("event.")
    if not legacy_id and (not isinstance(event_uid, str) or not EVENT.fullmatch(event_uid) or path.stem != event_uid):
        raise ValueError(f"Invalid event UID / filename: {path}")
    if not valid_uid(e["entity"]) or e["entity"].startswith("event."):
        raise ValueError(f"Invalid entity UID: {path}")
    if type(e["op"]) is not int or e["op"] not in (1, 2) or e["state"] not in STATES:
        raise ValueError(f"Invalid operation/state: {path}")
    if not isinstance(e["at"], str) or not e["at"].endswith("Z"):
        raise ValueError(f"UTC timestamp required: {path}")
    stamp = dt.datetime.fromisoformat(e["at"].replace("Z", "+00:00"))
    if stamp.utcoffset() != dt.timedelta(0):
        raise ValueError(f"UTC timestamp required: {path}")
    if not isinstance(e["ref"], str) or not re.fullmatch(r"[a-f0-9]{40}", e["ref"]):
        raise ValueError(f"Exact Git SHA required: {path}")
    for name in ("summary", "reason", "next"):
        if not isinstance(e[name], str) or len(e[name]) > 2000 or (name != "next" and not e[name].strip()):
            raise ValueError(f"Invalid {name}: {path}")
    if not isinstance(e["related"], list):
        raise ValueError(f"Invalid related entity UIDs: {path}")
    if historical:
        # Legacy raw commit SHAs are evidence links, not entity IDs. Normalize
        # only in the rebuildable SQLite projection. Never rewrite Git events.
        related = [("commit." + u if isinstance(u,str) and re.fullmatch(r"[a-f0-9]{40}",u) else u) for u in e["related"]]
        if not all(valid_uid(u) for u in related):
            raise ValueError(f"Invalid related entity UIDs: {path}")
        return dict(e, related=list(dict.fromkeys(u for u in related if u != e["entity"])))
    if not all(valid_uid(u) for u in e["related"]):
        raise ValueError(f"Invalid related entity UIDs: {path}")
    if len(set(e["related"])) != len(e["related"]) or e["entity"] in e["related"]:
        raise ValueError(f"Duplicate/self related UID: {path}")
    return e


def append(root, a):
    ref = a.ref or git("rev-parse", "HEAD")
    # Ref is an evidence pointer, not the commit that will eventually contain the event.
    ref = git("rev-parse", "--verify", ref + "^{commit}")
    e = dict(uid="event." + uuid.uuid4().hex, entity=a.entity, op=a.op,
             at=dt.datetime.now(dt.timezone.utc).isoformat(timespec="microseconds").replace("+00:00", "Z"),
             state=a.state, summary=a.summary, reason=a.reason, ref=ref,
             next=a.next, related=a.related)
    directory = root / "android-vr" / "context-events"
    directory.mkdir(parents=True, exist_ok=True)
    p = directory / (e["uid"] + ".json")
    validate(e, p)
    with p.open("x", encoding="utf-8") as f:
        json.dump(e, f, ensure_ascii=False, indent=2)
        f.write("\n")
    return p.relative_to(root), e


def connect(path):
    db = sqlite3.connect(path, timeout=15)
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA foreign_keys=ON")
    db.execute("PRAGMA journal_mode=WAL")
    db.executescript("""
        CREATE TABLE IF NOT EXISTS events(
            uid TEXT PRIMARY KEY, entity TEXT NOT NULL, op INTEGER NOT NULL,
            at TEXT NOT NULL, state TEXT NOT NULL, summary TEXT NOT NULL,
            reason TEXT NOT NULL, ref TEXT NOT NULL, next TEXT NOT NULL,
            digest TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS relations(
            event_uid TEXT NOT NULL REFERENCES events(uid) ON DELETE CASCADE,
            related_uid TEXT NOT NULL, PRIMARY KEY(event_uid,related_uid));
        CREATE INDEX IF NOT EXISTS events_entity_time ON events(entity,at DESC,uid DESC);
        CREATE INDEX IF NOT EXISTS events_time ON events(at DESC,uid DESC);
        CREATE INDEX IF NOT EXISTS relations_related ON relations(related_uid,event_uid);
    """)
    # Preserve existing cache records: strict old files used the same UID
    # and filename. Distinguish source identity from declared event UID.
    if "source_name" not in {r[1] for r in db.execute("PRAGMA table_info(events)")}:
        db.execute("ALTER TABLE events ADD COLUMN source_name TEXT")
        db.execute("UPDATE events SET source_name=uid || '.json' WHERE source_name IS NULL")
        db.commit()
    db.execute("CREATE UNIQUE INDEX IF NOT EXISTS events_source_name ON events(source_name)")
    return db


def sync(db, root):
    t = time.perf_counter()
    d = root / "android-vr" / "context-events"
    db.execute("BEGIN IMMEDIATE")
    old = {r["source_name"]:r["digest"] for r in db.execute("SELECT source_name,digest FROM events")}
    seen = set()
    changed = unchanged = 0
    # Separate immutable JSON files merge additively across branches.
    # Only new objects are parsed/inserted; the digest catches illicit edits.
    for path in sorted(d.glob("event.*.json")):
        source_name = path.name
        raw = path.read_bytes()
        digest = hashlib.sha256(raw).hexdigest()
        seen.add(source_name)
        if old.get(source_name) == digest:
            unchanged += 1
            continue
        if source_name in old:
            raise ValueError(f"Immutable event edited: {path}; append a new event instead.")
        e = validate(json.loads(raw), path, historical=True)
        db.execute("""INSERT INTO events(uid,entity,op,at,state,summary,reason,ref,next,digest,source_name)
                      VALUES(:uid,:entity,:op,:at,:state,:summary,:reason,:ref,:next,:digest,:source_name)""",
                   dict(e,digest=digest,source_name=source_name))
        db.executemany("INSERT INTO relations VALUES(?,?)", ((e["uid"],k) for k in e["related"]))
        changed += 1
    removed = set(old) - seen
    # A different branch may legitimately not contain events of another branch.
    # Remove only from the rebuildable cache, never from Git event files.
    db.executemany("DELETE FROM events WHERE source_name=?", ((u,) for u in removed))
    db.commit()
    return dict(total=len(seen), inserted=changed, unchanged=unchanged,
                absent_from_worktree=len(removed), seconds=round(time.perf_counter()-t,5))


def query(db, a, latest=False):
    where, args = [], []
    if a.entity:
        if not valid_uid(a.entity):
            raise ValueError("Invalid --entity UID")
        where.append("(e.entity=? OR EXISTS(SELECT 1 FROM relations r WHERE r.event_uid=e.uid AND r.related_uid=?))")
        args.extend([a.entity,a.entity])
    if a.prefix:
        where.append("substr(e.entity,1,length(?))=?")
        args.extend([a.prefix,a.prefix])
    filt = (" WHERE "+" AND ".join(where)) if where else ""
    cols = "uid,entity,op,at,state,summary,reason,ref,next"
    if latest:
        outer = " AND " + " AND ".join(where) if where else ""
        if a.open:
            outer += " AND state NOT IN ('released','done','cancelled')"
        sql = f"""WITH ranked AS (SELECT e.*, row_number() OVER
                  (PARTITION BY entity ORDER BY at DESC,uid DESC) AS n FROM events e)
                  SELECT {cols} FROM ranked e WHERE n=1{outer} ORDER BY at DESC,uid DESC LIMIT ?"""
    else:
        sql = f"SELECT {cols} FROM events e{filt} ORDER BY at DESC,uid DESC LIMIT ?"
    rows = [dict(r) for r in db.execute(sql, [*args, a.limit])]
    for e in rows:
        e["related"] = [r[0] for r in db.execute("SELECT related_uid FROM relations WHERE event_uid=? ORDER BY related_uid",(e["uid"],))]
    return rows


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--db", type=Path, help="Local rebuildable SQLite path (default Git-dir)")
    sub=p.add_subparsers(dest="cmd", required=True)
    a=sub.add_parser("append", help="Create a new immutable event file")
    a.add_argument("--entity",required=True)
    a.add_argument("--op",type=int,choices=(1,2),required=True)
    a.add_argument("--state",choices=STATES,required=True)
    a.add_argument("--summary",required=True)
    a.add_argument("--reason",required=True)
    a.add_argument("--ref",help="Evidence commit/ref (default HEAD)")
    a.add_argument("--next",default="")
    a.add_argument("--related",action="append",default=[])
    sub.add_parser("sync",help="Incrementally update the local cache")
    for command in ("recent","state"):
        q=sub.add_parser(command)
        q.add_argument("--entity",help="Exact entity including events related to it")
        q.add_argument("--prefix",help="Filter entity UID prefix, e.g. work.game.")
        q.add_argument("--limit",type=int,choices=range(1,201),default=20)
        q.add_argument("--compact",action="store_true",help="Print compact one-line-per-event context")
        if command=="state": q.add_argument("--open",action="store_true",help="Exclude completed/released/cancelled entities")
    a=p.parse_args()
    root=Path(git("rev-parse","--show-toplevel"))
    if a.cmd=="append":
        path,e=append(root,a)
        print(json.dumps({"path":str(path),"event":e},ensure_ascii=False,indent=2))
        return
    db_path=a.db or Path(git("rev-parse","--absolute-git-dir"))/"contact-context.sqlite"
    with connect(db_path) as db:
        result={"sync":sync(db,root)}
        if a.cmd in ("recent","state"):
            t=time.perf_counter()
            result["events"]=query(db,a, latest=a.cmd=="state")
            result["query_seconds"]=round(time.perf_counter()-t,5)
        if a.cmd in ("recent","state") and a.compact:
            for e in result["events"]:
                print(f"{e['entity']} | {e['op']} | {e['state']} | {e['ref'][:7]} | {e['summary']} | {e['next']}")
        else:
            print(json.dumps(result,ensure_ascii=False,indent=2))


if __name__=="__main__":
    main()

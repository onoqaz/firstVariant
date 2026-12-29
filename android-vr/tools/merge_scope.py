#!/usr/bin/env python3
"""Read-only Git cut planner: compare independently prepared packets, report actual shared paths.

No dependency graph, network, refs, checkout, or merge. A shared path is a review
candidate, NOT a proven conflict. Run git fetch through the normal workflow
before invoking this tool.
"""
import argparse
from collections import defaultdict
import json
import subprocess
import time


def git(*args):
    return subprocess.check_output(["git", *args])


def resolve(ref):
    return git("rev-parse", "--verify", ref + "^{commit}").decode().strip()


def lane(spec):
    name, eq, span = spec.partition("=")
    start, dots, end = span.partition("..")
    if not name or not eq or not dots or not start or not end:
        raise ValueError("Use NAME=BASE..HEAD for each independent packet")
    a, b = resolve(start), resolve(end)
    if subprocess.run(["git", "merge-base", "--is-ancestor", a, b], check=False).returncode != 0:
        raise ValueError(f"{name}: base is not an ancestor of head; choose exact packet base")
    # No rename detector needed: Git's old/new paths both appear for a rename,
    # which conservatively preserves both ownership/conflict candidates.
    raw = git("diff", "--name-only", "--no-renames", "--no-relative", "-z", a, b)
    paths = sorted(set(p.decode("utf-8") for p in raw.split(b"\x00") if p))
    return dict(name=name,base=a,head=b,paths=paths)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("lanes", nargs="+", metavar="NAME=BASE..HEAD")
    p.add_argument("--json", action="store_true", help="Output full JSON including every changed path")
    a=p.parse_args()
    t=time.perf_counter()
    packets=[lane(s) for s in a.lanes]
    if len({x["name"] for x in packets})!=len(packets):
        raise ValueError("Lane names must be unique")
    paths=defaultdict(list)
    for x in packets:
        for f in x["paths"]:
            paths[f].append(x["name"])
    shared=[dict(path=f,lanes=names) for f,names in paths.items() if len(names)>1]
    shared.sort(key=lambda x:(-len(x["lanes"]),x["path"]))
    stats=dict(packets=packets,path_edits=sum(len(x["paths"]) for x in packets),
               unique_paths=len(paths),shared_paths=len(shared),shared=shared,
               seconds=round(time.perf_counter()-t,4))
    if a.json:
        print(json.dumps(stats,ensure_ascii=False,indent=2))
    else:
        for x in packets:
            print(f'{x["name"]}: {len(x["paths"])} paths ({x["head"][:7]})')
        print(f'{stats["unique_paths"]} unique paths, {stats["shared_paths"]} shared review candidates, {stats["seconds"]}s')
        for x in shared:
            print(f'{x["path"]}: {", ".join(x["lanes"])}')


if __name__=="__main__":
    main()

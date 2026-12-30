#!/usr/bin/env python3
"""Stage one historical genuine QA fixture archive, never a release receipt."""
import argparse
import datetime as dt
import hashlib
import io
import json
import os
from pathlib import Path, PurePosixPath
import re
import shutil
import subprocess
import tempfile
import zipfile

from release_proof import HEX, gh_api, valid_run, valid_job, valid_artifact

ARTIFACT_NAME = "contact-campaign-fixtures"
UPLOAD_STEP = "Upload genuine campaign checkpoints (optional QA evidence)"
REQUIRED_STEPS = ("Typecheck and browser tests in Docker", "Write exact release manifest",
                  "Upload verified player build", UPLOAD_STEP)
HANDLES = frozenset(("career-04","career-19","career-20","career-25","mobile-wire",
                     "mobile-scope","mobile-x2","mobile-ntc","mobile-trim","mobile-timing",
                     "portable-25-purchase-3"))
MAX_ZIP = 10 * 1024 * 1024
MAX_RAW = 5 * 1024 * 1024
MAX_MANIFEST = 128 * 1024


def require(ok, message):
    if not ok:
        raise ValueError(message)


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def validate_pin(pin, repo):
    require(isinstance(pin, dict) and set(pin) == {"schema","source","artifactId","zipSha256"} and pin["schema"] == 1,
            "invalid fixture source pin")
    source = pin["source"]
    require(isinstance(source, dict) and set(source) == {"repository","sha","runId","attempt","job"}
            and source["repository"] == repo and source["job"] == "docker-qa"
            and HEX.fullmatch(source.get("sha") or "") and re.fullmatch(r"[1-9][0-9]*",source.get("runId") or "")
            and re.fullmatch(r"[1-9][0-9]*",source.get("attempt") or ""),
            "fixture pin not the requested repository/run/attempt/sha")
    require(type(pin["artifactId"]) is int and pin["artifactId"] > 0
            and re.fullmatch(r"[0-9a-f]{64}",pin.get("zipSha256") or ""), "invalid artifact identity")
    return source


def verify_remote(pin, repo, api):
    source = validate_pin(pin, repo)
    rid, attempt = int(source["runId"]), int(source["attempt"])
    repo_id = api("")["id"]
    workflow = api("/actions/workflows/contact-ci.yml")["id"]
    run = api(f"/actions/runs/{rid}")
    require(valid_run(run,repo,repo_id,workflow,source["sha"]) and run["run_attempt"] == attempt,
            "source is not exact trusted successful workflow attempt")
    jobs = api(f"/actions/runs/{rid}/attempts/{attempt}/jobs?per_page=100").get("jobs",[])
    actual = [j for j in jobs if valid_job(j,run,source["job"],REQUIRED_STEPS)]
    require(len(actual) == 1, "missing unskipped original full/test/upload job")
    artifacts = [a for a in api(f"/actions/runs/{rid}/artifacts?name={ARTIFACT_NAME}&per_page=100").get("artifacts",[])
                 if a.get("name") == ARTIFACT_NAME and a.get("id") == pin["artifactId"]]
    require(len(artifacts) == 1, "missing exact fixture artifact")
    a = artifacts[0]
    require(valid_artifact(a,run,repo_id,actual[0],dt.datetime.now(dt.timezone.utc),ARTIFACT_NAME,UPLOAD_STEP),
            "fixture artifact expired, untrusted, or wrong attempt")
    require(a["digest"] == "sha256:"+pin["zipSha256"] and a["size_in_bytes"] <= MAX_ZIP,
            "fixture ZIP digest/size differs from approved pin")
    return a


def fetch_zip(repo, artifact):
    p = subprocess.run(["gh","api","--method","GET",f"repos/{repo}/actions/artifacts/{artifact['id']}/zip"],
                       check=True,capture_output=True,timeout=60)
    require(len(p.stdout) == artifact["size_in_bytes"] and len(p.stdout) <= MAX_ZIP,
            "downloaded ZIP size mismatch")
    return p.stdout


def read_bundle(pin, raw):
    source = pin["source"]
    require(len(raw) <= MAX_ZIP and digest(raw) == pin["zipSha256"], "fixture ZIP digest mismatch")
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        infos = [i for i in z.infolist() if not i.is_dir()]
        require(len(infos) == 1+len(HANDLES) and len({i.filename for i in infos}) == len(infos),
                "duplicate or unexpected archive entries")
        require(sum(i.file_size for i in infos) <= MAX_MANIFEST+MAX_RAW*len(HANDLES),
                "archive contents oversized")
        for i in infos:
            p = PurePosixPath(i.filename)
            require(not p.is_absolute() and ".." not in p.parts and "\\" not in i.filename
                    and (i.external_attr >> 16) & 0o170000 != 0o120000,
                    "unsafe fixture ZIP path or symlink")
        roots = [i.filename for i in infos if i.filename == "manifest.json" or i.filename.endswith("/manifest.json")]
        require(len(roots) == 1, "missing or duplicate manifest")
        mf = roots[0]
        prefix = mf.removesuffix("manifest.json")
        canonical_prefix = f"{source['runId']}-{source['attempt']}-{source['sha'][:12]}/"
        require(prefix in ("",canonical_prefix) and z.getinfo(mf).file_size <= MAX_MANIFEST, "unexpected manifest path/size")
        mf_raw = z.read(mf)
        manifest = json.loads(mf_raw)
        require(manifest.get("schema") == 1 and manifest.get("kind") == "normal-campaign-qa-checkpoints"
                and manifest.get("source") == source, "manifest identity mismatch")
        proof = manifest.get("proof") or {}
        require(proof == {"fullBrowserPassed":True,"markers":92,
                          "validation":"production loadSave at source SHA","notReleaseReceipt":True},
                "source was not the approved actual full campaign")
        rows = manifest.get("fixtures")
        require(isinstance(rows,list) and len(rows) == len(HANDLES)
                and {row.get("handle") for row in rows} == HANDLES, "missing/extra fixture handles")
        expected = {mf} | {prefix+name+".json" for name in HANDLES}
        require(set(i.filename for i in infos) == expected, "unexpected archive file or nested path")
        files = {"manifest.json":mf_raw}
        for row in rows:
            handle = row["handle"]; name = handle+".json"
            info = z.getinfo(prefix+name)
            require(row.get("file") == name and type(row.get("bytes")) is int
                    and 0 < info.file_size == row["bytes"] <= MAX_RAW, "wrong raw path/size")
            raw_save = z.read(info)
            require(digest(raw_save) == row.get("sha256") and re.fullmatch(r"[0-9a-f]{64}",row.get("sourceSlotSha256") or ""),
                    "raw save digest mismatch")
            expected_method = "ui-download-matches-dual-slots" if handle == "portable-25-purchase-3" else "normal-ui-dual-slots"
            require(row.get("method") == expected_method, "invalid capture method")
            state = json.loads(raw_save)
            require(not state.get("practice") and state.get("debugActivity") is None
                    and state.get("orderUid") == row.get("orderUid") and state.get("phase") == row.get("phase")
                    and state.get("xp") == row.get("xp")
                    and len(state["history"]) == row.get("history") == row.get("completed") == len(state["completed"])
                    and len((state.get("purchaseCareer") or {}).get("reports") or []) == row.get("purchaseReports"),
                    "raw save does not match manifest state")
            files[name] = raw_save
    receipt = {"schema":1,"source":source,"artifactId":pin["artifactId"],"zipSha256":pin["zipSha256"],
               "workflowConclusion":"success","manifestSha256":digest(files["manifest.json"])}
    return files, receipt


def stage(files, receipt, dest):
    dest = Path(dest)
    require(not dest.exists(), "verified fixture stage already exists; no overwrite")
    dest.parent.mkdir(parents=True,exist_ok=True)
    tmp = Path(tempfile.mkdtemp(prefix=".verified-fixture-",dir=dest.parent))
    try:
        for name, raw in files.items():
            with (tmp/name).open("xb") as f:
                f.write(raw)
        with (tmp/"verified-source.json").open("x",encoding="utf-8") as f:
            json.dump(receipt,f,sort_keys=True,indent=2)
            f.write("\n")
        tmp.rename(dest)
    finally:
        if tmp.exists(): shutil.rmtree(tmp)


# Experimental partition is selected only for its own changed inputs or an
# explicit dispatch. An unavailable/expired source never produces a green
# save-compat job: the project is omitted with an explicit nonqualification,
# while the existing full release policy is untouched.
PROBE_COMMON_PATHS = ("android-vr/ci/campaign-fixture-source.json",
                      "android-vr/ci/campaign_fixture_source.py",
                      "android-vr/qa/system/historicalCampaign.mjs",
                      "android-vr/ci/family_proof.py",
                      ".github/workflows/contact-ci.yml")
PROBE_PROJECTS = ("save-compat","mobile-restore","career-purchase","career-compatibility","save-ownership","save-recovery","career-practice","career-tuning")
# The secure local origin helper is shared only by these two partitions.
PROBE_PROJECT_PATHS = {name: ("android-vr/qa/system/qaLocalOrigin.mjs",) for name in ("save-compat","save-ownership")}


def probe_requested(sha,event,branch,project=None):
    if event == "workflow_dispatch":
        return True
    try:
        root = subprocess.run(["git","rev-parse","--show-toplevel"],check=True,capture_output=True,timeout=15).stdout.decode().strip()
        if branch == "main" and event == "push":
            payload=json.loads(Path(os.environ["GITHUB_EVENT_PATH"]).read_text(encoding="utf-8"))
            base=payload.get("before","")
        else:
            base=subprocess.run(["git","merge-base",sha,"refs/remotes/origin/main"],cwd=root,
                                check=True,capture_output=True,timeout=30).stdout.decode().strip()
        if not HEX.fullmatch(base) or base == "0"*40:
            return False
        projects = PROBE_PROJECTS if project is None else (project,)
        require(all(name in PROBE_PROJECTS for name in projects), "unknown historical project")
        paths = (*PROBE_COMMON_PATHS,*(f"android-vr/qa/system/{name}.spec.mjs" for name in projects),
                 *(path for name in projects for path in PROBE_PROJECT_PATHS.get(name,())))
        result=subprocess.run(["git","diff","--quiet","--no-renames",base,sha,"--",*paths],
                              cwd=root,capture_output=True,timeout=30)
        if result.returncode not in (0,1):
            print("Historical partition not selected: unknown diff; no fixture proof, existing full policy retained.")
        return result.returncode == 1
    except (KeyError,ValueError,OSError,UnicodeError,subprocess.SubprocessError):
        print("Historical partition not selected: unknown diff; no fixture proof, existing full policy retained.")
        return False


def probe_status(repo,sha,event,branch,api,pin_path=None,requested=None):
    if not (probe_requested(sha,event,branch) if requested is None else requested):
        print("Historical partition not requested for unchanged probe inputs; no new fixture proof.")
        return "unchanged"
    try:
        pin=json.loads((pin_path or Path(__file__).with_name("campaign-fixture-source.json")).read_text(encoding="utf-8"))
        verify_remote(pin,repo,api)
        print("Historical fixture source available; select requested independent browser project(s) (actual stage/loader still required).")
        return "available"
    except (ValueError,KeyError,TypeError,OSError,subprocess.SubprocessError) as exc:
        print("Historical partition NONQUALIFIED: fixture source unavailable or invalid ("+type(exc).__name__+"); trusted qualification requires current full.")
        return "unavailable"


def plan_probes(repo,sha,event,branch,api,projects):
    requested=[name for name in projects if name in PROBE_PROJECTS and probe_requested(sha,event,branch,name)]
    if not requested:
        print("Historical partition not requested; no new fixture proof.")
        return []
    return requested if probe_status(repo,sha,event,branch,api,requested=True) == "available" else []

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--pin",type=Path,required=True);p.add_argument("--dest",type=Path)
    p.add_argument("--check-only",action="store_true");p.add_argument("--gate-if-requested",action="store_true")
    args = p.parse_args()
    try:
        repo = os.environ["GITHUB_REPOSITORY"]
        if args.gate_if_requested:
            status=probe_status(repo,os.environ["GITHUB_SHA"],os.environ["GITHUB_EVENT_NAME"],os.environ["GITHUB_REF_NAME"],gh_api(repo),args.pin)
            return 1 if status == "unavailable" else 0
        pin = json.loads(args.pin.read_text(encoding="utf-8"))
        a = verify_remote(pin,repo,gh_api(repo))
        if args.check_only:
            print(f"Approved historical fixture source {a['id']} remains available; no new capture needed.")
            return 0
        require(args.dest is not None, "fixture destination required")
        files, receipt = read_bundle(pin,fetch_zip(repo,a))
        stage(files,receipt,args.dest)
        print(f"Verified original trusted campaign artifact {a['id']}, 11 raw saves, manifest {receipt['manifestSha256']}; current browser/model validation still required.")
    except (ValueError,KeyError,TypeError,OSError,subprocess.SubprocessError,zipfile.BadZipFile) as exc:
        print("No qualifying historical fixture staged: "+(str(exc) if isinstance(exc,ValueError) else type(exc).__name__))
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

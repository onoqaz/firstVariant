#!/usr/bin/env python3
"""Release-only equivalence for changed independent QA entrypoints, never game changes."""
import argparse
import datetime as dt
import hashlib
import io
import json
import os
from pathlib import Path
import re
import subprocess
import zipfile

from release_proof import (HEX, canonical_hash, exact_receipt, file_hashes, gh_api, gh_archive,
                           select_proof, validate_input, validate_static, valid_artifact,
                           valid_job, verified_original, write_outputs)

# The reviewed full command is node e2e.mjs (not Playwright test discovery).
# It imports helpers, not independent test entrypoints. A change to any
# non-entrypoint QA file or its Docker/Compose command requires fresh review
# before this narrower tier can apply, even after a successful fresh full.
AUDITED_RUNNER = "5bb7a4768942045fe59f0abfe9912b92daa52bea"
QA = "android-vr/qa/"
SYSTEM = re.compile(r"android-vr/qa/system/([a-z-]+)\.spec\.mjs")
FAMILY = re.compile(r"android-vr/qa/family/([a-z-]+)\.spec\.mjs")
NAME = re.compile(r"[a-z-]+")
DIGEST = re.compile(r"[a-f0-9]{64}")
RUNNER_FILES = {"android-vr/docker-compose.yml", "docker-compose.yml", ".dockerignore",
                "android-vr/game/package.json", "android-vr/game/package-lock.json",
                "android-vr/game/vite.config.ts", "android-vr/game/vite.config.mjs", "shared/course-registry.mjs"}

def git(*args):
    return subprocess.run(["git", *args], capture_output=True, check=True, timeout=30).stdout

def tree(sha):
    if not HEX.fullmatch(sha):
        raise ValueError("immutable tree SHA required")
    result = {}
    for row in git("ls-tree", "-r", "-z", "--full-tree", sha).split(b"\0"):
        if not row:
            continue
        head, path = row.split(b"\t", 1)
        mode, kind, blob = head.decode("ascii").split()
        name = path.decode("utf-8")
        if name in result or not HEX.fullmatch(blob):
            raise ValueError("unknown Git tree entry")
        result[name] = [mode, kind, blob]
    return result

def doc(path):
    return (path == "ACTION_ROADMAP.md" or re.fullmatch(r"android-vr/[^/]+\.md", path)
            or re.fullmatch(r"android-vr/context-events/event\.[a-f0-9]{32}\.json", path))

def regular(row):
    return row is not None and row[:2] == ["100644", "blob"]

def runner_rows(rows):
    return {p: v for p, v in rows.items() if p in RUNNER_FILES or
            (p.startswith(QA) and not (FAMILY.fullmatch(p) or SYSTEM.fullmatch(p)))}

def classify(before, after, anchor, family_specs):
    # Compare *every* tracked path; never inherit the broader content exclusions.
    if runner_rows(before) != runner_rows(anchor) or runner_rows(after) != runner_rows(anchor):
        raise ValueError("full-runner inputs changed since reviewed independent-entrypoint audit")
    changed, projects = [], []
    for path in sorted(before.keys() | after.keys()):
        old, new = before.get(path), after.get(path)
        if old == new:
            continue
        if not regular(new) or (old is not None and not regular(old)):
            raise ValueError("deleted/renamed/nonregular input")
        if not doc(path):
            system = SYSTEM.fullmatch(path)
            family = next((name for name, entry in family_specs.items() if entry == path), None)
            if system:
                projects.append({"kind": "system", "name": system[1], "path": path})
            elif family:
                projects.append({"kind": "family", "name": family, "path": path})
            else:
                raise ValueError("protected release input changed: " + path)
        changed.append(path)
    if not projects:
        raise ValueError("no changed independent browser entrypoint")
    protected = {p:v for p,v in after.items() if p not in changed}
    return {"schema": 1, "protected_hash": canonical_hash(protected),
            "full_runner_hash": canonical_hash(runner_rows(after)),
            "changed_paths": changed, "projects": projects}

def validate_equivalence(value):
    if not isinstance(value, dict) or set(value) != {"schema","protected_hash","full_runner_hash","changed_paths","projects"}:
        raise ValueError("invalid QA-equivalence receipt")
    paths, projects = value["changed_paths"], value["projects"]
    if (value["schema"] != 1 or not all(DIGEST.fullmatch(value.get(k,"")) for k in ("protected_hash","full_runner_hash"))
            or not isinstance(paths,list) or not paths or paths != sorted(set(paths))
            or not isinstance(projects,list) or not projects):
        raise ValueError("invalid QA-equivalence scope")
    actual = []
    for project in projects:
        if not isinstance(project,dict) or set(project) != {"kind","name","path"}:
            raise ValueError("invalid project receipt")
        name, kind, path = project["name"], project["kind"], project["path"]
        if not NAME.fullmatch(name) or kind not in ("system","family") or path not in paths:
            raise ValueError("invalid project identity")
        if kind == "system" and path != f"{QA}system/{name}.spec.mjs":
            raise ValueError("wrong system entrypoint")
        if kind == "family" and not FAMILY.fullmatch(path):
            raise ValueError("wrong family entrypoint")
        actual.append(path)
    if actual != sorted(set(actual)) or any(p not in actual and not doc(p) for p in paths):
        raise ValueError("unclassified QA scope")
    return value

def equivalence(source_sha, sha):
    from family_proof import projects, independent_specs
    if source_sha == sha:
        raise ValueError("QA-equivalence requires a different SHA")
    git("merge-base", "--is-ancestor", source_sha, sha)
    return validate_equivalence(classify(tree(source_sha), tree(sha), tree(AUDITED_RUNNER),
                                         independent_specs(projects())))

def source_candidate(api, repo, sha, current_run):
    # Direct original only. Main may have a content/scoped/QA-equivalent receipt,
    # but its original full must still independently qualify.
    main = api("/git/refs/heads/main")["object"]["sha"]
    if main == sha:
        return None
    selected = select_proof(api,repo,main,exclude=current_run)
    if not selected:
        return None
    proof, hashes = gh_archive(repo,selected)
    if exact_receipt(proof,main,selected["run_id"],selected["run_attempt"],repo,hashes) != selected["proof_mode"]:
        raise ValueError("main proof mode mismatch")
    source = selected if selected["proof_mode"] == "full" else proof["original_full"]
    original = verified_original(api,repo,source)
    result = equivalence(source["sha"],sha)
    # A previously changed historical spec might not be selected by the
    # current diff. Do not claim new actual qualification without its fixture.
    from campaign_fixture_source import PROBE_PROJECTS, probe_requested
    for p in result["projects"]:
        if p["kind"] == "system" and p["name"] in PROBE_PROJECTS and not probe_requested(
                sha,os.environ["GITHUB_EVENT_NAME"],os.environ["GITHUB_REF_NAME"],p["name"]):
            return None
    return {"source":source,"qa_equivalence":result}, original

def verify_original(api,repo,receipt,archive=gh_archive):
    original=verified_original(api,repo,receipt["original_full"],archive)
    if (original["input"]["schema"] != 2 or receipt["input"]["schema"] != 2
            or original["input"]["environment"] != receipt["input"]["environment"]
            or original["files"] != receipt["files"]
            or equivalence(receipt["original_full"]["sha"],receipt["sha"]) != receipt["qa_equivalence"]):
        raise ValueError("QA-only protected tree, runtime output or environment mismatch")
    return original

def find(api,repo,sha,rid,report,fresh):
    validate_input(report)
    files=file_hashes(fresh)
    validate_static(fresh,files)
    found=source_candidate(api,repo,sha,rid)
    if not found:
        return None
    match,original=found
    if report["input"]["schema"] != 2 or original["input"]["environment"] != report["input"]["environment"] or files != original["files"]:
        return None
    return match

def report_count(report,name):
    stats=report.get("stats") or {}
    seen=0
    def visit(suite):
        nonlocal seen
        for spec in suite.get("specs",[]):
            for test in spec.get("tests",[]):
                records=test.get("results") or []
                if (test.get("projectName")!=name or test.get("status")!="expected" or
                        test.get("expectedStatus")!="passed" or len(records)!=1 or
                        records[0].get("status")!="passed" or records[0].get("retry")!=0):
                    raise ValueError("independent result not an actual first-attempt pass")
                seen+=1
        for sub in suite.get("suites",[]):
            visit(sub)
    for suite in report.get("suites",[]):
        visit(suite)
    if not seen or stats.get("expected")!=seen or any(stats.get(k)!=0 for k in ("unexpected","flaky","skipped")) or report.get("errors")!=[]:
        raise ValueError("incomplete system report")
    return seen

def system_archive(repo,artifact):
    raw=subprocess.run(["gh","api","--method","GET",f"repos/{repo}/actions/artifacts/{artifact['id']}/zip"],
                       capture_output=True,check=True,timeout=60).stdout
    if len(raw)>10_000_000 or "sha256:"+hashlib.sha256(raw).hexdigest()!=artifact["digest"]:
        raise ValueError("invalid system result archive digest/size")
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        entries=z.infolist()
        if len(entries)!=1 or entries[0].filename!="result.json" or entries[0].file_size>10_000_000:
            raise ValueError("unexpected system result archive")
        return json.loads(z.read(entries[0]))

def verify_current(api,repo,receipt,allow_current=False):
    from family_proof import _family_run, _actual_family
    from campaign_fixture_source import PROBE_PROJECTS
    rid,attempt,sha=receipt["run_id"],receipt["run_attempt"],receipt["sha"]
    run,repo_id,jobs=_family_run(api,repo,rid,attempt,sha,allow_current)
    artifacts=api(f"/actions/runs/{rid}/artifacts?per_page=100")
    if artifacts.get("total_count",0)>100:
        raise ValueError("unexpected artifact count; cannot verify complete project list")
    artifacts=artifacts["artifacts"]
    for project in receipt["qa_equivalence"]["projects"]:
        name=project["name"]
        if project["kind"]=="family":
            matches=[a for a in artifacts if re.fullmatch(r"contact-family-"+re.escape(name)+r"-[a-f0-9]{64}",a.get("name",""))]
            if len(matches)!=1:
                raise ValueError("missing actual affected family, not reuse")
            proof=_actual_family(api,repo,{"run_id":rid,"run_attempt":attempt,"sha":sha},name,
                                 matches[0]["name"][-64:],allow_current)
            if proof.get("test_count",0)<=0:
                raise ValueError("empty family evidence")
        else:
            steps=("Build system web","Build system QA","Run normal system scenarios","Upload actual system result receipt")
            if name in PROBE_PROJECTS:
                steps+=("Stage verified historical campaign source",)
            qualifying=[j for j in jobs if valid_job(j,run,f"system-qa ({name})",steps)]
            expected=f"contact-system-proof-{name}"
            matches=[a for a in artifacts if a.get("name")==expected]
            if len(qualifying)!=1 or len(matches)!=1 or not valid_artifact(matches[0],run,repo_id,qualifying[0],
                    dt.datetime.now(dt.timezone.utc),expected,"Upload actual system result receipt"):
                raise ValueError("missing actual affected system result")
            report_count(system_archive(repo,matches[0]),name)
    print("All changed independent projects have actual exact-run evidence.")

def main():
    p=argparse.ArgumentParser()
    p.add_argument("command",choices=("find","gate"))
    p.add_argument("--report",type=Path)
    p.add_argument("--fresh",type=Path)
    p.add_argument("--out",type=Path)
    p.add_argument("--directory",type=Path)
    args=p.parse_args()
    repo,sha,rid=(os.environ[k] for k in ("GITHUB_REPOSITORY","GITHUB_SHA","GITHUB_RUN_ID"))
    api=gh_api(repo)
    if args.command=="find":
        match=find(api,repo,sha,int(rid),json.loads(args.report.read_text()),args.fresh)
        if match:
            args.out.write_text(json.dumps(match,sort_keys=True,indent=2)+"\n")
            write_outputs(matched="true")
        else:
            print("No QA-only equivalent original; existing full policy retained.")
    else:
        from release_proof import MANIFEST
        files=file_hashes(args.directory)
        validate_static(args.directory,files)
        receipt=json.loads((args.directory/MANIFEST).read_text())
        if exact_receipt(receipt,sha,int(rid),int(os.environ["GITHUB_RUN_ATTEMPT"]),repo,files)!="qa-equivalent":
            raise ValueError("wrong current QA-equivalent manifest")
        verify_original(api,repo,receipt)
        verify_current(api,repo,receipt,allow_current=True)

if __name__=="__main__":
    main()

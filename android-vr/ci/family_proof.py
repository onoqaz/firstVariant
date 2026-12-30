#!/usr/bin/env python3
"""Independent real browser-family receipts. No global handwritten dependency map."""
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

from input_proof import tracked_digest, excluded
from release_proof import (TRUSTED, HEX, canonical_hash, validate_input, valid_run,
                           valid_job, valid_artifact, gh_api, gh_archive, exact_receipt,
                           verified_original, select_proof, write_outputs)

PROJECTS = Path(__file__).resolve().parents[1] / "qa/family/projects.json"
STEPS = ("Build family web", "Build family QA", "Fingerprint family environment",
         "Compute independent family key", "Run independent family browser",
         "Write independent family proof", "Upload independent family proof")


def projects():
    items = json.loads(PROJECTS.read_text(encoding="utf-8"))
    aliases=json.loads((PROJECTS.parent.parent.parent/"game/src/data/entities/legacy/orderAliasesV1.json").read_text(encoding="utf-8"))
    names, specs, uids = set(), set(), set()
    if not isinstance(items, list) or not items:
        raise ValueError("missing configured family projects")
    for item in items:
        name, spec, orders = item["name"], item["spec"], item["orders"]
        if (not re.fullmatch(r"[a-z][a-z0-9-]*", name)
                or not re.fullmatch(r"[a-z][a-z0-9-]*\.spec\.mjs", spec)
                or spec!=name+".spec.mjs" or set(item)!={"name","spec","orders"}
                or name in names or spec in specs or not orders
                or not (PROJECTS.parent / spec).is_file()):
            raise ValueError("invalid or duplicate family project")
        names.add(name); specs.add(spec)
        for order in orders:
            uid = order["uid"]
            if uid in uids or set(order)!={"uid"} or not re.fullmatch(r"order\.[0-9]+", uid) or not aliases.get(uid,{}).get("caseId"):
                raise ValueError("invalid or duplicate family scenario UID")
            order["caseId"]=aliases[uid]["caseId"]
            uids.add(uid)
    return {p["name"]: p for p in items}


def independent_specs(configured):
    """Actual Playwright entrypoints only; any QA module reference makes one common."""
    qa=PROJECTS.parent.parent
    modules={p:p.read_text(encoding="utf-8") for p in qa.rglob("*.mjs")}
    result={}
    for name,item in configured.items():
        spec=item["spec"]; owner=PROJECTS.parent/spec
        if not any(spec in text for p,text in modules.items() if p!=owner):
            result[name]="android-vr/qa/family/"+spec
    return result


def project_omissions(name, configured):
    return {path for other,path in independent_specs(configured).items() if other!=name}


def validate_key(report, configured):
    payload = report.get("input")
    if not isinstance(payload, dict) or payload.get("schema") != 1 or not re.fullmatch(r"[a-f0-9]{64}", report.get("full_input_hash", "")):
        raise ValueError("invalid family key")
    name = payload.get("project", {}).get("name")
    if payload.get("project") != configured.get(name) or report.get("input_hash") != canonical_hash(payload):
        raise ValueError("wrong family project or input key")
    env = {"schema": 2, "tracked_input_hash": payload["tracked_input_hash"],
           "environment": payload["environment"]}
    validate_input({"input": env, "input_hash": canonical_hash(env), "observed": report["observed"]})
    return name


def compute_key(name, environment, prepared=None):
    configured=projects()
    validate_input(environment)
    if environment["input"]["schema"]!=2:
        raise ValueError("family proof requires actual semantic graphics identity")
    from scope_data import family_partition
    part=prepared or family_partition(configured,independent_specs(configured))
    tracked=canonical_hash([part["common_hash"],part["groups"][name]])
    payload={"schema":1,"project":configured[name],"tracked_input_hash":tracked,
             "environment":environment["input"]["environment"]}
    report={"input":payload,"input_hash":canonical_hash(payload),
            "observed":environment["observed"],"full_input_hash":environment["input_hash"]}
    validate_key(report,configured)
    print(f"Family {name}: input {report['input_hash']}, {part['tracked_common_count']} common raw inputs; own scoped data/spec + common identity")
    return report


def report_test_count(result, project):
    stats = result.get("stats") or {}
    wanted = {o["uid"] for o in project["orders"]}
    seen = []
    def visit(suite):
        for spec in suite.get("specs", []):
            for test in spec.get("tests", []):
                records = test.get("results") or []
                ids = [a.get("description") for a in test.get("annotations", []) if a.get("type") == "order-uid"]
                if (test.get("projectName") != project["name"] or test.get("status") != "expected"
                        or test.get("expectedStatus") != "passed" or len(records) != 1
                        or records[0].get("status") != "passed" or len(ids) != 1):
                    raise ValueError("family report missing actual passed scenario")
                seen.extend(ids)
        for child in suite.get("suites", []):
            visit(child)
    for suite in result.get("suites", []):
        visit(suite)
    if (len(seen) != len(wanted) or set(seen) != wanted
            or stats.get("expected") != len(wanted)
            or any(stats.get(k) != 0 for k in ("unexpected", "flaky", "skipped"))):
        raise ValueError("family proof does not cover its exact registered order UIDs")
    return len(seen)


def receipt(key, raw, repo, sha, rid, attempt):
    configured = projects()
    name = validate_key(key, configured)
    count = report_test_count(json.loads(raw), configured[name])
    return {"schema": 1, "profile": "independent-family", "repository": repo,
            "sha": sha, "run_id": int(rid), "run_attempt": int(attempt),
            "project": name, "input": key["input"], "input_hash": key["input_hash"],
            "full_input_hash": key["full_input_hash"], "observed": key["observed"],
            "result_sha256": hashlib.sha256(raw).hexdigest(), "test_count": count}


def archive(repo, artifact):
    p = subprocess.run(["gh", "api", "--method", "GET",
                        f"repos/{repo}/actions/artifacts/{artifact['id']}/zip"],
                       check=True, capture_output=True, timeout=60)
    if len(p.stdout) > 20*1024*1024 or hashlib.sha256(p.stdout).hexdigest() != artifact["digest"].removeprefix("sha256:"):
        raise ValueError("wrong family ZIP digest or size")
    with zipfile.ZipFile(io.BytesIO(p.stdout)) as z:
        infos = [i for i in z.infolist() if not i.is_dir()]
        if len(infos) != 2 or {i.filename for i in infos} != {"result.json","family-proof.json"} or sum(i.file_size for i in infos)>20*1024*1024:
            raise ValueError("invalid family artifact entries")
        if any((i.external_attr >> 16) & 0o170000 == 0o120000 for i in infos):
            raise ValueError("symlink in family proof")
        return json.loads(z.read("family-proof.json")), z.read("result.json")


def find(key, profile, api, repo, current, read=archive):
    name = validate_key(key, projects())
    artifact_name = f"contact-family-{name}-{key['input_hash']}"
    repo_id = api("")["id"]; workflow = api("/actions/workflows/contact-ci.yml")["id"]
    for artifact in api(f"/actions/artifacts?name={artifact_name}&per_page=100").get("artifacts", []):
        info = artifact.get("workflow_run") or {}
        rid, sha, branch = info.get("id"), info.get("head_sha"), info.get("head_branch")
        if not isinstance(rid, int) or rid == current or not HEX.fullmatch(sha or ""):
            continue
        allowed = set(TRUSTED)
        if profile == "draft" and isinstance(branch, str) and branch.startswith("contact/draft/"):
            allowed.add(branch)
        run = api(f"/actions/runs/{rid}")
        if not valid_run(run, repo, repo_id, workflow, sha, allowed, current):
            continue
        jobs = api(f"/actions/runs/{rid}/attempts/{run['run_attempt']}/jobs?per_page=100").get("jobs", [])
        good = [j for j in jobs if valid_job(j, run, f"family-qa ({name})", STEPS)]
        if len(good) != 1 or not valid_artifact(artifact, run, repo_id, good[0], dt.datetime.now(dt.timezone.utc),
                                               artifact_name, "Upload independent family proof"):
            continue
        try:
            old, raw = read(repo, artifact)
            source_key = {k:old[k] for k in ("input","input_hash","observed","full_input_hash")}
            if old != receipt(source_key, raw, repo, sha, rid, run["run_attempt"]):
                continue
            if old["input"] == key["input"] and old["input_hash"] == key["input_hash"]:
                print(f"Family {name}: genuine independent browser proof reused from run {rid} SHA {sha} ({old['test_count']} scenarios)")
                return {"run_id":rid,"run_attempt":run["run_attempt"],"sha":sha,"job_id":good[0]["id"],"artifact_id":artifact["id"],"artifact_digest":artifact["digest"]}
        except (ValueError, TypeError, KeyError, OSError, subprocess.SubprocessError, zipfile.BadZipFile) as exc:
            print(f"Family {name}: original proof rejected ({type(exc).__name__})")
    print(f"Family {name}: no equivalent actual browser proof; run project.")
    return None


def reuse_receipt(key, source, repo, sha, rid, attempt):
    name=validate_key(key,projects())
    if set(source)!={"run_id","run_attempt","sha","job_id","artifact_id","artifact_digest"}:
        raise ValueError("invalid original family identity")
    return {"schema":1,"profile":"family-reused","project":name,"key":key,
            "repository":repo,"sha":sha,"run_id":int(rid),"run_attempt":int(attempt),"source":source}


def _family_run(api,repo,rid,attempt,sha,allow_current=False):
    run=api(f"/actions/runs/{rid}")
    repo_id=api("")["id"]; workflow=api("/actions/workflows/contact-ci.yml")["id"]
    # The final gate observes the current workflow before its conclusion.
    # Validate immutable metadata and actual completed family jobs separately.
    # Original source runs must always have completed green.
    pending_current=allow_current and str(rid)==os.environ.get("GITHUB_RUN_ID") and run.get("status")=="in_progress"
    if not valid_run(run,repo,repo_id,workflow,sha,require_green=not pending_current) or run["run_attempt"]!=attempt:
        raise ValueError("family run not trusted or wrong attempt")
    jobs=api(f"/actions/runs/{rid}/attempts/{attempt}/jobs?per_page=100").get("jobs",[])
    return run,repo_id,jobs


def _actual_family(api,repo,source,name,key,allow_current=False):
    run,repo_id,jobs=_family_run(api,repo,source["run_id"],source["run_attempt"],source["sha"],allow_current)
    good=[j for j in jobs if valid_job(j,run,f"family-qa ({name})",STEPS)]
    artifact_name=f"contact-family-{name}-{key}"
    artifacts=[a for a in api(f"/actions/runs/{run['id']}/artifacts?name={artifact_name}&per_page=100").get("artifacts",[]) if a.get("name")==artifact_name]
    if len(good)!=1 or len(artifacts)!=1 or not valid_artifact(artifacts[0],run,repo_id,good[0],dt.datetime.now(dt.timezone.utc),artifact_name,"Upload independent family proof"):
        raise ValueError("missing actual trusted family evidence")
    a=artifacts[0]
    if ("artifact_id" in source and (source["artifact_id"]!=a["id"] or source["artifact_digest"]!=a["digest"] or source["job_id"]!=good[0]["id"])):
        raise ValueError("wrong original family artifact identity")
    proof,raw=archive(repo,a)
    source_key={k:proof[k] for k in ("input","input_hash","observed","full_input_hash")}
    if proof!=receipt(source_key,raw,repo,run["head_sha"],run["id"],run["run_attempt"]) or proof["input_hash"]!=key or proof["project"]!=name:
        raise ValueError("family result receipt mismatch")
    return proof


def verify_current_family(api,repo,rid,attempt,sha,name,key,allow_current=False):
    run,repo_id,jobs=_family_run(api,repo,rid,attempt,sha,allow_current)
    actual=[j for j in jobs if valid_job(j,run,f"family-qa ({name})",STEPS)]
    if actual:
        _actual_family(api,repo,{"run_id":rid,"run_attempt":attempt,"sha":sha},name,key,allow_current)
        return
    reuse_steps=("Build family web","Build family QA","Fingerprint family environment",
                 "Compute independent family key","Find original independent family proof","Upload independent family reuse receipt")
    good=[j for j in jobs if valid_job(j,run,f"family-qa ({name})",reuse_steps)]
    artifact_name=f"contact-family-reuse-{name}-{key}"
    artifacts=[a for a in api(f"/actions/runs/{rid}/artifacts?name={artifact_name}&per_page=100").get("artifacts",[]) if a.get("name")==artifact_name]
    if len(good)!=1 or len(artifacts)!=1 or not valid_artifact(artifacts[0],run,repo_id,good[0],dt.datetime.now(dt.timezone.utc),artifact_name,"Upload independent family reuse receipt"):
        raise ValueError("missing current family reuse receipt")
    a=artifacts[0]
    p=subprocess.run(["gh","api","--method","GET",f"repos/{repo}/actions/artifacts/{a['id']}/zip"],check=True,capture_output=True,timeout=60)
    if len(p.stdout)>1024*1024 or hashlib.sha256(p.stdout).hexdigest()!=a["digest"].removeprefix("sha256:"):
        raise ValueError("family reuse ZIP digest mismatch")
    with zipfile.ZipFile(io.BytesIO(p.stdout)) as z:
        entries=[i for i in z.infolist() if not i.is_dir()]
        if len(entries)!=1 or entries[0].filename!="family-reuse.json" or entries[0].file_size>1024*1024 or (entries[0].external_attr >> 16)&0o170000==0o120000:
            raise ValueError("wrong family reuse ZIP contents")
        proof=json.loads(z.read(entries[0]))
    if (proof!=reuse_receipt(proof["key"],proof["source"],repo,sha,rid,attempt)
            or proof["key"]["input_hash"]!=key or proof["project"]!=name
            or proof["source"]["run_id"]==rid):
        raise ValueError("wrong scoped current family key/source")
    original=_actual_family(api,repo,proof["source"],name,key)
    if original["input"]!=proof["key"]["input"]:
        raise ValueError("family inputs differ from original actual result")


def course_only_paths(paths):
    """A draft-only shortcut: actual course content/action or known nonruntime docs."""
    paths=list(paths)
    course=lambda p:p.startswith(("курс по автоэлектрике/","action/"))
    return bool(paths) and any(course(p) for p in paths) and all(course(p) or excluded(p) for p in paths)


def course_only_draft(sha):
    try:
        base=subprocess.run(["git","merge-base",sha,"refs/remotes/origin/main"],
                            check=True,capture_output=True,timeout=30).stdout.decode().strip()
        if not HEX.fullmatch(base):
            return False
        # Do not collapse a rename across input boundaries into only its destination.
        raw=subprocess.run(["git","diff","--name-only","--no-renames","-z",base,sha,"--"],
                           check=True,capture_output=True,timeout=30).stdout
        return course_only_paths([n.decode("utf-8") for n in raw.split(b"\x00") if n])
    except (OSError, UnicodeError, subprocess.SubprocessError):
        return False


def plan(repo, sha, current, event, branch):
    configured = projects()
    profile = "release" if branch in TRUSTED and event in ("push","workflow_dispatch") else "draft"
    if profile == "draft" and event == "push" and branch.startswith("contact/draft/") and course_only_draft(sha):
        print("Course-only draft: fresh Docker build + ordinary browser course-map smoke and course integrity; no unrelated family/system matrix. Not release evidence.")
        return [], profile
    # Main/alignment exact SHA already qualified: verify actual artifact receipt
    # rather than starting three duplicate Docker stacks. New SHA still uses keys.
    if profile == "release" and event == "push":
        try:
            api = gh_api(repo)
            source = select_proof(api, repo, sha, exclude=current)
            if source:
                proof, hashes = gh_archive(repo, source)
                mode = exact_receipt(proof, sha, source["run_id"], source["run_attempt"], repo, hashes)
                if mode != source["proof_mode"]:
                    raise ValueError("exact source mode mismatch")
                if mode == "scoped":
                    from scope_proof import verify_scope_original, verify_scope_families
                    verify_scope_original(api,repo,proof)
                    verify_scope_families(api,repo,proof)
                if mode == "content-reused":
                    origin = verified_original(api, repo, proof["original_full"])
                    if any(origin[k] != proof[k] for k in ("input","input_hash","files")):
                        raise ValueError("content proof mismatch")
                if mode == "qa-equivalent":
                    from qa_equivalence import verify_original, verify_current
                    verify_original(api,repo,proof)
                    verify_current(api,repo,proof)
                if mode == "budgeted":
                    from budgeted_proof import verify_current
                    verify_current(api,repo,proof)
                print("Exact prior trusted workflow verified; independent browser matrix not repeated.")
                return [], profile
        except (ValueError, KeyError, TypeError, OSError, subprocess.SubprocessError, zipfile.BadZipFile) as exc:
            print(f"Exact matrix reuse unavailable ({type(exc).__name__}); run matrix.")
    return list(configured), profile


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("command", choices=("plan","key","find","write"))
    parser.add_argument("--project")
    parser.add_argument("--environment", type=Path)
    parser.add_argument("--key", type=Path)
    parser.add_argument("--result", type=Path)
    parser.add_argument("--output", type=Path)
    parser.add_argument("--profile", choices=("draft","release"), default="draft")
    args = parser.parse_args()
    repo, sha, rid, attempt = (os.environ[k] for k in ("GITHUB_REPOSITORY","GITHUB_SHA","GITHUB_RUN_ID","GITHUB_RUN_ATTEMPT"))
    if args.command == "plan":
        names, profile = plan(repo, sha, int(rid), os.environ["GITHUB_EVENT_NAME"], os.environ["GITHUB_REF_NAME"])
        system_dir=PROJECTS.parent.parent/"system"
        systems=sorted(p.name.removesuffix(".spec.mjs") for p in system_dir.glob("*.spec.mjs") if re.fullmatch(r"[a-z-]+\.spec\.mjs",p.name)) if names else []
        from campaign_fixture_source import PROBE_PROJECTS, plan_probes
        historical = [name for name in systems if name in PROBE_PROJECTS]
        selected = []
        if historical:
            selected = plan_probes(repo,sha,os.environ["GITHUB_EVENT_NAME"],os.environ["GITHUB_REF_NAME"],gh_api(repo),historical)
            systems = [name for name in systems if name not in historical or name in selected]
        force_families,force_systems=[],[]
        if names and profile=="release" and os.environ["GITHUB_EVENT_NAME"]=="push":
            try:
                from qa_equivalence import source_candidate
                candidate=source_candidate(gh_api(repo),repo,sha,int(rid))
                if candidate:
                    for project in candidate[0]["qa_equivalence"]["projects"]:
                        (force_families if project["kind"]=="family" else force_systems).append(project["name"])
            except (ValueError,KeyError,TypeError,OSError,subprocess.SubprocessError,zipfile.BadZipFile):
                print("No independently planned QA-only equivalent scope; normal matrix policy.")
        write_outputs(force_families=json.dumps(force_families,separators=(",",":")),force_systems=json.dumps(force_systems,separators=(",",":")),projects=json.dumps(names,separators=(",",":")), systems=json.dumps(systems,separators=(",",":")), historical=json.dumps(selected,separators=(",",":")), run="true" if names else "false", profile=profile)
    elif args.command == "key":
        report = compute_key(args.project, json.loads(args.environment.read_text(encoding="utf-8")))
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(json.dumps(report,sort_keys=True,indent=2)+"\n")
        write_outputs(input_hash=report["input_hash"])
    elif args.command == "find":
        key=json.loads(args.key.read_text())
        found = find(key, args.profile, gh_api(repo), repo, int(rid))
        if found:
            if args.output:
                args.output.write_text(json.dumps(reuse_receipt(key,found,repo,sha,rid,attempt),sort_keys=True,indent=2)+"\n")
            write_outputs(matched="true", original_run=found["run_id"])
    else:
        proof = receipt(json.loads(args.key.read_text()), args.result.read_bytes(), repo, sha, rid, attempt)
        args.output.write_text(json.dumps(proof,sort_keys=True,indent=2)+"\n")
        print(f"Independent {proof['project']} proof: {proof['test_count']} actual scenarios, exact {sha}")

if __name__ == "__main__":
    main()

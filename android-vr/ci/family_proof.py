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

from input_proof import tracked_digest
from release_proof import (TRUSTED, HEX, canonical_hash, validate_input, valid_run,
                           valid_job, valid_artifact, gh_api, gh_archive, exact_receipt,
                           verified_original, select_proof, write_outputs)

PROJECTS = Path("qa/family/projects.json")
STEPS = ("Build family web", "Build family QA", "Fingerprint family environment",
         "Compute independent family key", "Run independent family browser",
         "Write independent family proof", "Upload independent family proof")


def projects():
    items = json.loads(PROJECTS.read_text(encoding="utf-8"))
    names, specs, uids = set(), set(), set()
    if not isinstance(items, list) or not items:
        raise ValueError("missing configured family projects")
    for item in items:
        name, spec, orders = item["name"], item["spec"], item["orders"]
        if (not re.fullmatch(r"[a-z][a-z0-9-]*", name)
                or not re.fullmatch(r"[a-z][a-z0-9-]*\.spec\.mjs", spec)
                or name in names or spec in specs or not orders
                or not (PROJECTS.parent / spec).is_file()):
            raise ValueError("invalid or duplicate family project")
        names.add(name); specs.add(spec)
        for order in orders:
            uid = order["uid"]
            if uid in uids or not re.fullmatch(r"order\.[0-9]+", uid) or not order["caseId"]:
                raise ValueError("invalid or duplicate family scenario UID")
            uids.add(uid)
    return {p["name"]: p for p in items}


def project_omissions(name, configured):
    """Only sibling entrypoint specs are independently owned, not runtime data.
    Any reference to a sibling spec from another QA module => hash it as common.
    Shared helpers, project config, all game/asset/course/lock/build sources remain common.
    """
    omitted = set()
    qa = PROJECTS.parent.parent
    modules = list(qa.rglob("*.mjs"))
    for other, item in configured.items():
        if other == name:
            continue
        spec = item["spec"]
        owner = PROJECTS.parent / spec
        if not any(spec in p.read_text(encoding="utf-8") for p in modules if p != owner):
            omitted.add("android-vr/qa/family/" + spec)
    return omitted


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


def compute_key(name, environment):
    configured = projects()
    validate_input(environment)
    if environment["input"]["schema"] != 2:
        raise ValueError("family proof requires actual semantic graphics identity")
    omitted = project_omissions(name, configured)
    tracked, count = tracked_digest(omitted)
    payload = {"schema": 1, "project": configured[name], "tracked_input_hash": tracked,
               "environment": environment["input"]["environment"]}
    report = {"input": payload, "input_hash": canonical_hash(payload),
              "observed": environment["observed"], "full_input_hash": environment["input_hash"]}
    validate_key(report, configured)
    print(f"Family {name}: input {report['input_hash']}, {count} common/own tracked inputs; sibling spec-only exclusions: {sorted(omitted)}")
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
                return rid
        except (ValueError, TypeError, KeyError, OSError, subprocess.SubprocessError, zipfile.BadZipFile) as exc:
            print(f"Family {name}: original proof rejected ({type(exc).__name__})")
    print(f"Family {name}: no equivalent actual browser proof; run project.")
    return None


def plan(repo, sha, current, event, branch):
    configured = projects()
    profile = "release" if branch in TRUSTED and event in ("push","workflow_dispatch") else "draft"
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
                if mode == "content-reused":
                    origin = verified_original(api, repo, proof["original_full"])
                    if any(origin[k] != proof[k] for k in ("input","input_hash","files")):
                        raise ValueError("content proof mismatch")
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
        write_outputs(projects=json.dumps(names,separators=(",",":")), run="true" if names else "false", profile=profile)
    elif args.command == "key":
        report = compute_key(args.project, json.loads(args.environment.read_text(encoding="utf-8")))
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(json.dumps(report,sort_keys=True,indent=2)+"\n")
        write_outputs(input_hash=report["input_hash"])
    elif args.command == "find":
        found = find(json.loads(args.key.read_text()), args.profile, gh_api(repo), repo, int(rid))
        if found:
            write_outputs(matched="true", original_run=found)
    else:
        proof = receipt(json.loads(args.key.read_text()), args.result.read_bytes(), repo, sha, rid, attempt)
        args.output.write_text(json.dumps(proof,sort_keys=True,indent=2)+"\n")
        print(f"Independent {proof['project']} proof: {proof['test_count']} actual scenarios, exact {sha}")

if __name__ == "__main__":
    main()

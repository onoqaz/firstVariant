#!/usr/bin/env python3
"""Select only an exact, complete CI proof; never infer quality from a skipped job.

Uses the GitHub CLI's authenticated REST client. All queries are read-only.
The same pure validation is exercised by test_release_proof.py.
"""
import argparse
import datetime as dt
import hashlib
import io
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import zipfile

TRUSTED = {"main", "contact/web-first-mvp", "contact/course-editorial", "contact/ci-optimization"}
EVENTS = {"push", "workflow_dispatch"}
MANIFEST = "contact-release-proof.json"
RELEASE_STEPS = (
    "Verify Docker Compose configuration",
    "Build and start web",
    "Typecheck and browser tests in Docker",
    "Export verified web build",
    "Write exact release manifest",
    "Upload verified player build",
)
CONTENT_STEPS = (
    "Verify Docker Compose configuration", "Build and start web",
    "Build QA container", "Fingerprint browser execution inputs",
    "Export fresh candidate build", "Find identical original full proof",
    "Fast specialist content smoke in Docker", "Export verified web build",
    "Write exact release manifest", "Upload verified player build",
)
SCOPED_STEPS = ("Verify Docker Compose configuration", "Build and start web", "Build QA container",
                "Fingerprint browser execution inputs", "Capture scoped input snapshot",
                "Find proven scoped family inputs", "Fast specialist scoped smoke in Docker",
                "Export verified web build", "Write exact release manifest", "Upload verified player build")
QA_EQUIVALENT_STEPS = ("Verify Docker Compose configuration", "Build and start web", "Build QA container",
                       "Fingerprint browser execution inputs", "Export fresh candidate build",
                       "Find proven QA-only full equivalence", "Fast specialist QA-equivalent smoke in Docker",
                       "Export verified web build", "Write exact release manifest", "Upload verified player build")
BUDGETED_STEPS = ("Verify release routing policy","Verify Docker Compose configuration","Build and start web","Build QA container",
                  "Fingerprint browser execution inputs","Verify selected normal browser test list","Run budgeted normal browser",
                  "Upload budgeted normal result",
                  "Export verified web build","Write exact release manifest","Upload verified player build")
INPUT_FULL_STEPS = RELEASE_STEPS + ("Build QA container", "Fingerprint browser execution inputs",
                                   "Upload full content index")
COURSE_STEPS = (
    "Run npm run sync",
    "Run node scripts/check-course-integrity.mjs",
    "Run node scripts/wiper-model-regression.mjs",
    "Validate reviewed course SVG files",
    "Run npm run lint",
    "Run npm run typecheck",
    "Build verified course",
)
COURSE_BUILD_STEPS = ("Build course in Docker Compose",)
HEX = re.compile(r"^[a-f0-9]{40}$")
DIGEST = re.compile(r"^sha256:[a-f0-9]{64}$")


def timestamp(value):
    if not isinstance(value, str):
        raise ValueError("missing timestamp")
    result = dt.datetime.fromisoformat(value.replace("Z", "+00:00"))
    if result.tzinfo is None:
        raise ValueError("timestamp has no timezone")
    return result


def complete_green(item):
    return item.get("status") == "completed" and item.get("conclusion") == "success"


def valid_run(run, repo, repo_id, workflow, sha, allowed=TRUSTED, exclude=0, require_green=True):
    return (
        isinstance(run.get("id"), int) and run["id"] > 0 and run["id"] != exclude
        and run.get("workflow_id") == workflow
        and run.get("head_sha") == sha
        and run.get("head_branch") in allowed
        and run.get("event") in EVENTS and (not require_green or complete_green(run))
        and run.get("repository", {}).get("id") == repo_id
        and run.get("repository", {}).get("full_name") == repo
        and run.get("head_repository", {}).get("id") == repo_id
        and run.get("head_repository", {}).get("full_name") == repo
        and isinstance(run.get("run_attempt"), int) and run["run_attempt"] > 0
    )


def valid_job(job, run, name, steps=()):
    actual = {s.get("name"): s for s in job.get("steps", [])}
    return (
        job.get("name") == name and complete_green(job)
        and job.get("head_sha") == run["head_sha"]
        and job.get("run_id") == run["id"]
        and job.get("run_attempt") == run["run_attempt"]
        and all(complete_green(actual.get(step, {})) for step in steps)
    )


def valid_artifact(artifact, run, repo_id, job, now, expected_name="contact-playable", upload_step="Upload verified player build"):
    source = artifact.get("workflow_run") or {}
    try:
        # Reject an artifact left from a different attempt, including retained artifacts
        # after a rerun where the export step did not execute.
        upload = next(s for s in job["steps"] if s["name"] == upload_step)
        created = timestamp(artifact.get("created_at"))
        start = timestamp(upload.get("started_at"))
        end = timestamp(upload.get("completed_at"))
        return (
            artifact.get("name") == expected_name
            and isinstance(artifact.get("id"), int) and artifact["id"] > 0
            and artifact.get("expired") is False
            and isinstance(artifact.get("size_in_bytes"), int) and artifact["size_in_bytes"] > 0
            and timestamp(artifact.get("expires_at")) > now + dt.timedelta(minutes=2)
            and start - dt.timedelta(seconds=5) <= created <= end + dt.timedelta(minutes=2)
            and DIGEST.fullmatch(artifact.get("digest") or "") is not None
            and source.get("id") == run["id"]
            and source.get("repository_id") == repo_id
            and source.get("head_repository_id") == repo_id
            and source.get("head_sha") == run["head_sha"]
            and source.get("head_branch") == run["head_branch"]
        )
    except (KeyError, StopIteration, ValueError, TypeError):
        return False


def run_proof(api, repo, repo_id, workflow, run, sha, allowed=TRUSTED, exclude=0, full_only=False, input_index=False):
    if not valid_run(run, repo, repo_id, workflow, sha, allowed, exclude):
        return None
    rid, attempt = run["id"], run["run_attempt"]
    jobs = api(f"/actions/runs/{rid}/attempts/{attempt}/jobs?per_page=100").get("jobs", [])
    modes = [("full", INPUT_FULL_STEPS if input_index else RELEASE_STEPS)]
    if not full_only and not input_index:
        modes.extend((("content-reused", CONTENT_STEPS), ("scoped", SCOPED_STEPS), ("qa-equivalent", QA_EQUIVALENT_STEPS), ("budgeted", BUDGETED_STEPS)))
    for mode, steps in modes:
        qualifying = [j for j in jobs if valid_job(j, run, "docker-qa", steps)]
        if len(qualifying) != 1:
            continue
        if mode == "scoped" and not any(valid_job(j,run,"family-scope-gate",("Verify current scoped family receipts",)) for j in jobs):
            continue
        if mode == "qa-equivalent" and not any(valid_job(j,run,"qa-equivalence-gate",("Verify current independent QA-equivalence results",)) for j in jobs):
            continue
        if mode == "budgeted" and not any(valid_job(j,run,"budget-gate",("Verify actual budget and selected browser receipts",)) for j in jobs):
            continue
        artifacts = api(f"/actions/runs/{rid}/artifacts?name=contact-playable&per_page=100").get("artifacts", [])
        artifacts = [a for a in artifacts if a.get("name") == "contact-playable"]
        if len(artifacts) != 1 or not valid_artifact(artifacts[0], run, repo_id, qualifying[0], dt.datetime.now(dt.timezone.utc)):
            continue
        return {"sha": sha, "run_id": rid, "run_attempt": attempt,
                "artifact_id": artifacts[0]["id"], "artifact_digest": artifacts[0]["digest"],
                "branch": run["head_branch"], "job_id": qualifying[0]["id"], "proof_mode": mode}
    return None


def select_proof(api, repo, sha, exclude=0, branch_only=False):
    repo_id = api("")["id"]
    workflow = api("/actions/workflows/contact-ci.yml")["id"]
    query = f"/actions/workflows/contact-ci.yml/runs?head_sha={sha}&status=success&per_page=100"
    allowed = TRUSTED - {"main"} if branch_only else TRUSTED
    content = None
    for run in api(query).get("workflow_runs", []):
        proof = run_proof(api, repo, repo_id, workflow, run, sha, allowed, exclude)
        if proof and proof["proof_mode"] == "full":
            return proof
        if proof and not content:
            content = proof
    # Exact SHA content-reused artifacts still need original-full verification
    # at download. Never qualify one as a new original full input index.
    return content

def main_green(api, repo, sha, trigger=None):
    repo_id = api("")["id"]
    workflow = api("/actions/workflows/contact-ci.yml")["id"]
    if trigger is not None:
        runs = [api(f"/actions/runs/{trigger}")]
    else:
        runs = api(f"/actions/workflows/contact-ci.yml/runs?head_sha={sha}&branch=main&per_page=100").get("workflow_runs", [])
    for run in runs:
        if not valid_run(run, repo, repo_id, workflow, sha, {"main"}):
            continue
        jobs = api(f"/actions/runs/{run['id']}/attempts/{run['run_attempt']}/jobs?per_page=100").get("jobs", [])
        if any(valid_job(j, run, "docker-qa") for j in jobs):
            return run["id"]
    return None


def course_status_details(api, repo, sha):
    """Latest exact main course run with actual build or verified exact original."""
    repo_id = api("")["id"]
    workflow = api("/actions/workflows/ci.yml")["id"]
    runs = api(f"/actions/workflows/ci.yml/runs?head_sha={sha}&branch=main&event=push&per_page=100").get("workflow_runs", [])
    for run in runs:
        if (run.get("head_sha") != sha or run.get("head_branch") != "main"
                or run.get("event") != "push" or run.get("workflow_id") != workflow
                or run.get("repository", {}).get("id") != repo_id
                or run.get("head_repository", {}).get("id") != repo_id):
            continue
        if run.get("status") != "completed":
            return "pending", None, None
        if not valid_run(run, repo, repo_id, workflow, sha, {"main"}):
            return "red", None, None
        jobs = api(f"/actions/runs/{run['id']}/attempts/{run['run_attempt']}/jobs?per_page=100").get("jobs", [])
        if any(valid_job(j, run, "check", COURSE_STEPS) or valid_job(j,run,"check",COURSE_BUILD_STEPS) for j in jobs):
            return "green", run["id"], run["id"]
        from course_build_proof import verify_reuse
        source=verify_reuse(api,repo,repo_id,workflow,run,jobs)
        if source:
            return "green",run["id"],source["run_id"]
        return "red", None, None
    return "pending", None, None


def course_status(api, repo, sha):
    return course_status_details(api,repo,sha)[:2]


def file_hashes(directory):
    root = Path(directory)
    if not root.is_dir() or root.is_symlink():
        raise ValueError("missing or symlinked artifact directory")
    hashes = {}
    for p in sorted(root.rglob("*")):
        if p.is_symlink():
            raise ValueError("symlink in artifact")
        if p.is_dir():
            continue
        if not p.is_file():
            raise ValueError("non-file in artifact")
        name = p.relative_to(root).as_posix()
        if name == MANIFEST:
            continue
        if name == "contact-build.json":
            raise ValueError("unexpected publication marker in source artifact")
        hashes[name] = hashlib.sha256(p.read_bytes()).hexdigest()
    return hashes


def validate_static(root, hashes):
    if "index.html" not in hashes:
        raise ValueError("missing index.html")
    html = (Path(root) / "index.html").read_text(encoding="utf-8")
    for pattern in (r'src="(\./assets/[^"]+\.js)"', r'href="(\./assets/[^"]+\.css)"'):
        match = re.search(pattern, html)
        if not match or match.group(1)[2:] not in hashes:
            raise ValueError("missing relative entry JS/CSS file")


def canonical_hash(value):
    raw = json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    return hashlib.sha256(raw).hexdigest()


def validate_input(report):
    payload = report.get("input") if isinstance(report, dict) else None
    if (not isinstance(payload, dict) or payload.get("schema") not in (1, 2)
            or not re.fullmatch(r"[a-f0-9]{64}", payload.get("tracked_input_hash", ""))
            or not isinstance(payload.get("environment"), dict) or not payload["environment"]
            or report.get("input_hash") != canonical_hash(payload)):
        raise ValueError("missing or inconsistent browser input fingerprint")
    if payload["schema"] == 2:
        env = payload["environment"]
        observed = report.get("observed")
        kernel = observed.get("host_kernel", "") if isinstance(observed, dict) else ""
        abi = re.fullmatch(r"Linux (\d+\.\d+)\.\d+[-\w.]* (x86_64)", kernel)
        container = env.get("container")
        graphics = container.get("graphics") if isinstance(container, dict) else None
        if (not abi or observed != {"host_kernel": kernel} or env.get("kernel_abi") != f"Linux {abi.group(1)} {abi.group(2)}"
                or not all(env.get(k) for k in ("runner_os","runner_arch","image_os","image_version","host_os_release","docker","compose"))
                or not isinstance(graphics, dict) or "swiftshader" not in str(graphics.get("renderer", "")).lower()
                or graphics.get("launch_args") != ["--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-dev-shm-usage"]
                or not all(graphics.get(k) for k in ("vendor","version","shading_language","max_texture_size","fragment_high_float"))
                or not all(container.get(k) for k in ("node","npm","playwright","browser","platform","arch","qa_dependencies","game_dependencies"))):
            raise ValueError("unclassified semantic environment or observed kernel")
    return report["input_hash"]


def exact_receipt(receipt, sha, run_id, attempt, repo, hashes):
    base = {"schema": receipt.get("schema"), "profile": "release", "repository": repo, "sha": sha,
            "run_id": int(run_id), "run_attempt": int(attempt), "files": hashes}
    if receipt.get("schema") == 1:
        if receipt != base:
            raise ValueError("wrong SHA/run/attempt or changed content in playable artifact")
        return "full"
    if receipt.get("schema") != 2:
        raise ValueError("unsupported receipt schema")
    validate_input(receipt)
    mode = receipt.get("proof_mode")
    if mode not in ("full", "content-reused", "scoped", "qa-equivalent", "budgeted"):
        raise ValueError("unknown proof mode")
    base.update({"proof_mode": mode, "input_hash": receipt["input_hash"], "input": receipt["input"]})
    if receipt["input"]["schema"] == 2:
        base["observed"] = receipt["observed"]
    if "scope" in receipt:
        from scope_proof import validate_scope
        base["scope"] = validate_scope(receipt["scope"])
    if mode in ("content-reused", "scoped", "qa-equivalent"):
        source = receipt.get("original_full")
        if not isinstance(source, dict) or source.get("proof_mode") != "full" or source.get("sha") == sha or source.get("run_id") == run_id:
            raise ValueError("invalid original full proof")
        base["original_full"] = source
    if mode == "scoped":
        changed = receipt.get("changed_groups")
        if not isinstance(changed,list) or not changed or sorted(set(changed))!=changed or not set(changed).issubset(receipt.get("scope",{}).get("groups",{})):
            raise ValueError("invalid affected presentation scope")
        base["changed_groups"] = changed
    if mode == "qa-equivalent":
        from qa_equivalence import validate_equivalence
        base["qa_equivalence"] = validate_equivalence(receipt.get("qa_equivalence"))
    if mode == "budgeted":
        from budgeted_proof import validate_plan
        base["budget"] = validate_plan(receipt.get("budget"))
    if receipt != base:
        raise ValueError("invalid receipt or changed static files")
    return mode


def gh_archive(repo, artifact):
    """Read one authorized small static ZIP; validate API digest before parsing."""
    endpoint = f"repos/{repo}/actions/artifacts/{int(artifact['artifact_id'])}/zip"
    p = subprocess.run(["gh", "api", "--method", "GET", endpoint],
                       check=True, capture_output=True, timeout=60)
    raw = p.stdout
    if hashlib.sha256(raw).hexdigest() != artifact["artifact_digest"].removeprefix("sha256:"):
        raise ValueError("original artifact ZIP digest mismatch")
    if len(raw) > 100 * 1024 * 1024:
        raise ValueError("original artifact too large for bounded manifest validation")
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        infos = [i for i in z.infolist() if not i.is_dir()]
        if (len({i.filename for i in infos}) != len(infos) or
                sum(i.file_size for i in infos) > 200 * 1024 * 1024):
            raise ValueError("duplicate or oversize original artifact entries")
        for i in infos:
            path = Path(i.filename)
            if path.is_absolute() or ".." in path.parts or "\\" in i.filename or (i.external_attr >> 16) & 0o170000 == 0o120000:
                raise ValueError("unsafe original artifact entry")
        hashes = {i.filename: hashlib.sha256(z.read(i)).hexdigest() for i in infos if i.filename != MANIFEST}
        if "contact-build.json" in hashes or "index.html" not in hashes:
            raise ValueError("invalid original static artifact")
        html = z.read("index.html").decode("utf-8")
        for pattern in (r'src="(\./assets/[^"]+\.js)"', r'href="(\./assets/[^"]+\.css)"'):
            match = re.search(pattern, html)
            if not match or match.group(1)[2:] not in hashes:
                raise ValueError("original artifact JS/CSS missing")
        receipt = json.loads(z.read(MANIFEST))
    return receipt, hashes


def verified_original(api, repo, source, archive=gh_archive):
    """Original proof must a genuine full run. Content-reused chains forbidden."""
    repo_id = api("")["id"]
    workflow = api("/actions/workflows/contact-ci.yml")["id"]
    run = api(f"/actions/runs/{int(source['run_id'])}")
    proven = run_proof(api, repo, repo_id, workflow, run, source["sha"], full_only=True, input_index=True)
    if proven != source:
        raise ValueError("original full run/attempt/artifact no longer proven")
    receipt, hashes = archive(repo, source)
    mode = exact_receipt(receipt, source["sha"], source["run_id"], source["run_attempt"], repo, hashes)
    if mode != "full" or receipt.get("schema") != 2:
        raise ValueError("original artifact is not a content-indexed full release")
    return receipt


def make_manifest(root, sha, run_id, attempt, repo, input_path=None, content_path=None, scope_path=None, scope_source=None, qa_source=None, budget_source=None):
    hashes = file_hashes(root)
    validate_static(root, hashes)
    receipt = {"schema": 1, "profile": "release", "repository": repo, "sha": sha,
               "run_id": int(run_id), "run_attempt": int(attempt), "files": hashes}
    if input_path:
        report = json.loads(Path(input_path).read_text(encoding="utf-8"))
        receipt.update({"schema": 2, "proof_mode": "full", "input_hash": validate_input(report), "input": report["input"]})
        if report["input"]["schema"] == 2:
            receipt["observed"] = report["observed"]
        if scope_path:
            from scope_proof import validate_scope
            receipt["scope"] = validate_scope(json.loads(Path(scope_path).read_text()))
        if sum(bool(p) for p in (content_path,scope_source,qa_source,budget_source)) > 1:
            raise ValueError("release reuse modes mutually exclusive")
        if content_path:
            match = json.loads(Path(content_path).read_text(encoding="utf-8"))
            source = match["source"]
            original = verified_original(gh_api(repo), repo, source)
            if original["input_hash"] != receipt["input_hash"] or original["input"] != receipt["input"] or original["files"] != hashes:
                raise ValueError("new build differs from original full input/output proof")
            receipt.update({"proof_mode": "content-reused", "original_full": source})
        if scope_source:
            from scope_proof import verify_scope_original
            match=json.loads(Path(scope_source).read_text())
            receipt.update({"proof_mode":"scoped","original_full":match["source"],"changed_groups":match["changed_groups"]})
            verify_scope_original(gh_api(repo),repo,receipt)
        if qa_source:
            from qa_equivalence import verify_original
            match=json.loads(Path(qa_source).read_text())
            receipt.update({"proof_mode":"qa-equivalent","original_full":match["source"],"qa_equivalence":match["qa_equivalence"]})
            verify_original(gh_api(repo),repo,receipt)
        if budget_source:
            from budgeted_proof import validate_plan
            receipt.update({"proof_mode":"budgeted","budget":validate_plan(json.loads(Path(budget_source).read_text()))})
    elif content_path or scope_path or scope_source or qa_source or budget_source:
        raise ValueError("reuse without fingerprint")
    exact_receipt(receipt, sha, run_id, attempt, repo, hashes)
    (Path(root) / MANIFEST).write_text(json.dumps(receipt, sort_keys=True, indent=2) + "\n", encoding="utf-8")
    return receipt


def verify_manifest(root, sha, run_id, attempt, repo, api=None, archive=gh_archive):
    hashes = file_hashes(root)
    validate_static(root, hashes)
    receipt = json.loads((Path(root) / MANIFEST).read_text(encoding="utf-8"))
    mode = exact_receipt(receipt, sha, run_id, attempt, repo, hashes)
    if mode == "content-reused":
        original = verified_original(api or gh_api(repo), repo, receipt["original_full"], archive)
        if original["input_hash"] != receipt["input_hash"] or original["input"] != receipt["input"] or original["files"] != hashes:
            raise ValueError("original full proof not equivalent to present input and artifact")
    if mode == "scoped":
        from scope_proof import verify_scope_original, verify_scope_families
        backend=api or gh_api(repo)
        verify_scope_original(backend,repo,receipt)
        verify_scope_families(backend,repo,receipt)
    if mode == "qa-equivalent":
        from qa_equivalence import verify_original, verify_current
        verify_original(api or gh_api(repo),repo,receipt,archive)
        verify_current(api or gh_api(repo),repo,receipt)
    if mode == "budgeted":
        from budgeted_proof import verify_current
        verify_current(api or gh_api(repo),repo,receipt)
    return receipt

def write_outputs(**values):
    with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as f:
        for key, value in values.items():
            # all outputs are controlled fields, never user-entered/shell text
            if "\n" in str(value) or "\r" in str(value):
                raise ValueError("invalid output")
            f.write(f"{key}={value}\n")


def gh_api(repo):
    def get(path):
        p = subprocess.run(
            ["gh", "api", "--method", "GET", f"repos/{repo}{path}"],
            check=True, capture_output=True, text=True, timeout=30)
        return json.loads(p.stdout)
    return get


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("command", choices=["select", "main-green", "course", "make-manifest", "verify-manifest"])
    parser.add_argument("--sha", required=True)
    parser.add_argument("--repo", default=os.environ.get("GITHUB_REPOSITORY"))
    parser.add_argument("--exclude-run", type=int, default=0)
    parser.add_argument("--branch-only", action="store_true")
    parser.add_argument("--trigger-run", type=int)
    parser.add_argument("--directory")
    parser.add_argument("--input-report")
    parser.add_argument("--content-source")
    parser.add_argument("--scope-report")
    parser.add_argument("--scope-source")
    parser.add_argument("--qa-equivalent-source")
    parser.add_argument("--budget-report")
    parser.add_argument("--expected-mode", choices=["full","content-reused","scoped","qa-equivalent","budgeted"])
    parser.add_argument("--run-id", type=int)
    parser.add_argument("--attempt", type=int)
    args = parser.parse_args()
    if not HEX.fullmatch(args.sha) or not args.repo:
        parser.error("full immutable SHA and repository are required")
    api = gh_api(args.repo)
    if args.command == "select":
        proof = select_proof(api, args.repo, args.sha, args.exclude_run, args.branch_only)
        if proof:
            print("Exact Docker QA proof: " + json.dumps(proof, sort_keys=True))
            write_outputs(**proof)
        else:
            print("No reusable exact SHA proof; qualify this commit.")
    elif args.command == "main-green":
        rid = main_green(api, args.repo, args.sha, args.trigger_run)
        if not rid:
            print("No successful current-main workflow for this SHA.")
            return 1
        write_outputs(main_run_id=rid)
    elif args.command == "course":
        status, run_id, build_run = course_status_details(api, args.repo, args.sha)
        print(f"Course CI: {status}, main run {run_id}, actual build run {build_run}")
        if status == "green":
            write_outputs(course_run_id=run_id,course_build_run_id=build_run)
            return 0
        return 2 if status == "pending" else 1
    else:
        if not args.directory or not args.run_id or not args.attempt:
            parser.error("manifest operations require directory, run-id and attempt")
        if args.command == "make-manifest":
            proof = make_manifest(args.directory, args.sha, args.run_id, args.attempt, args.repo,
                                  args.input_report, args.content_source, args.scope_report, args.scope_source, args.qa_equivalent_source, args.budget_report)
        else:
            proof = verify_manifest(args.directory, args.sha, args.run_id, args.attempt, args.repo)
            if args.expected_mode and proof.get("proof_mode", "full") != args.expected_mode:
                raise ValueError("receipt proof mode does not match the actual completed job steps")
        print(f"Verified {len(proof['files'])} static files, exact SHA {args.sha}, run {args.run_id}, attempt {args.attempt}")
        if args.command == "verify-manifest":
            write_outputs(verified="true", proof_mode=proof.get("proof_mode", "full"), original_full_run=proof.get("original_full", {}).get("run_id", proof["run_id"]))
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as error:
        # No silent acceptance if a GitHub API/tool/manifest is missing or malformed.
        print(f"Release proof check failed: {type(error).__name__}: {error}", file=sys.stderr)
        sys.exit(1)

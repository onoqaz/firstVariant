#!/usr/bin/env python3
"""Select only an exact, complete CI proof; never infer quality from a skipped job.

Uses the GitHub CLI's authenticated REST client. All queries are read-only.
The same pure validation is exercised by test_release_proof.py.
"""
import argparse
import datetime as dt
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys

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
COURSE_STEPS = (
    "Run npm run sync",
    "Run node scripts/check-course-integrity.mjs",
    "Run node scripts/wiper-model-regression.mjs",
    "Validate reviewed course SVG files",
    "Run npm run lint",
    "Run npm run typecheck",
    "Run npm run build",
)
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


def valid_run(run, repo, repo_id, workflow, sha, allowed=TRUSTED, exclude=0):
    return (
        isinstance(run.get("id"), int) and run["id"] > 0 and run["id"] != exclude
        and run.get("workflow_id") == workflow
        and run.get("head_sha") == sha
        and run.get("head_branch") in allowed
        and run.get("event") in EVENTS and complete_green(run)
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


def valid_artifact(artifact, run, repo_id, job, now):
    source = artifact.get("workflow_run") or {}
    try:
        # Reject an artifact left from a different attempt, including retained artifacts
        # after a rerun where the export step did not execute.
        upload = next(s for s in job["steps"] if s["name"] == "Upload verified player build")
        created = timestamp(artifact.get("created_at"))
        start = timestamp(upload.get("started_at"))
        end = timestamp(upload.get("completed_at"))
        return (
            artifact.get("name") == "contact-playable"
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


def select_proof(api, repo, sha, exclude=0, branch_only=False):
    info = api("")
    repo_id = info["id"]
    workflow = api("/actions/workflows/contact-ci.yml")["id"]
    query = f"/actions/workflows/contact-ci.yml/runs?head_sha={sha}&status=success&per_page=100"
    allowed = TRUSTED - {"main"} if branch_only else TRUSTED
    for run in api(query).get("workflow_runs", []):
        if not valid_run(run, repo, repo_id, workflow, sha, allowed, exclude):
            continue
        rid, attempt = run["id"], run["run_attempt"]
        jobs = api(f"/actions/runs/{rid}/attempts/{attempt}/jobs?per_page=100").get("jobs", [])
        qualifying = [j for j in jobs if valid_job(j, run, "docker-qa", RELEASE_STEPS)]
        if len(qualifying) != 1:
            continue
        artifacts = api(f"/actions/runs/{rid}/artifacts?name=contact-playable&per_page=100").get("artifacts", [])
        artifacts = [a for a in artifacts if a.get("name") == "contact-playable"]
        if len(artifacts) != 1 or not valid_artifact(artifacts[0], run, repo_id, qualifying[0], dt.datetime.now(dt.timezone.utc)):
            continue
        return {"sha": sha, "run_id": rid, "run_attempt": attempt,
                "artifact_id": artifacts[0]["id"], "artifact_digest": artifacts[0]["digest"],
                "branch": run["head_branch"], "job_id": qualifying[0]["id"]}
    return None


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


def course_status(api, repo, sha):
    """Return (state, run ID): latest exact main course run must be fully green."""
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
            return "pending", None
        if not valid_run(run, repo, repo_id, workflow, sha, {"main"}):
            return "red", None
        jobs = api(f"/actions/runs/{run['id']}/attempts/{run['run_attempt']}/jobs?per_page=100").get("jobs", [])
        if any(valid_job(j, run, "check", COURSE_STEPS) for j in jobs):
            return "green", run["id"]
        return "red", None
    return "pending", None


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


def make_manifest(root, sha, run_id, attempt, repo):
    # Called only after Docker QA and export both completed successfully.
    hashes = file_hashes(root)
    validate_static(root, hashes)
    receipt = {"schema": 1, "profile": "release", "repository": repo, "sha": sha,
               "run_id": int(run_id), "run_attempt": int(attempt), "files": hashes}
    (Path(root) / MANIFEST).write_text(json.dumps(receipt, sort_keys=True, indent=2) + "\n", encoding="utf-8")
    return receipt


def verify_manifest(root, sha, run_id, attempt, repo):
    hashes = file_hashes(root)
    validate_static(root, hashes)
    receipt = json.loads((Path(root) / MANIFEST).read_text(encoding="utf-8"))
    expected = {"schema": 1, "profile": "release", "repository": repo, "sha": sha,
                "run_id": int(run_id), "run_attempt": int(attempt), "files": hashes}
    if receipt != expected:
        raise ValueError("wrong SHA/run/attempt or changed content in playable artifact")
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
    parser.add_argument("--run-id", type=int)
    parser.add_argument("--attempt", type=int)
    args = parser.parse_args()
    if not HEX.fullmatch(args.sha) or not args.repo:
        parser.error("full immutable SHA and repository are required")
    api = gh_api(args.repo)
    if args.command == "select":
        proof = select_proof(api, args.repo, args.sha, args.exclude_run, args.branch_only)
        if proof:
            print("Exact full Docker QA proof: " + json.dumps(proof, sort_keys=True))
            write_outputs(**proof)
        else:
            print("No reusable full proof for the exact SHA; run full Docker QA.")
    elif args.command == "main-green":
        rid = main_green(api, args.repo, args.sha, args.trigger_run)
        if not rid:
            print("No successful current-main workflow for this SHA.")
            return 1
        write_outputs(main_run_id=rid)
    elif args.command == "course":
        status, run_id = course_status(api, args.repo, args.sha)
        print(f"Course CI: {status}, run {run_id}")
        if status == "green":
            write_outputs(course_run_id=run_id)
            return 0
        return 2 if status == "pending" else 1
    else:
        if not args.directory or not args.run_id or not args.attempt:
            parser.error("manifest operations require directory, run-id and attempt")
        fn = make_manifest if args.command == "make-manifest" else verify_manifest
        proof = fn(args.directory, args.sha, args.run_id, args.attempt, args.repo)
        print(f"Verified {len(proof['files'])} static files, exact SHA {args.sha}, run {args.run_id}, attempt {args.attempt}")
        if args.command == "verify-manifest":
            write_outputs(verified="true")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as error:
        # No silent acceptance if a GitHub API/tool/manifest is missing or malformed.
        print(f"Release proof check failed: {type(error).__name__}: {error}", file=sys.stderr)
        sys.exit(1)

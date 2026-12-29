#!/usr/bin/env python3
"""Advisory timing diagnostics, not a release gate or a telemetry service."""
import argparse
import datetime as dt
import json
import os
from pathlib import Path
import re
import subprocess


def parse_time(value):
    return dt.datetime.fromisoformat(value.replace("Z", "+00:00"))


def completed_steps(jobs, name):
    job = next(j for j in jobs if j.get("name") == name)
    rows = []
    for step in job.get("steps", []):
        start, end = step.get("started_at"), step.get("completed_at")
        if step.get("status") != "completed" or not start or not end or step.get("conclusion") == "skipped":
            continue
        seconds = max(0, (parse_time(end) - parse_time(start)).total_seconds())
        rows.append({"name": step["name"], "seconds": round(seconds, 2),
                     "result": step.get("conclusion"), "optimize": seconds > 30})
    return rows


def browser_intervals(log):
    # GitHub runner timestamp + actual E2E progress checkpoint. A gap can cover
    # several actions; it is not the exact duration of a separately isolated test.
    checkpoints = []
    for line in log.splitlines():
        match = re.match(r"^(\S+)\s+.*?\[browser QA \d+\]\s+(.+)$", line)
        if not match:
            continue
        try:
            # datetime accepts six microseconds; runner timestamps can have seven.
            checkpoints.append((parse_time(match[1]), match[2]))
        except ValueError:
            continue
    rows = []
    for (start, previous), (end, name) in zip(checkpoints, checkpoints[1:]):
        sec = max(0, (end - start).total_seconds())
        if sec > 30:
            rows.append({"after": previous, "before": name, "seconds": round(sec, 2)})
    return sorted(rows, key=lambda r: -r["seconds"])


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--run-id", type=int)
    parser.add_argument("--attempt", type=int)
    parser.add_argument("--profile", choices=["smoke", "release"])
    parser.add_argument("--reused", default="false")
    parser.add_argument("--content-reused", default="false")
    parser.add_argument("--scoped", default="false")
    parser.add_argument("--output-dir", type=Path)
    parser.add_argument("--log", type=Path, help="Optional completed GitHub E2E log; prints >30s checkpoint intervals")
    args = parser.parse_args()
    if args.log:
        print(json.dumps(browser_intervals(args.log.read_text(encoding="utf-8")), ensure_ascii=False, indent=2))
        return
    if not all((args.run_id, args.attempt, args.output_dir, args.profile)):
        parser.error("need run-id, attempt, profile and output-dir, or --log")
    repo = os.environ["GITHUB_REPOSITORY"]
    endpoint = f"repos/{repo}/actions/runs/{args.run_id}/attempts/{args.attempt}/jobs?per_page=100"
    response = subprocess.run(["gh", "api", "--method", "GET", endpoint],
                              capture_output=True, text=True, check=True, timeout=20)
    rows = completed_steps(json.loads(response.stdout)["jobs"], "docker-qa")
    data = {"run_id": args.run_id, "attempt": args.attempt,
            "profile": args.profile, "reused": args.reused == "true",
            "content_reused": args.content_reused == "true",
            "scoped": args.scoped == "true",
            "partial_snapshot": True, "threshold_seconds": 30, "steps": rows}
    args.output_dir.mkdir(parents=True, exist_ok=True)
    (args.output_dir / "steps.json").write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    md = ["### Pipeline timing (advisory, completed-step snapshot)",
          f"Profile: {args.profile}; exact artifact reused: {args.reused}; identical input proof reused: {args.content_reused}; scoped family proof: {args.scoped}.",
          "Flag >30s or repeated work for durable optimization; not a failed check.",
          "", "| Completed step | Seconds | Result | Optimize |", "|---|---:|---|---|"]
    for row in sorted(rows, key=lambda x: -x["seconds"]):
        safe_name = str(row["name"]).replace("|", "\\|")
        md.append(f"| {safe_name} | {row['seconds']} | {row['result']} | {'yes' if row['optimize'] else ''} |")
    report = "\n".join(md) + "\n"
    (args.output_dir / "steps.md").write_text(report, encoding="utf-8")
    print(report)
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f:
            f.write(report)


if __name__ == "__main__":
    main()

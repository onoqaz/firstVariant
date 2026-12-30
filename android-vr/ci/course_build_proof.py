#!/usr/bin/env python3
"""Exact immutable course build receipts, only for a main push."""
from pathlib import Path
import datetime as dt
import json
import os
import subprocess

from release_proof import (COURSE_BUILD_STEPS, TRUSTED, gh_api, timestamp, valid_artifact,
                           valid_job, valid_run, write_outputs)

ARTIFACT="contact-course-build-reuse"
CONFIRM="Confirm exact course build reuse"
UPLOAD="Upload exact course build reuse receipt"
SOURCE_BRANCHES=TRUSTED-{"main"}

def course_workflow(api):
    return api("/actions/workflows/ci.yml")["id"]

def source_record(api,repo,repo_id,workflow,sha,run,before,exclude):
    if (not valid_run(run,repo,repo_id,workflow,sha,SOURCE_BRANCHES,exclude)
            or run.get("event")!="push"
            or timestamp(run["updated_at"])>before):
        return None
    jobs=api(f"/actions/runs/{run['id']}/attempts/{run['run_attempt']}/jobs?per_page=100")
    if jobs.get("total_count",0)>100:
        return None
    actual=[j for j in jobs.get("jobs",[]) if valid_job(j,run,"check",COURSE_BUILD_STEPS)]
    if len(actual)!=1:
        return None
    # The original source must have performed the build, not recursively reused it.
    if any(s.get("name")==CONFIRM and s.get("conclusion")=="success" for s in actual[0].get("steps",[])):
        return None
    if timestamp(actual[0]["completed_at"])>before:
        return None
    return {"run_id":run["id"],"run_attempt":run["run_attempt"],"job_id":actual[0]["id"],
            "branch":run["head_branch"]}

def receipt(repo,main,source):
    return {"schema":1,"mode":"exact-trusted-course-build","repository":repo,"sha":main["head_sha"],
            "run_id":main["id"],"run_attempt":main["run_attempt"],"original":source}

def find_source(api,repo,sha,rid,attempt):
    repo_id=api("")["id"]; workflow=course_workflow(api)
    main=api(f"/actions/runs/{rid}")
    if (not valid_run(main,repo,repo_id,workflow,sha,{"main"},require_green=False)
            or main.get("event")!="push" or main.get("status")!="in_progress"
            or main.get("run_attempt")!=attempt):
        return None
    before=timestamp(main["created_at"])
    runs=api(f"/actions/workflows/ci.yml/runs?head_sha={sha}&event=push&per_page=100").get("workflow_runs",[])
    for run in runs:
        source=source_record(api,repo,repo_id,workflow,sha,run,before,rid)
        if source:
            return receipt(repo,main,source)
    return None

def verify_reuse(api,repo,repo_id,workflow,main,jobs):
    """Pages independently verifies the current main receipt and original actual source."""
    matches=[j for j in jobs if valid_job(j,main,"check",(CONFIRM,UPLOAD))]
    if len(matches)!=1:
        return None
    j=matches[0]
    if any(s.get("name") in COURSE_BUILD_STEPS and s.get("conclusion")=="success" for s in j["steps"]):
        return None
    rid=main["id"]
    payload=api(f"/actions/runs/{rid}/artifacts?name={ARTIFACT}&per_page=100")
    if payload.get("total_count",0)>100:
        return None
    assets=[a for a in payload.get("artifacts",[]) if a.get("name")==ARTIFACT]
    if len(assets)!=1 or not valid_artifact(assets[0],main,repo_id,j,dt.datetime.now(dt.timezone.utc),ARTIFACT,UPLOAD):
        return None
    from qa_equivalence import system_archive
    r=system_archive(repo,assets[0])
    original=r.get("original") if isinstance(r,dict) else None
    if (not isinstance(original,dict) or not isinstance(original.get("run_id"),int)
            or original["run_id"]==rid):
        return None
    run=api(f"/actions/runs/{original['run_id']}")
    source=source_record(api,repo,repo_id,workflow,main["head_sha"],run,timestamp(main["created_at"]),rid)
    if source is None or r!=receipt(repo,main,source):
        return None
    return source

def main():
    repo,sha,rid,attempt=(os.environ[k] for k in ("GITHUB_REPOSITORY","GITHUB_SHA","GITHUB_RUN_ID","GITHUB_RUN_ATTEMPT"))
    if os.environ.get("GITHUB_EVENT_NAME")!="push" or os.environ.get("GITHUB_REF_NAME")!="main":
        return
    try:
        r=find_source(gh_api(repo),repo,sha,int(rid),int(attempt))
    except (ValueError,KeyError,OSError,subprocess.SubprocessError) as e:
        print("Exact course source unavailable; run actual Docker build:",type(e).__name__)
        return
    if not r:
        print("No original exact trusted course build; run actual Docker build.")
        return
    out=Path("artifacts/course-build-reuse/result.json")
    out.parent.mkdir(parents=True,exist_ok=True)
    out.write_text(json.dumps(r,sort_keys=True,indent=2)+"\n")
    print(f"Reusing actual course Docker build from trusted run {r['original']['run_id']} / job {r['original']['job_id']} for exact SHA {sha}")
    write_outputs(selected="true")

if __name__=="__main__":
    main()

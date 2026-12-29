#!/usr/bin/env python3
"""Narrow scoped release: only presentation leaves of actually covered order UIDs."""
import argparse
import json
from functools import lru_cache
import os
from pathlib import Path
import re
import subprocess
from concurrent.futures import ThreadPoolExecutor

from family_proof import projects, compute_key, verify_current_family, independent_specs
from scope_data import family_partition
from release_proof import (TRUSTED, HEX, MANIFEST, file_hashes, validate_static, canonical_hash, validate_input, gh_api, select_proof,
                           gh_archive, exact_receipt, verified_original, write_outputs)

HASH = re.compile(r"^[a-f0-9]{64}$")


def snapshot(environment):
    validate_input(environment)
    configured=projects()
    part=family_partition(configured,independent_specs(configured))
    return {"schema":1,"common_hash":part["common_hash"],"project_contract_hash":canonical_hash(configured),
            "groups":part["groups"],"family_keys":{name:compute_key(name,environment,part)["input_hash"] for name in configured},
            "local_leaf_counts":part["local_leaf_counts"]}


def validate_scope(scope):
    if not isinstance(scope,dict) or scope.get("schema")!=1:
        raise ValueError("missing scoped presentation snapshot")
    configured=projects()
    names=set(configured)
    if (scope.get("project_contract_hash")!=canonical_hash(configured)
            or not HASH.fullmatch(scope.get("common_hash",""))
            or any(set(scope.get(k,{}))!=names for k in ("groups","family_keys","local_leaf_counts"))
            or any(not HASH.fullmatch(v) for k in ("groups","family_keys") for v in scope[k].values())
            or any(not isinstance(v,int) or v<0 for v in scope["local_leaf_counts"].values())):
        raise ValueError("scope contract, common hash or family keys inconsistent")
    return scope


def changes(original, current, environment, source_environment):
    validate_scope(original); validate_scope(current)
    if (original["common_hash"]!=current["common_hash"]
            or original["project_contract_hash"]!=current["project_contract_hash"]
            or original["local_leaf_counts"]!=current["local_leaf_counts"]
            or environment!=source_environment):
        return None
    changed=sorted(g for g in current["groups"] if current["groups"][g]!=original["groups"][g])
    # Independent group keys must change exactly with affected presentation data.
    if {g for g in current["family_keys"] if current["family_keys"][g]!=original["family_keys"][g]}!=set(changed):
        return None
    return changed or None


def find_scope(api, repo, sha, report, environment):
    validate_scope(report);validate_input(environment)
    main=api("/git/refs/heads/main")["object"]["sha"]
    if main==sha or not HEX.fullmatch(main):
        return None
    source=select_proof(api,repo,main)
    if not source:
        return None
    receipt, hashes=gh_archive(repo,source)
    mode=exact_receipt(receipt,main,source["run_id"],source["run_attempt"],repo,hashes)
    if mode!=source["proof_mode"]:
        return None
    if mode in ("content-reused","scoped"):
        source=receipt["original_full"]
    elif mode!="full":
        return None
    original=verified_original(api,repo,source)
    # Source must be part of the current history; checkout has full small repo.
    if subprocess.run(["git","merge-base","--is-ancestor",source["sha"],sha],timeout=30).returncode!=0:
        return None
    if not original.get("scope"):
        return None
    changed=changes(original["scope"],report,environment["input"]["environment"],original["input"]["environment"])
    if changed:
        print(f"Scoped isolated presentation/spec release: original full {source['run_id']}, changed families {changed}")
        return {"source":source,"changed_groups":changed}
    return None


def verify_scope_original(api,repo,receipt):
    original=verified_original(api,repo,receipt["original_full"])
    expected=changes(original["scope"],receipt["scope"],receipt["input"]["environment"],original["input"]["environment"])
    if expected is None or expected!=receipt.get("changed_groups"):
        raise ValueError("scoped release is not confined to covered presentation/spec inputs")
    return original


def verify_scope_families(api,repo,receipt,allow_current=False):
    keys=receipt["scope"]["family_keys"]
    cached=lru_cache(maxsize=256)(api)
    rid,attempt=receipt["run_id"],receipt["run_attempt"]
    for path in ("","/actions/workflows/contact-ci.yml",f"/actions/runs/{rid}",f"/actions/runs/{rid}/attempts/{attempt}/jobs?per_page=100"):
        cached(path)
    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(lambda item:verify_current_family(cached,repo,rid,attempt,receipt["sha"],item[0],item[1],allow_current),keys.items()))
    print(f"Scoped release independently verified {len(keys)} actual/reused family receipts from current run.")


def main():
    p=argparse.ArgumentParser()
    p.add_argument("command",choices=("snapshot","find","gate"))
    p.add_argument("--environment",type=Path)
    p.add_argument("--report",type=Path)
    p.add_argument("--directory",type=Path)
    p.add_argument("--output",type=Path)
    args=p.parse_args()
    if args.command=="gate":
        repo,sha,rid,attempt=(os.environ[k] for k in ("GITHUB_REPOSITORY","GITHUB_SHA","GITHUB_RUN_ID","GITHUB_RUN_ATTEMPT"))
        hashes=file_hashes(args.directory);validate_static(args.directory,hashes)
        proof=json.loads((args.directory/MANIFEST).read_text())
        if exact_receipt(proof,sha,int(rid),int(attempt),repo,hashes)!="scoped":
            raise ValueError("wrong current scoped release receipt")
        api=gh_api(repo)
        verify_scope_original(api,repo,proof)
        verify_scope_families(api,repo,proof,allow_current=True)
        return
    environment=json.loads(args.environment.read_text())
    if args.command=="snapshot":
        report=snapshot(environment)
        validate_scope(report)
        args.report.write_text(json.dumps(report,sort_keys=True,indent=2)+"\n")
        print(f"Scoped snapshot common {report['common_hash']}; covered presentation leaves {report['local_leaf_counts']}")
        write_outputs(ready="true")
    else:
        report=json.loads(args.report.read_text())
        repo=os.environ["GITHUB_REPOSITORY"]
        found=find_scope(gh_api(repo),repo,os.environ["GITHUB_SHA"],report,environment)
        if found:
            args.output.write_text(json.dumps(found,sort_keys=True,indent=2)+"\n")
            write_outputs(matched="true")
        else:
            print("No proven isolated presentation/spec scope; full qualification required.")

if __name__=="__main__":
    main()

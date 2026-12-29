#!/usr/bin/env python3
"""Conservative cross-commit browser proof, only identical complete input/output."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess

from release_proof import (HEX, canonical_hash, file_hashes, validate_static, validate_input,
                           gh_api, run_proof, verified_original, write_outputs)

# These namespaces are independently validated or are design-only. All other
# tracked files, including unknown additions, are included by default.
def excluded(name):
    return (name in ("ACTION_ROADMAP.md", "android-vr/tools/source_index.py", "android-vr/tools/context_log.py",
                        "android-vr/tools/merge_scope.py", "android-vr/tools/scaffold-order.mjs",
                        "android-vr/tools/README-scaffold-order.md", "android-vr/tools/examples/scaffold-order.demo.json")
            or re.fullmatch(r"android-vr/context-events/event\.[a-f0-9]{32}\.json", name) is not None
            or re.fullmatch(r"android-vr/[^/]+\.md", name) is not None
            or name.startswith(("action/", "android-vr/assets-lab/")))


def command(args, timeout=30, cwd=None):
    return subprocess.run(args, cwd=cwd, check=True, capture_output=True, timeout=timeout).stdout.decode("utf-8").strip()


def tracked_digest(omit=frozenset()):
    root = Path(command(["git", "rev-parse", "--show-toplevel"]))
    # No reuse if checkout has tracked edits. Unknown generated game files also
    # invalidate; normal CI creates only the ignored artifacts directory.
    for args in (["git", "diff", "--quiet", "HEAD", "--"], ["git", "diff", "--cached", "--quiet"]):
        subprocess.run(args, cwd=root, check=True, timeout=30)
    untracked = subprocess.run(["git", "ls-files", "--others", "--exclude-standard", "-z"], cwd=root, check=True, capture_output=True).stdout
    if any(not excluded(os.fsdecode(n)) for n in untracked.split(b"\0") if n):
        raise ValueError("untracked execution input")
    raw = subprocess.run(["git", "ls-files", "--stage", "-z"], cwd=root, check=True, capture_output=True).stdout
    rows = []
    for entry in raw.split(b"\0"):
        if not entry:
            continue
        header, name = entry.split(b"\t", 1)
        mode, _, stage = header.decode("ascii").split()
        name = name.decode("utf-8")
        if excluded(name) or name in omit:
            continue
        if stage != "0" or mode not in ("100644", "100755"):
            raise ValueError(f"unclassified tracked input mode: {name}")
        path = root / name
        if not path.is_file() or path.is_symlink():
            raise ValueError(f"missing tracked input: {name}")
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        rows.append([name, mode, digest])
    return canonical_hash(sorted(rows)), len(rows)


# Record the bytes actually installed in the QA image, not just npm tag names.
# The game dependency lock and pinned base-image digests are also tracked.
NODE = r"""
const fs=require('fs'),path=require('path'),crypto=require('crypto'),cp=require('child_process');
function hashTree(root) {
  const h=crypto.createHash('sha256');
  function walk(rel='') {
    const dir=path.join(root,rel);
    for(const name of fs.readdirSync(dir).sort()){
      const item=path.join(rel,name), full=path.join(root,item), st=fs.lstatSync(full);
      if(st.isDirectory()){walk(item);continue;}
      const kind=st.isSymbolicLink()?'link':st.isFile()?'file':'unknown';
      if(kind==='unknown') throw Error('unknown dependency node '+item);
      const digest=kind==='link'?fs.readlinkSync(full):crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex');
      h.update(JSON.stringify([item,kind,st.mode&511,digest])+'\n');
    }
  }
  walk();return h.digest('hex');
}
const pw=require('playwright');
const browser=pw.chromium.executablePath();
const output={
  node:process.version,npm:cp.execFileSync('npm',['--version'],{encoding:'utf8'}).trim(),
  playwright:require('playwright/package.json').version,platform:process.platform,arch:process.arch,
  browser:cp.execFileSync(browser,['--version'],{encoding:'utf8'}).trim(),
  browsers:fs.readdirSync('/ms-playwright').sort(),
  qa_dependencies:hashTree('/workspace/android-vr/qa/node_modules'),
  game_dependencies:hashTree('/workspace/android-vr/game/node_modules')
};
// Capture the actual software renderer in the pinned browser. Host kernel
// cloud flavour is observational only after this semantic check succeeds.
const launchArgs=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'];
(async()=>{
  const browser=await pw.chromium.launch({headless:true,args:launchArgs});
  try{
    const page=await browser.newPage();
    output.graphics=await page.evaluate(()=>{
      const gl=document.createElement('canvas').getContext('webgl2');
      if(!gl)throw Error('WebGL2 unavailable');
      const debug=gl.getExtension('WEBGL_debug_renderer_info');
      if(!debug)throw Error('Renderer identity unavailable');
      const high=gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT);
      return {
        vendor:gl.getParameter(debug.UNMASKED_VENDOR_WEBGL),
        renderer:gl.getParameter(debug.UNMASKED_RENDERER_WEBGL),
        version:gl.getParameter(gl.VERSION),
        shading_language:gl.getParameter(gl.SHADING_LANGUAGE_VERSION),
        max_texture_size:gl.getParameter(gl.MAX_TEXTURE_SIZE),
        fragment_high_float:[high.rangeMin,high.rangeMax,high.precision]
      };
    });
    output.graphics.launch_args=launchArgs;
    if(!/swiftshader/i.test(output.graphics.renderer))throw Error('Expected explicit SwiftShader software backend');
    console.log(JSON.stringify(output));
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
"""


def fingerprint():
    tracked, count = tracked_digest()
    # Capture stable execution identity. Digests are pinned in both Dockerfiles.
    container = json.loads(command(["docker", "compose", "run", "--rm", "--no-deps", "qa", "node", "-e", NODE], timeout=90))
    for key in ("node","npm","playwright","browser","qa_dependencies","game_dependencies"):
        if not container.get(key):
            raise ValueError("incomplete container fingerprint")
    kernel = command(["uname", "-mrs"])
    abi = re.fullmatch(r"Linux (\d+\.\d+)\.\d+[-\w.]* (x86_64)", kernel)
    if not abi:
        raise ValueError("unclassified host kernel ABI")
    env = {
        "runner_os": os.environ.get("RUNNER_OS", ""),
        "runner_arch": os.environ.get("RUNNER_ARCH", ""),
        "image_os": os.environ.get("ImageOS", ""),
        "image_version": os.environ.get("ImageVersion", ""),
        "host_os_release": hashlib.sha256(Path("/etc/os-release").read_bytes()).hexdigest(),
        "kernel_abi": f"Linux {abi.group(1)} {abi.group(2)}",
        "docker": command(["docker", "version","--format","{{.Client.Version}} {{.Server.Version}} {{.Server.Arch}}"]),
        "compose": command(["docker","compose","version","--short"]),
        "container": container,
    }
    if not all(env.get(k) for k in ("runner_os","runner_arch","image_os","image_version","docker","compose")):
        raise ValueError("unknown runner identity")
    payload = {"schema": 2, "tracked_input_hash": tracked, "environment": env}
    report = {"input": payload, "input_hash": canonical_hash(payload), "observed": {"host_kernel": kernel}}
    validate_input(report)
    print(f"Browser input hash {report['input_hash']} from {count} tracked execution inputs and actual container/tool identity")
    return report


def find_original(api, repo, current_sha, current_run, report, fresh, origin_reader=verified_original):
    key = validate_input(report)
    root = Path(fresh)
    hashes = file_hashes(root)
    validate_static(root, hashes)
    repo_id = api("")["id"]
    workflow = api("/actions/workflows/contact-ci.yml")["id"]
    index_name = f"contact-full-input-{key}"
    # Index only routes to candidates, never constitutes proof itself.
    for index in api(f"/actions/artifacts?name={index_name}&per_page=100").get("artifacts", []):
        if index.get("name") != index_name or index.get("expired") is not False:
            continue
        info = index.get("workflow_run") or {}
        sha, rid = info.get("head_sha", ""), info.get("id")
        if (not isinstance(rid, int) or rid == current_run or not HEX.fullmatch(sha)
                or sha == current_sha or info.get("repository_id") != repo_id
                or info.get("head_repository_id") != repo_id):
            continue
        run = api(f"/actions/runs/{rid}")
        source = run_proof(api, repo, repo_id, workflow, run, sha, exclude=current_run, full_only=True, input_index=True)
        if not source:
            continue
        try:
            receipt = origin_reader(api, repo, source)
        except (ValueError, OSError, subprocess.SubprocessError) as exc:
            # Log the failure class, not any URL, archive content or credentials.
            print(f"Original full artifact {rid} rejected: {type(exc).__name__}")
            continue
        if receipt.get("input_hash") == key and receipt.get("input") == report["input"] and receipt.get("files") == hashes:
            print(f"Identical complete input and fresh static output; original full run {rid} SHA {sha}, input hash {key}")
            return {"source": source}
    print(f"No identical indexed original full proof for input hash {key}. New full E2E required for a release.")
    return None


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("command", choices=["fingerprint", "find"])
    parser.add_argument("--report", type=Path, required=True)
    parser.add_argument("--fresh")
    parser.add_argument("--out", type=Path)
    parser.add_argument("--sha", default=os.environ.get("GITHUB_SHA"))
    parser.add_argument("--run-id", type=int, default=os.environ.get("GITHUB_RUN_ID"))
    args = parser.parse_args()
    if args.command == "fingerprint":
        report = fingerprint()
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(json.dumps(report, sort_keys=True, indent=2) + "\n", encoding="utf-8")
        write_outputs(input_hash=report["input_hash"])
    elif args.fresh and args.out and args.sha and args.run_id:
        repo = os.environ["GITHUB_REPOSITORY"]
        report = json.loads(args.report.read_text(encoding="utf-8"))
        match = find_original(gh_api(repo), repo, args.sha, args.run_id, report, args.fresh)
        if match:
            args.out.parent.mkdir(parents=True, exist_ok=True)
            args.out.write_text(json.dumps(match, sort_keys=True, indent=2) + "\n", encoding="utf-8")
            write_outputs(matched="true", original_full_run=match["source"]["run_id"])
    else:
        parser.error("find requires fresh output, result location, SHA and run ID")


if __name__ == "__main__":
    main()

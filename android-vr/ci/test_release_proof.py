import copy
import datetime as dt
import tempfile
import unittest
from pathlib import Path

from release_proof import (
    MANIFEST, RELEASE_STEPS, COURSE_STEPS, make_manifest, verify_manifest, valid_run,
    valid_job, valid_artifact, select_proof, course_status, main_green,
    INPUT_FULL_STEPS, CONTENT_STEPS, SCOPED_STEPS, canonical_hash, file_hashes, exact_receipt,
    verified_original, validate_input,
)

from input_proof import excluded, find_original

SHA = "a" * 40
REPO = "onoqaz/firstVariant"
REPO_ID = 41
RUN_ID = 91
WF = 7
NOW = dt.datetime(2026, 12, 29, tzinfo=dt.timezone.utc)


def run(branch="contact/web-first-mvp", workflow=WF):
    return {"id": RUN_ID, "workflow_id": workflow, "head_sha": SHA, "head_branch": branch,
            "repository": {"id": REPO_ID, "full_name": REPO}, "head_repository": {"id": REPO_ID, "full_name": REPO},
            "event": "push", "status": "completed", "conclusion": "success", "run_attempt": 1}


def job(name="docker-qa", steps=RELEASE_STEPS):
    return {"id": 19, "name": name, "head_sha": SHA, "run_id": RUN_ID, "run_attempt": 1,
            "status": "completed", "conclusion": "success",
            "steps": [{"name": name, "status": "completed", "conclusion": "success",
                       "started_at": "2026-12-29T00:00:00Z", "completed_at": "2026-12-29T00:00:05Z"} for name in steps]}


def artifact():
    return {"name": "contact-playable", "id": 27, "size_in_bytes": 42, "expired": False,
            "created_at": "2026-12-29T00:00:02Z", "expires_at": "2099-01-01T00:00:00Z",
            "digest": "sha256:" + "1" * 64,
            "workflow_run": {"id": RUN_ID, "head_sha": SHA, "head_branch": "contact/web-first-mvp",
                             "repository_id": REPO_ID, "head_repository_id": REPO_ID}}


def fake_api(runs=None, jobs=None, artifacts=None, course=None):
    runs = [run()] if runs is None else runs
    jobs = [job()] if jobs is None else jobs
    artifacts = [artifact()] if artifacts is None else artifacts
    course = [run("main", 8)] if course is None else course
    def get(path):
        if not path: return {"id": REPO_ID}
        if path == "/actions/workflows/contact-ci.yml": return {"id": WF}
        if path == "/actions/workflows/ci.yml": return {"id": 8}
        if path.startswith("/actions/workflows/contact-ci.yml/runs?"): return {"workflow_runs": runs}
        if path.startswith("/actions/workflows/ci.yml/runs?"): return {"workflow_runs": course}
        if path == f"/actions/runs/{RUN_ID}": return runs[0]
        if path.startswith(f"/actions/runs/{RUN_ID}/attempts/1/jobs"): return {"jobs": jobs}
        if path.startswith(f"/actions/runs/{RUN_ID}/artifacts"): return {"artifacts": artifacts}
        raise AssertionError(path)
    return get


class ReleaseEvidenceTests(unittest.TestCase):
    def test_exact_green_trusted(self):
        self.assertTrue(valid_run(run(), REPO, REPO_ID, WF, SHA))
        self.assertEqual(select_proof(fake_api(), REPO, SHA)["artifact_id"], 27)

    def test_wrong_sha_workflow_fork_event_branch_or_cancel(self):
        for changes in [
            {"head_sha": "b"*40}, {"workflow_id": 99}, {"head_repository": {"id": 8, "full_name": "fork/repo"}},
            {"event": "pull_request"}, {"head_branch": "contact/draft/pipeline-opt"}, {"head_branch": "unknown"},
            {"conclusion": "cancelled"}, {"conclusion": "failure"}, {"status": "in_progress"},
        ]:
            with self.subTest(changes=changes):
                self.assertIsNone(select_proof(fake_api(runs=[run() | changes]), REPO, SHA))

    def test_reuse_cannot_reference_self_or_a_prior_skip(self):
        self.assertIsNone(select_proof(fake_api(), REPO, SHA, exclude=RUN_ID))
        skipped = job()
        skipped["steps"][2]["conclusion"] = "skipped"
        self.assertIsNone(select_proof(fake_api(jobs=[skipped]), REPO, SHA))
        self.assertIsNone(select_proof(fake_api(jobs=[job(steps=["Confirm reused release manifest"])]), REPO, SHA))

    def test_wrong_attempt_or_job_or_missing_steps(self):
        for j in [job() | {"run_attempt": 2}, job("fast-smoke"), job(steps=()), job() | {"conclusion": "cancelled"}]:
            self.assertFalse(valid_job(j, run(), "docker-qa", RELEASE_STEPS))

    def test_artifact_missing_duplicate_or_invalid(self):
        self.assertIsNone(select_proof(fake_api(artifacts=[]), REPO, SHA))
        self.assertIsNone(select_proof(fake_api(artifacts=[artifact(), artifact()]), REPO, SHA))
        for changes in [
            {"expired": True}, {"expires_at": "2020-01-01T00:00:00Z"}, {"size_in_bytes": 0},
            {"digest": "absent"}, {"name": "contact-qa"}, {"created_at": "2026-12-28T00:00:00Z"},
            {"workflow_run": artifact()["workflow_run"] | {"head_sha": "b"*40}},
            {"workflow_run": artifact()["workflow_run"] | {"head_repository_id": 88}},
        ]:
            with self.subTest(changes=changes):
                self.assertFalse(valid_artifact(artifact() | changes, run(), REPO_ID, job(), NOW))
                self.assertIsNone(select_proof(fake_api(artifacts=[artifact() | changes]), REPO, SHA))

    def test_scoped_artifact_requires_actual_final_family_gate(self):
        scoped=job(steps=SCOPED_STEPS)
        self.assertIsNone(select_proof(fake_api(jobs=[scoped]),REPO,SHA))
        gate=job("family-scope-gate",("Verify current scoped family receipts",))
        self.assertEqual(select_proof(fake_api(jobs=[scoped,gate]),REPO,SHA)["proof_mode"],"scoped")

    def test_main_green_is_not_itself_full_artifact_proof(self):
        api = fake_api(runs=[run("main")], jobs=[job(steps=())])
        self.assertEqual(main_green(api, REPO, SHA, RUN_ID), RUN_ID)
        self.assertIsNone(select_proof(api, REPO, SHA))

    def test_course_latest_main_result(self):
        self.assertEqual(course_status(fake_api(jobs=[job("check", COURSE_STEPS)]), REPO, SHA), ("green", RUN_ID))
        self.assertEqual(course_status(fake_api(jobs=[job("check", ())]), REPO, SHA), ("red", None))
        self.assertEqual(course_status(fake_api(course=[run("main", 8) | {"status": "in_progress"}]), REPO, SHA), ("pending", None))
        self.assertEqual(course_status(fake_api(course=[run("main", 8) | {"conclusion": "failure"}, run("main", 8)]), REPO, SHA), ("red", None))

    def test_course_exact_reuse_requires_original_actual_build(self):
        from course_build_proof import source_record, CONFIRM
        from release_proof import COURSE_BUILD_STEPS
        before=NOW+dt.timedelta(minutes=2)
        original=run(workflow=8)|{"updated_at":"2026-12-29T00:00:10Z"}
        actual=job("check",COURSE_BUILD_STEPS)|{"completed_at":"2026-12-29T00:00:05Z"}
        api=fake_api(jobs=[actual])
        self.assertEqual(source_record(api,REPO,REPO_ID,8,SHA,original,before,999),
                         {"run_id":RUN_ID,"run_attempt":1,"job_id":19,"branch":"contact/web-first-mvp"})
        for change in ({"head_sha":"b"*40},{"head_branch":"main"},{"event":"pull_request"},
                       {"conclusion":"failure"},{"updated_at":"2026-12-29T00:03:00Z"}):
            self.assertIsNone(source_record(api,REPO,REPO_ID,8,SHA,original|change,before,999))
        self.assertIsNone(source_record(fake_api(jobs=[job("check",(CONFIRM,))]),REPO,REPO_ID,8,SHA,original,before,999))
        self.assertIsNone(source_record(fake_api(jobs=[job("check",COURSE_BUILD_STEPS+(CONFIRM,))]),REPO,REPO_ID,8,SHA,original,before,999))

    def test_cross_sha_input_and_output_proof_never_chains(self):
        payload={"schema":1,"tracked_input_hash":"a"*64,"environment":{"runner":"pinned"}}
        report={"input":payload,"input_hash":canonical_hash(payload)}
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            (root/"assets").mkdir()
            (root/"index.html").write_text('<script src="./assets/x.js"></script><link href="./assets/x.css">')
            (root/"assets/x.js").write_text("const x=1;")
            (root/"assets/x.css").write_text("body{}")
            hashes=file_hashes(root)
            full={"schema":2,"profile":"release","repository":REPO,"sha":SHA,"run_id":RUN_ID,
                  "run_attempt":1,"files":hashes,"proof_mode":"full",**report}
            orig_api=fake_api(jobs=[job(steps=INPUT_FULL_STEPS)])
            source=select_proof(orig_api,REPO,SHA)
            self.assertEqual(verified_original(orig_api,REPO,source,lambda repo, proof: (full,hashes)),full)
            index={"name":"contact-full-input-"+report["input_hash"],"expired":False,
                   "workflow_run":artifact()["workflow_run"]}
            def api(path):
                return {"artifacts":[index]} if path.startswith("/actions/artifacts?") else orig_api(path)
            match=find_original(api,REPO,"b"*40,99,report,root,lambda *args:full)
            self.assertEqual(match["source"],source)
            wrong=report|{"input":{"schema":1,"tracked_input_hash":"c"*64,"environment":{"runner":"pinned"}}}
            wrong["input_hash"]=canonical_hash(wrong["input"])
            self.assertIsNone(find_original(api,REPO,"b"*40,99,wrong,root,lambda *args:full))
            (root/"assets/x.js").write_text("const x=2;")
            self.assertIsNone(find_original(api,REPO,"b"*40,99,report,root,lambda *args:full))
            reused=full|{"sha":"b"*40,"run_id":99,"proof_mode":"content-reused","original_full":source}
            self.assertEqual(exact_receipt(reused,"b"*40,99,1,REPO,hashes),"content-reused")
            with self.assertRaises(ValueError):
                verified_original(fake_api(jobs=[job(steps=CONTENT_STEPS)]),REPO,source,lambda repo,proof:(reused,hashes))
        self.assertTrue(excluded("android-vr/29-pipeline-optimization.md"))
        self.assertTrue(excluded("android-vr/assets-lab/tools.json"))
        self.assertFalse(excluded("android-vr/game/src/model.ts"))
        self.assertFalse(excluded("android-vr/unclassified.json"))

    def test_semantic_graphics_and_kernel_abi(self):
        # Same pinned execution stack with two observed cloud kernel flavours
        # can share a key; different major/minor ABI or backend cannot.
        env={"runner_os":"Linux","runner_arch":"X64","image_os":"ubuntu24","image_version":"1",
             "host_os_release":"a"*64,"docker":"28","compose":"2","kernel_abi":"Linux 7.0 x86_64",
             "container":{"node":"22","npm":"10","browser":"134","playwright":"1.51.1",
                          "platform":"linux","arch":"x64","qa_dependencies":"b"*64,"game_dependencies":"c"*64,
                          "graphics":{"vendor":"Google","renderer":"SwiftShader","version":"WebGL 2",
                                      "shading_language":"GLSL ES 3.0","max_texture_size":8192,
                                      "fragment_high_float":[127,127,23],
                                      "launch_args":["--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-dev-shm-usage"]}}}
        payload={"schema":2,"tracked_input_hash":"a"*64,"environment":env}
        report={"input":payload,"input_hash":canonical_hash(payload),"observed":{"host_kernel":"Linux 7.0.0-1018-aws x86_64"}}
        other=report|{"observed":{"host_kernel":"Linux 7.0.0-1020-azure x86_64"}}
        self.assertEqual(validate_input(report),validate_input(other))
        with self.assertRaises(ValueError):
            validate_input(report|{"observed":{"host_kernel":"Linux 7.1.0-1020-azure x86_64"}})
        no_gpu=env|{"container":env["container"]|{"graphics":env["container"]["graphics"]|{"renderer":"unknown"}}}
        bad=payload|{"environment":no_gpu}
        with self.assertRaises(ValueError):
            validate_input(report|{"input":bad,"input_hash":canonical_hash(bad)})
        self.assertTrue(excluded("android-vr/tools/source_index.py"))
        self.assertTrue(excluded("android-vr/tools/context_log.py"))
        for tool in ("merge_scope.py","scaffold-order.mjs","README-scaffold-order.md","examples/scaffold-order.demo.json"):
            self.assertTrue(excluded("android-vr/tools/"+tool))
        self.assertFalse(excluded("android-vr/tools/examples/unknown-runtime.json"))
        self.assertTrue(excluded("android-vr/context-events/event."+"a"*32+".json"))
        self.assertFalse(excluded("android-vr/context-events/runtime.json"))
        self.assertFalse(excluded("android-vr/tools/new_runtime_tool.py"))
        self.assertFalse(excluded("курс по автоэлектрике/metadata/M01.json"))
        self.assertFalse(excluded("shared/course-registry.mjs"))

    def test_manifest_checked_against_all_actual_files(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root/"assets").mkdir()
            (root/"index.html").write_text('<script src="./assets/x.js"></script><link href="./assets/x.css">')
            (root/"assets/x.js").write_text("const x = 1;")
            (root/"assets/x.css").write_text("body{}")
            self.assertEqual(len(make_manifest(root, SHA, RUN_ID, 1, REPO)["files"]), 3)
            verify_manifest(root, SHA, RUN_ID, 1, REPO)
            for wrong_sha, wrong_id, wrong_attempt in [("b"*40,RUN_ID,1),(SHA,1,1),(SHA,RUN_ID,2)]:
                with self.assertRaises(ValueError):
                    verify_manifest(root, wrong_sha, wrong_id, wrong_attempt, REPO)
            (root/"assets/x.js").write_text("const x = 2;")
            with self.assertRaises(ValueError):
                verify_manifest(root, SHA, RUN_ID, 1, REPO)
            (root/"assets/x.js").write_text("const x = 1;")
            (root/"unexpected.txt").write_text("extra")
            with self.assertRaises(ValueError):
                verify_manifest(root, SHA, RUN_ID, 1, REPO)
            (root/"unexpected.txt").unlink()
            (root/"assets/link").symlink_to(root/"index.html")
            with self.assertRaises(ValueError):
                verify_manifest(root, SHA, RUN_ID, 1, REPO)


if __name__ == "__main__":
    unittest.main()

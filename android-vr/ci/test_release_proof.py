import copy
import datetime as dt
import tempfile
import unittest
from pathlib import Path

from release_proof import (
    MANIFEST, RELEASE_STEPS, COURSE_STEPS, make_manifest, verify_manifest, valid_run,
    valid_job, valid_artifact, select_proof, course_status, main_green,
)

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

    def test_main_green_is_not_itself_full_artifact_proof(self):
        api = fake_api(runs=[run("main")], jobs=[job(steps=())])
        self.assertEqual(main_green(api, REPO, SHA, RUN_ID), RUN_ID)
        self.assertIsNone(select_proof(api, REPO, SHA))

    def test_course_latest_main_result(self):
        self.assertEqual(course_status(fake_api(jobs=[job("check", COURSE_STEPS)]), REPO, SHA), ("green", RUN_ID))
        self.assertEqual(course_status(fake_api(jobs=[job("check", ())]), REPO, SHA), ("red", None))
        self.assertEqual(course_status(fake_api(course=[run("main", 8) | {"status": "in_progress"}]), REPO, SHA), ("pending", None))
        self.assertEqual(course_status(fake_api(course=[run("main", 8) | {"conclusion": "failure"}, run("main", 8)]), REPO, SHA), ("red", None))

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

"""Small receipt-routing fixtures, not gameplay unit tests."""
import unittest
from family_proof import projects, project_omissions, report_test_count, course_only_paths


def report(project):
    tests = [{"projectName":project["name"],"status":"expected","expectedStatus":"passed",
              "annotations":[{"type":"order-uid","description":order["uid"]}],
              "results":[{"status":"passed"}]} for order in project["orders"]]
    return {"stats":{"expected":len(tests),"unexpected":0,"flaky":0,"skipped":0},
            "suites":[{"specs":[{"tests":tests}]}]}


class FamilyReceiptPolicy(unittest.TestCase):
    def test_fixture_contract_and_actual_report_order_uids(self):
        for name, project in projects().items():
            self.assertEqual(report_test_count(report(project), project), len(project["orders"]))
        project=next(iter(projects().values())); bad=report(project)
        bad["suites"][0]["specs"][0]["tests"][0]["annotations"][0]["description"]="order.999999"
        with self.assertRaises(ValueError):
            report_test_count(bad, project)

    def test_no_skipped_retried_or_wrong_project_proof(self):
        project=next(iter(projects().values()))
        for field, value in (("status","skipped"),("projectName","wrong")):
            bad=report(project); bad["suites"][0]["specs"][0]["tests"][0][field]=value
            with self.assertRaises(ValueError): report_test_count(bad, project)
        bad=report(project); bad["stats"]["flaky"]=1
        with self.assertRaises(ValueError): report_test_count(bad, project)

    def test_only_sibling_entrypoint_can_be_omitted(self):
        configured=projects()
        name=next(iter(configured))
        omitted=project_omissions(name, configured)
        self.assertTrue(omitted.issubset({"android-vr/qa/family/"+p["spec"] for n,p in configured.items() if n!=name}))
        self.assertFalse(any("support.mjs" in p or "projects.json" in p or "game/" in p for p in omitted))

    def test_course_only_draft_path_policy(self):
        course="курс по автоэлектрике/metadata/M01.json"
        self.assertTrue(course_only_paths([course,"action/src/course.ts","android-vr/42-course-compression-plan.md"]))
        self.assertFalse(course_only_paths(["android-vr/42-course-compression-plan.md"]))
        for shared in ("shared/course-registry.mjs","android-vr/game/src/App.tsx",
                       "android-vr/qa/smoke.spec.mjs",".github/workflows/contact-ci.yml",
                       "unknown/new-source.js"):
            self.assertFalse(course_only_paths([course,shared]))

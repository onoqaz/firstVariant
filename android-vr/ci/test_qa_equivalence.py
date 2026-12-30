"""Focused fail-closed release routing checks, not game unit tests."""
import copy
import unittest
from qa_equivalence import classify, report_count, validate_equivalence, QA

class QaEquivalenceRouting(unittest.TestCase):
    def setUp(self):
        self.spec=QA+"system/story.spec.mjs"
        self.family=QA+"family/wire.spec.mjs"
        self.runner=QA+"e2e.mjs"
        self.helper=QA+"family/support.mjs"
        self.old={p:["100644","blob","1"*40] for p in (self.spec,self.family,self.runner,self.helper,"android-vr/game/src/model.ts",".github/workflows/contact-ci.yml","shared/course-registry.mjs")}
        self.new=copy.deepcopy(self.old)
        self.new[self.spec][-1]="2"*40
        self.families={"wire":self.family}

    def classify(self):
        return validate_equivalence(classify(self.old,self.new,self.old,self.families))

    def test_regular_independent_spec_and_design_doc(self):
        self.new["android-vr/29-pipeline-optimization.md"]=["100644","blob","3"*40]
        self.new[self.family][-1]="4"*40
        proof=self.classify()
        self.assertEqual([p["name"] for p in proof["projects"]],["wire","story"])
        self.assertEqual(len(proof["protected_hash"]),64)

    def test_new_system_entrypoint(self):
        self.new[QA+"system/new-case.spec.mjs"]=["100644","blob","3"*40]
        self.assertEqual(len(self.classify()["projects"]),2)

    def test_protected_inputs_and_unknown_rejected(self):
        for path in (self.runner,self.helper,"android-vr/game/src/model.ts",".github/workflows/contact-ci.yml",
                     "shared/course-registry.mjs","курс по автоэлектрике/Module_01.md","android-vr/qa/system/helper.mjs",
                     "android-vr/qa/family/unregistered.spec.mjs","unknown.bin","action/src/App.tsx"):
            with self.subTest(path=path):
                original=copy.deepcopy(self.new)
                self.new[path]=["100644","blob","9"*40]
                with self.assertRaises(ValueError):
                    self.classify()
                self.new=original

    def test_delete_mode_and_anchor_mismatch_rejected(self):
        del self.new[self.family]
        with self.assertRaises(ValueError): self.classify()
        self.new[self.family]=["120000","blob","1"*40]
        with self.assertRaises(ValueError): self.classify()
        self.new=copy.deepcopy(self.old)
        self.old[self.runner][-1]="3"*40
        self.new[self.runner][-1]="3"*40
        self.new[self.spec][-1]="4"*40
        anchor=copy.deepcopy(self.old)
        anchor[self.runner][-1]="1"*40
        with self.assertRaises(ValueError):
            classify(self.old,self.new,anchor,self.families)

    def test_no_changed_entrypoint_rejected(self):
        self.new=copy.deepcopy(self.old)
        self.new["android-vr/29-pipeline-optimization.md"]=["100644","blob","3"*40]
        with self.assertRaises(ValueError): self.classify()

    def test_actual_report_only(self):
        result={"stats":{"expected":1,"unexpected":0,"flaky":0,"skipped":0},"errors":[],
                "suites":[{"specs":[{"tests":[{"projectName":"story","status":"expected","expectedStatus":"passed",
                    "results":[{"retry":0,"status":"passed"}]}]}]}]}
        self.assertEqual(report_count(result,"story"),1)
        for key in ("flaky","unexpected","skipped"):
            bad=copy.deepcopy(result)
            bad["stats"][key]=1
            with self.assertRaises(ValueError): report_count(bad,"story")
        with self.assertRaises(ValueError): report_count(result,"other")
        result["suites"][0]["specs"][0]["tests"][0]["results"][0]["retry"]=1
        with self.assertRaises(ValueError): report_count(result,"story")

if __name__=="__main__":
    unittest.main()

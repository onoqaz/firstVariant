"""Small security/routing controls for the hard browser budget, not game tests."""
import copy
import json
from pathlib import Path
import tempfile
import unittest
from budgeted_proof import configured_plan, validate_plan, validate_browser, validate_course, find_group, verify_matrix

class BudgetRouting(unittest.TestCase):
    def setUp(self):
        self.plan=configured_plan()
    def test_real_initial_budget_and_no_stronger_claim(self):
        self.assertLessEqual(self.plan["scenario_count"],30)
        self.assertEqual(self.plan["scenario_count"],len(self.plan["smoke"])+len(self.plan["course"]["scenarios"])+sum(g["weight"] for g in self.plan["families"]+self.plan["systems"]))
        self.assertTrue(self.plan["historical_full_only"])
        self.assertEqual(validate_plan(self.plan),self.plan)
        changed=copy.deepcopy(self.plan);changed["scenario_count"]+=1
        with self.assertRaises(ValueError): validate_plan(changed)
    def test_unknown_uid_and_over_cap_rejected(self):
        from budgeted_proof import ROOT,SYSTEMS
        from family_proof import projects
        old=json.loads((ROOT/"browser-budget.json").read_text())
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp)/"plan.json"
            bad=copy.deepcopy(old);bad["families"]["ground"]=["order.9999"]
            path.write_text(json.dumps(bad))
            with self.assertRaises(ValueError): configured_plan(path)
            bad=copy.deepcopy(old)
            bad["families"]={k:[row["uid"] for row in v["orders"]] for k,v in projects().items()}
            bad["systems"]=list(SYSTEMS)
            path.write_text(json.dumps(bad))
            with self.assertRaises(ValueError): configured_plan(path)
    def test_selected_family_alias_identity_and_no_skip(self):
        group={"name":"ground","orders":[{"uid":"order.0001","caseId":"L1-001"}],"weight":1}
        test={"projectName":"ground","status":"expected","expectedStatus":"passed","results":[{"status":"passed","retry":0}],
              "annotations":[{"type":"order-uid","description":"order.0001"}]}
        r={"suites":[{"title":"ground.spec.mjs","specs":[{"title":"L1-001: actual","tests":[test]}]}],"errors":[],
           "stats":{"expected":1,"unexpected":0,"flaky":0,"skipped":0}}
        self.assertEqual(validate_browser(r,group,"family",True),1)
        bad=copy.deepcopy(r);bad["suites"][0]["specs"][0]["title"]="L1-0012: wrong"
        with self.assertRaises(ValueError): validate_browser(bad,group,"family",False)
        bad=copy.deepcopy(r);bad["stats"]["skipped"]=1
        with self.assertRaises(ValueError): validate_browser(bad,group,"family",True)
    def test_empty_matrix_literal_placeholder_is_not_execution(self):
        plan={"families":[{"name":"ground"}],"systems":[]}
        actual={"name":"family-qa (ground)"}
        placeholder={"name":"system-qa (${{ matrix.item.name }})","status":"completed",
                     "conclusion":"skipped","steps":[],"runner_id":None,"runner_name":None}
        verify_matrix([actual,placeholder],plan)
        for change in ({"steps":[{"name":"Run selected normal system browser"}]},
                       {"runner_id":42},{"conclusion":"success"},{"name":"system-qa (save-ownership)"}):
            with self.assertRaises(ValueError): verify_matrix([actual,{**placeholder,**change}],plan)
        with self.assertRaises(ValueError): verify_matrix([actual,actual,placeholder],plan)
        with self.assertRaises(ValueError): verify_matrix([actual,placeholder],{"families":[{"name":"ground"}],"systems":[{"name":"save-ownership"}]})
    def test_story_six_weight_and_course_two(self):
        from budgeted_proof import SYSTEMS
        group={"name":"story","titles":SYSTEMS["story"][0],"weight":6}
        test={"projectName":"story","status":"expected","expectedStatus":"passed","results":[{"status":"passed","retry":0}],
              "annotations":[{"type":"normal-order-journeys","description":"6"}]}
        r={"suites":[{"title":"story.spec.mjs","specs":[{"title":group["titles"][0],"tests":[test]}]}],"errors":[],
           "stats":{"expected":1,"unexpected":0,"flaky":0,"skipped":0}}
        self.assertEqual(validate_browser(r,group,"system",True),6)
        test["annotations"]=[]
        with self.assertRaises(ValueError): validate_browser(r,group,"system",True)
        course={"passed":True,"errors":[],"scope":"m52","browserScenarios":["m52-list","m52-reader-model"],
                "marks":["Actual course reader precondition: generated IDs","Actual course list all four levels: actual","M52 actual click-activated self-contained WebGL course model"]}
        course_plan={"course":{"scope":"m52","scenarios":["m52-list","m52-reader-model"]}}
        self.assertEqual(validate_course(course,course_plan),2)
        with self.assertRaises(ValueError): validate_course(course,{"course":{"scope":"none","scenarios":[]}})
        course["marks"].append("unplanned browser journey")
        with self.assertRaises(ValueError): validate_course(course,course_plan)

if __name__=="__main__":
    unittest.main()

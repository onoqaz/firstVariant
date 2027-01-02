#!/usr/bin/env python3
"""Bound real browser scenarios; a budgeted receipt is never a complete/full proof."""
import argparse
import datetime as dt
import json
import os
from pathlib import Path
import re

from release_proof import (TRUSTED, canonical_hash, exact_receipt, file_hashes, gh_api,
                           valid_artifact, valid_job, validate_static, write_outputs)

ROOT=Path(__file__).resolve().parent
CAP=30
VISUAL_CONFIG=json.loads((ROOT.parent/'qa/system/visual-profile-fixtures.json').read_text())
VISUAL_FIXTURES=VISUAL_CONFIG['sets'][VISUAL_CONFIG['selected']]
if not VISUAL_FIXTURES or len(set(VISUAL_FIXTURES))!=len(VISUAL_FIXTURES) or not set(VISUAL_FIXTURES)<=set(VISUAL_CONFIG['sets']['graphics']):
    raise ValueError('invalid selected visual fixture set')
VISUAL_PRESETS=json.loads((ROOT.parent/'game/src/data/debugVisualPresets.json').read_text())
VISUAL_COUNT=len(VISUAL_FIXTURES)*len(VISUAL_PRESETS)
SMOKE=[
 "desktop: real normal campaign, proof/retest and reload",
 "real touch: PDA reference and specialist accessibility baseline",
]
SYSTEMS={
 "sandbox-mpi":(["VAZ-2111 MPI: one injector fails independently of paired commands and spark","VAZ-2111 MPI: ignition pair independent from healthy injector response","Skoda BFQ: intact dry injector but open individual command path"],3),
 "sandbox-ke":(["Mercedes W201 KE: cold start, hot pressure loss and independent repair","Mercedes W201 KE: pump relay output independent from TD"],2),
 "sandbox-compression":(["Whole vehicle compression: equal low pressures, individual measurement and physical correction"],1),
 "sandbox-journal":(["Whole vehicle journal: public attempts, visible readings, independent debug and normal order"],3),
 "sandbox-timing":(["Whole vehicle timing: spark present but late crank angle, physical distributor correction","Whole vehicle timing: missing spark is not a zero-degree reading","Whole vehicle timing: centrifugal advance missing at speed, idle angle alone is insufficient"],3),
 "sandbox-fuel":(["Whole vehicle fuel: healthy supply and empty float chamber, independent repair","Whole vehicle fuel: empty chamber from pump failure, needle remains independent","Whole vehicle fuel: normal chamber with restricted metering, independent mixture repair","Whole vehicle fuel: restricted inlet mesh starves chamber only at increased demand"],4),
 "sandbox-intake":(["Whole vehicle intake: independent air leak, actual trace and seal repair","Whole vehicle intake: healthy path does not indicate a leak","Whole vehicle intake: restricted air element limits raised charge without fuel starvation","Whole vehicle intake: exhaust restriction and clean intake, compare local pressure"],4),
 "sandbox-focused":(["Whole vehicle focused: genuine normal award and isolated mechanical diagnosis","Whole vehicle focused: separate spark, air, fuel and compression","Whole vehicle focused: second model and compound no-start","Whole vehicle focused: RP central injection independent repair","Whole vehicle focused: RP rpm path independent from spark"],7),
 "sandbox-drive":(["Whole vehicle: four no-start and two rough-running cases, physical repairs and persistence"],6),
 "sandbox-starting":(["Whole vehicle starting: engine ground voltage drop and actual contact replacement","Whole vehicle starting: positive cable remains an independent repair","Whole vehicle starting: command 50 open with intact main circuit","Whole vehicle starting: main solenoid contacts separate from command 50"],4),
 "pages-subpath":(["Built Pages project prefix: real JS/CSS/WebGL, normal order and reload, root paths refused"],1),
 "save-compat":(["Historical normal save: actual portable 25+3, v1 without optional UIDs, invalid alias rejected and reload"],1),
 "save-ownership":(["Secure normal writer ownership: actual reset/reimport cannot be undone by stale tab; lock release transfers ownership"],1),
 "save-recovery":(["Genuine four-order backup recovery: close/reopen, isolated corrupt primary, next normal order repairs both copies",
                  "Explicit lost-progress recovery: one-time real 400 XP, no archive fabrication, actual portable download and import"],2),
 "story":(["Normal career: six real orders, four systems, trusted final report, both endings and v1 reload"],6),
 "world":(["Arrival: actual bus map, continuous street/home route and first conversation at workshop",
           "actual local workbench assets load in mobile renderer"],2),
 "world-economy":(["Normal board and purchased lamp: first order, physical shop, persisted next relay and simultaneous tools"],2),
 "hints":(["Mentor: actual specialist lesson, physical progressive consultation and independent proof"],1),
 "bench-tools":(["Independent voltage and protection bench: actual signed probes, branch/pair clamp, isolation and verified F2","Five specialist laboratory credentials: actual scope/motor/smoke/scan and safe calibration with persistence"],8),
 "course-labs":(["CourseLabs: three schematic schools on narrow touch and keyboard"],3),
 "cafe":(["Cafe adapter: real conversation, wrong cable, functional recheck and one reward"],1),
 "career-tuning":(["Normal tuning career: physical desk, earned lab admission, two contracts and honest referral"],5),
 "inventory-template":(["Inventory template: real take and return for seven distinct tool contexts"],7),

 "career-purchase":(["Normal purchase career: physical sources and independent report at the buyer"],2),
 "career-compatibility":(["Normal donor career: physical specimen, desk fitment, wrong candidate and one reward"],2),
 "course-route":(["Course route: read-only first reading, required evidence and cross-module navigation"],1),
 "visual-profiles":(["Visual profiles: canonical cars at declared physical viewpoints"],VISUAL_COUNT),
}
MOBILE_CASES={
 "scope":"genuine scope checkpoint: touch connection and saved scope record after real import/reload",
 "wire":"genuine wire checkpoint: new touch cut/strip save, fresh-tab resume and real completion",
 "x2":"genuine X2 checkpoint: new touch crimp save, fresh-tab resume and real completion",
 "ntc":"genuine NTC checkpoint: two touch probes and reference 31 without altering diagnostic state",
 "m44":"genuine M44 checkpoint: real touch bank refusal and B1 PID record",
 "m43":"genuine M43 checkpoint: touch two scope cursors and record angle",
}
COOLING_CASES={
 "bfq":"Whole vehicle cooling: BFQ mapped thermostat command without current, connector repair",
 "vaz2111":"Whole vehicle cooling: VAZ-2111 ECU command does not prove relay power output",
 "w201":"Whole vehicle cooling: W201 energized clutch does not prove fan drive",
 "rp":"Whole vehicle cooling: RP radiator-side thermoswitch and electric fan",
 "thermostat":"Whole vehicle cooling: overheating, thermal observations and thermostat replacement",
 "healthy":"Whole vehicle cooling: healthy circulation remains independent of rough running",
 "radiator":"Whole vehicle cooling: restricted radiator, independent flow and functional replacement",
}
CHARGING_CASES={
 "bfq-df":"Skoda BFQ charging: healthy output, missing DF load feedback and connector repair",
 "vaz2111":"VAZ-2111 charging: healthy DC does not rule out rectifier ripple",
 "w201":"Whole vehicle charging: W201 generator and battery branch currents differ",
 "rp":"Whole vehicle charging: RP integrated regulator and independent load",
 "regulator":"Whole vehicle charging: manual loaded voltage and external regulator replacement",
 "healthy":"Whole vehicle charging: normal charging independent of rough running",
 "rectifier":"Whole vehicle charging: manual AC ripple and independent rectifier replacement",
}
LIGHTING_CASES={
 "vaz2111":"VAZ-2111 lighting: K5 command but no contacts, low beams retained",
 "w201-high":"Mercedes W201 lighting: four independent H4 fuses and high beam indication",
 "rp-fuse":"Passat RP lighting: independent low beam fuse and functional restoration",
 "ground":"Whole vehicle lighting: local ground, two independent branches and physical restoration",
 "weak-source":"Whole vehicle lighting: weak common source affects both branches",
 "fuse":"Whole vehicle lighting: independent fuse, manual probes and replacement",
 "supply":"Whole vehicle lighting: positive connector voltage drop and compatible terminal replacement",
 "harness":"Whole vehicle lighting: isolated harness trace, section probes and physical splice",
 "harness-resistance":"Whole vehicle lighting: continuous tone, resistive harness and wrong section recovery",
 "shared-switch":"Whole vehicle lighting: common direct switch, isolated specimen and two lamp restoration",
 "shared-switch-resistance":"Whole vehicle lighting: resistive common switch, shared load and isolated resistance",
}
OIL_CASES={
 "vaz2111":"VAZ-2111 oil: pressure present, stuck NC switch and warning lamp",
 "w201-b5":"Mercedes W201 oil: independent pressure and B5 gauge sender",
 "rp":"Passat RP oil: independent pressure and two switch thresholds",
 "external":"Whole vehicle oil: level, external trace, top-up and functional repair",
 "healthy":"Whole vehicle oil: healthy system stays independent of rough running",
 "internal":"Whole vehicle oil: internal loss with normal compression and physical seal repair",
}
IGNITION_CASES={"feed":"Whole vehicle ignition: upstream feed open with intact coil","coil":"Whole vehicle ignition: coil winding fault despite supply present","breaker":"Whole vehicle ignition: failed breaker has no continuity with contacts closed"}
STARTING_CASES={"ground":"Whole vehicle starting: engine ground voltage drop and actual contact replacement","supply":"Whole vehicle starting: positive cable remains an independent repair","command":"Whole vehicle starting: command 50 open with intact main circuit","solenoid":"Whole vehicle starting: main solenoid contacts separate from command 50"}
PANEL_CASES={"buyer":"Lazy panel recovery: actual E interaction, unavailable chunk, preserved career and reopening","sandbox":"Lazy sandbox recovery: cold chunk, actual E, preserved progress and real repair"}
PARTIAL_CASE_WEIGHT={"panel-resilience":2}
PARTIAL_SYSTEMS={"sandbox-oil":OIL_CASES,"panel-resilience":PANEL_CASES,"sandbox-ignition":IGNITION_CASES,"sandbox-starting":STARTING_CASES,"mobile-restore":MOBILE_CASES,"sandbox-cooling":COOLING_CASES,"sandbox-charging":CHARGING_CASES,"sandbox-lighting":LIGHTING_CASES}
for name,cases in PARTIAL_SYSTEMS.items():
    SYSTEMS[name]=(list(cases.values()),len(cases)*PARTIAL_CASE_WEIGHT.get(name,1))
COURSE={"none":[],"m52":["m52-list","m52-reader-model"],"backref":["m33-backref-m05"]}
COURSE_MARKS=("Actual course list all four levels:", "M52 actual click-activated self-contained WebGL course model")
STRUCTURAL_MARK="Actual course reader precondition:"
BACKREF_MARK="C02 M33 actual chapter back-reference to M05, normal unlocked-reader navigation; no progress bypass"

def configured_plan(path=ROOT/"browser-budget.json"):
    from family_proof import projects
    cfg=projects()
    raw=json.loads(path.read_text(encoding="utf-8"))
    if (not isinstance(raw,dict) or set(raw)!={"schema","profile","families","systems","smoke","course"}
            or raw["schema"]!=1 or not isinstance(raw["profile"],str) or not raw["profile"]
            or raw["smoke"] is not True or raw["course"] not in COURSE):
        raise ValueError("invalid browser budget definition")
    families=[]
    selected=set()
    if not isinstance(raw["families"],dict):
        raise ValueError("missing explicit selected families")
    for name,uids in sorted(raw["families"].items()):
        if name not in cfg or not isinstance(uids,list) or not uids or len(set(uids))!=len(uids):
            raise ValueError("unknown/duplicate selected family")
        orders={row["uid"]:row for row in cfg[name]["orders"]}
        if not set(uids)<=orders.keys() or selected.intersection(uids):
            raise ValueError("unknown/duplicate scenario UID")
        selected.update(uids)
        cases=[orders[uid] for uid in uids]
        # Full Playwright title includes suite names. Exact token boundary
        # distinguishes A/B and a stable case alias from any substring.
        grep=r"(?:^|\s)(?:"+"|".join(re.escape(row["caseId"]) for row in cases)+r")(?=[:\s]|$)"
        # W83 replays L1-002 and W85 replays L1-018A after an actual wrong repair.
        retry_episodes=sum(1 for row in cases if (name,row["uid"]) in {("wire","order.0002"),("relay","order.0009"),("light","order.0003"),("ground","order.0001"),("ignition","order.0026"),("ignition","order.0028"),("ignition","order.0030"),("injector","order.0032"),("relayupgrade","order.0033"),("ignitionupgrade","order.0034"),("generatorupgrade","order.0035"),("starter","order.0007"),("starter","order.0006"),("starter","order.0005"),("charge","order.0016"),("charge","order.0017"),("body","order.0018"),("body","order.0019"),("ntc","order.0022"),("ntc","order.0023"),("sensor","order.0020"),("sensor","order.0021"),("sleep","order.0014"),("sleep","order.0015"),("mixture","order.0010"),("mixture","order.0011"),("signal","order.0012"),("signal","order.0013"),("timing","order.0024"),("timing","order.0025")})
        families.append({"name":name,"orders":cases,"grep":grep,"weight":len(cases)+retry_episodes})
    raw_systems=raw["systems"]
    if isinstance(raw_systems,list):
        if len(set(raw_systems))!=len(raw_systems):
            raise ValueError("duplicate system selection")
        raw_systems={name:["all"] for name in raw_systems}
    if not isinstance(raw_systems,dict) or not set(raw_systems)<=SYSTEMS.keys():
        raise ValueError("unknown selected system")
    systems=[]
    for name,keys in sorted(raw_systems.items()):
        if not isinstance(keys,list) or not keys or len(set(keys))!=len(keys):
            raise ValueError("unknown/duplicate system case selection")
        if keys==["all"]:
            titles,weight=SYSTEMS[name]
        elif name in PARTIAL_SYSTEMS and set(keys)<=PARTIAL_SYSTEMS[name].keys():
            titles=[PARTIAL_SYSTEMS[name][key] for key in keys];weight=len(titles)*PARTIAL_CASE_WEIGHT.get(name,1)
        else:
            raise ValueError("unclassified partial system cases")
        grep=r"(?:^|\s)(?:"+"|".join(re.escape(title) for title in titles)+r")$"
        systems.append({"name":name,"titles":titles,"weight":weight,"grep":grep})
    course=COURSE[raw["course"]]
    weight=len(SMOKE)+len(course)+sum(x["weight"] for x in families+systems)
    if weight>CAP:
        raise ValueError("actual planned browser journeys exceed hard cap")
    return {"schema":1,"profile":raw["profile"],"families":families,"systems":systems,
            "smoke":SMOKE,"course":{"scope":raw["course"],"scenarios":course},
            "scenario_count":weight,"playwright_test_count":len(SMOKE)+sum(len(x["orders"]) for x in families)+sum(len(x["titles"]) for x in systems),
            "historical_full_only":True}

def validate_plan(plan):
    if plan!=configured_plan() or not isinstance(plan.get("scenario_count"),int) or not 0<plan["scenario_count"]<=CAP:
        raise ValueError("budget differs from exact reviewed checkout or exceeds cap")
    return plan

def find_group(plan,kind,name):
    if kind=="smoke" and name=="smoke":
        return {"name":"smoke","titles":plan["smoke"],"weight":len(plan["smoke"])}
    groups=plan["families"] if kind=="family" else plan["systems"] if kind=="system" else []
    found=[x for x in groups if x["name"]==name]
    if len(found)!=1:
        raise ValueError("unknown selected project")
    return found[0]

def tests(report):
    result=[]
    def visit(suite,prefix):
        titles=prefix+[suite.get("title","")]
        for spec in suite.get("specs",[]):
            for test in spec.get("tests",[]):
                result.append((" ".join(titles+[spec["title"]]),spec["title"],test))
        for child in suite.get("suites",[]):
            visit(child,titles)
    for suite in report.get("suites",[]):
        visit(suite,[])
    return result

def validate_browser(report, group, kind, actual):
    rows=tests(report)
    wanted=group.get("orders")
    count=len(wanted) if kind=="family" else len(group["titles"])
    if len(rows)!=count or count<=0 or report.get("errors") not in (None,[]):
        raise ValueError("selected test list/result count mismatch")
    if kind=="family":
        # One alias per selected case, no substring or unexpected test.
        seen=[]
        for full_title,title,test in rows:
            aliases=[x for x in wanted if re.search(r"(?:^|\s)"+re.escape(x["caseId"])+r"(?=[:\s]|$)",full_title)]
            if len(aliases)!=1 or test.get("projectName")!=group["name"]:
                raise ValueError("wrong family test identity")
            seen.append(aliases[0]["uid"])
            if actual and [a.get("description") for a in test.get("annotations",[]) if a.get("type")=="order-uid"]!=[aliases[0]["uid"]]:
                raise ValueError("actual scenario UID mismatch")
        if sorted(seen)!=sorted(x["uid"] for x in wanted):
            raise ValueError("missing/duplicate actual family UID")
    else:
        if sorted(title for _,title,_ in rows)!=sorted(group["titles"]):
            raise ValueError("unexpected selected test title")
        if kind=="system" and any(test.get("projectName")!=group["name"] for _,_,test in rows):
            raise ValueError("wrong system project")
    if actual:
        stats=report.get("stats") or {}
        if stats.get("expected")!=count or any(stats.get(k)!=0 for k in ("unexpected","flaky","skipped")) or report.get("errors")!=[]:
            raise ValueError("incomplete or non-green actual browser result")
        for _,_,test in rows:
            runs=test.get("results") or []
            if (test.get("expectedStatus")!="passed" or test.get("status")!="expected" or len(runs)!=1
                    or runs[0].get("status")!="passed" or runs[0].get("retry")!=0):
                raise ValueError("actual browser test did not pass first attempt")
        if group["name"]=="visual-profiles":
            annotations=[(a.get("type"),a.get("description")) for _,_,t in rows for a in t.get("annotations",[]) if a.get("type") in ("visual-profile-views","visual-profile-fixtures")]
            if sorted(annotations)!=[("visual-profile-fixtures",str(len(VISUAL_FIXTURES))),("visual-profile-views",str(VISUAL_COUNT))]:
                raise ValueError("declared fixture episodes and actual rendered captures not recorded")
        if group["name"]=="story":
            annotation=[a.get("description") for _,_,t in rows for a in t.get("annotations",[]) if a.get("type")=="normal-order-journeys"]
            if annotation!=["6"]:
                raise ValueError("six actual normal order archive evidence missing")
    return group["weight"]

def validate_course(report,plan):
    scope=plan["course"]["scope"]
    if scope not in ("m52","backref"):
        raise ValueError("no selected course browser")
    marks=report.get("marks")
    prefixes=COURSE_MARKS if scope=="m52" else (BACKREF_MARK,)
    if (report.get("passed") is not True or report.get("errors")!=[]
            or report.get("scope")!=scope
            or report.get("browserScenarios")!=plan["course"]["scenarios"]
            or not isinstance(marks,list) or len(marks)!=1+len(prefixes)
            or not all(isinstance(mark,str) for mark in marks)
            or not marks[0].startswith(STRUCTURAL_MARK)
            or not all(marks[i+1].startswith(prefix) for i,prefix in enumerate(prefixes))
            or (scope=="backref" and marks[1]!=BACKREF_MARK)):
        raise ValueError("course browser scope/result mismatch")
    return len(plan["course"]["scenarios"])

def verify_matrix(jobs, plan):
    expected_matrix={"family-qa ("+g["name"]+")" for g in plan["families"]}|{"system-qa ("+g["name"]+")" for g in plan["systems"]}
    # GitHub emits a literal unexpanded job when a matrix is not selected.
    # It is not a browser scenario only if the relevant set is empty and
    # the placeholder never received a runner or executable step.
    skipped_placeholders={"family-qa (${{ matrix.item.name }})":not plan["families"],
                          "system-qa (${{ matrix.item.name }})":not plan["systems"]}
    actual_matrix=[]
    for job in jobs:
        name=job.get("name","")
        if not name.startswith(("family-qa (","system-qa (")):
            continue
        if (skipped_placeholders.get(name) and job.get("status")=="completed"
                and job.get("conclusion")=="skipped" and job.get("steps")==[]
                and job.get("runner_id") is None and job.get("runner_name") is None):
            continue
        actual_matrix.append(name)
    if (len(actual_matrix)!=len(expected_matrix) or set(actual_matrix)!=expected_matrix
            or any(step.get("name")=="Typecheck and browser tests in Docker" and step.get("conclusion")=="success" for j in jobs for step in j.get("steps",[]))):
        raise ValueError("unplanned browser matrix or archived full execution")


def verify_current(api,repo,receipt,allow_current=False):
    from family_proof import _family_run
    from qa_equivalence import system_archive
    from campaign_fixture_source import PROBE_PROJECTS
    plan=validate_plan(receipt["budget"])
    rid,attempt,sha=receipt["run_id"],receipt["run_attempt"],receipt["sha"]
    run,repo_id,jobs=_family_run(api,repo,rid,attempt,sha,allow_current)
    artifacts=api(f"/actions/runs/{rid}/artifacts?per_page=100")
    if artifacts.get("total_count",0)>100:
        raise ValueError("too many artifacts for complete budget gate")
    artifacts=artifacts["artifacts"]
    verify_matrix(jobs,plan)
    seen=set()
    def result(name,jobname,steps,upload):
        expected="contact-budget-"+name
        actual=[j for j in jobs if valid_job(j,run,jobname,(*steps,upload))]
        matches=[a for a in artifacts if a.get("name")==expected]
        if name in seen or len(actual)!=1 or len(matches)!=1 or not valid_artifact(
                matches[0],run,repo_id,actual[0],dt.datetime.now(dt.timezone.utc),expected,upload):
            raise ValueError("missing exact actual budget artifact: "+name)
        seen.add(name)
        return system_archive(repo,matches[0])
    smoke=result("smoke","docker-qa",("Verify selected normal browser test list","Run budgeted normal browser"),"Upload budgeted normal result")
    total=validate_browser(smoke,find_group(plan,"smoke","smoke"),"smoke",True)
    if plan["course"]["scenarios"]:
        course=result("course","docker-qa",("Actual budgeted course browser",),"Upload budgeted course result")
        total+=validate_course(course,plan)
    elif any(step.get("name")=="Actual budgeted course browser" and step.get("conclusion")=="success" for j in jobs for step in j.get("steps",[])):
        raise ValueError("unselected course browser was executed")
    for group in plan["families"]:
        name=group["name"]
        report=result("family-"+name,"family-qa ("+name+")",("Verify selected independent family list","Run selected independent family browser"),"Upload budgeted family result")
        total+=validate_browser(report,group,"family",True)
    for group in plan["systems"]:
        name=group["name"]
        steps=("Verify selected normal system list","Run selected normal system browser")
        if name in PROBE_PROJECTS:
            steps+=("Stage verified historical campaign source",)
        report=result("system-"+name,"system-qa ("+name+")",steps,"Upload budgeted system result")
        total+=validate_browser(report,group,"system",True)
    if total!=plan["scenario_count"] or total>CAP:
        raise ValueError("actual browser budget count does not match selected plan")
    # Reject unexpected extra browser result artifacts, not just absent selected ones.
    if {a["name"] for a in artifacts if a.get("name","").startswith("contact-budget-")}!={"contact-budget-"+n for n in seen}:
        raise ValueError("unplanned actual budget output")
    story_weight=sum(g["weight"] for g in plan["systems"] if g["name"]=="story")
    print(f"Budget verified: {total}/{CAP} actual scenario journeys; {plan['playwright_test_count']} Playwright cases, {len(plan['course']['scenarios'])} course journeys; story={story_weight}. Not full/all25.")

def main():
    p=argparse.ArgumentParser()
    p.add_argument("command",choices=("plan","write","list","result","gate"))
    p.add_argument("--kind",choices=("family","system","smoke"))
    p.add_argument("--name")
    p.add_argument("--report",type=Path)
    p.add_argument("--out",type=Path)
    p.add_argument("--directory",type=Path)
    args=p.parse_args()
    plan=configured_plan()
    if args.command=="plan":
        from family_proof import plan as prior_plan
        from campaign_fixture_source import PROBE_PROJECTS
        repo,sha,rid,event,branch=(os.environ[k] for k in ("GITHUB_REPOSITORY","GITHUB_SHA","GITHUB_RUN_ID","GITHUB_EVENT_NAME","GITHUB_REF_NAME"))
        if branch in TRUSTED and event in ("push","workflow_dispatch"):
            names,profile=prior_plan(repo,sha,int(rid),event,branch)
        else:
            names,profile=["explicit-budget"],"draft"
        # Only exact prior proof (or explicit course-only draft) may skip
        # the planned matrix. All new trusted candidates get this cap.
        write_outputs(run="true" if names else "false",profile=profile,
            families=json.dumps([{"name":g["name"],"grep":g["grep"]} for g in plan["families"]],separators=(",",":")),
            systems=json.dumps([{"name":g["name"],"grep":g["grep"]} for g in plan["systems"]],separators=(",",":")),
            historical=json.dumps([g["name"] for g in plan["systems"] if g["name"] in PROBE_PROJECTS],separators=(",",":")))
    elif args.command=="write":
        args.out.write_text(json.dumps(plan,sort_keys=True,indent=2)+"\n")
        print(f"Explicit budget: {plan['scenario_count']}/{CAP} actual planned journeys, {plan['playwright_test_count']} Playwright cases; not a complete campaign.")
    elif args.command in ("list","result"):
        group=find_group(plan,args.kind,args.name)
        validate_browser(json.loads(args.report.read_text()),group,args.kind,args.command=="result")
        print(f"Verified {args.command} {args.kind}/{args.name}, budget weight {group['weight']}")
    else:
        from release_proof import MANIFEST
        repo,sha,rid,attempt=(os.environ[k] for k in ("GITHUB_REPOSITORY","GITHUB_SHA","GITHUB_RUN_ID","GITHUB_RUN_ATTEMPT"))
        files=file_hashes(args.directory);validate_static(args.directory,files)
        receipt=json.loads((args.directory/MANIFEST).read_text())
        if exact_receipt(receipt,sha,int(rid),int(attempt),repo,files)!="budgeted":
            raise ValueError("wrong current budget release manifest")
        verify_current(gh_api(repo),repo,receipt,allow_current=True)

if __name__=="__main__":
    main()

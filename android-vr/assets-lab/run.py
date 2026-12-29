"""No network, no external secrets. A failed engine never suppresses the other."""
import hashlib,json,pathlib,platform,statistics,subprocess,time,sys,os
from validate_glb import validate
root=pathlib.Path("/lab"); out=pathlib.Path("/out")
manifest=json.loads((root/"manifest.json").read_text()); tools=json.loads((root/"tools.json").read_text())
status=json.loads(pathlib.Path("/opt/asset-tools/status.json").read_text())
out.mkdir(exist_ok=True)
def cmd(args,log):
    start=time.perf_counter_ns()
    try:
        result=subprocess.run([str(x) for x in args],capture_output=True,text=True,errors="replace",timeout=25,cwd="/tmp")
        raw=result.stdout+"\n"+result.stderr
        log.write_text(raw)
        elapsed=(time.perf_counter_ns()-start)/1e6
        if result.returncode: raise RuntimeError(f"exit {result.returncode}: {raw[-1500:]}")
        return elapsed,raw
    except subprocess.TimeoutExpired as exc:
        log.write_text(str(exc));raise RuntimeError("25-second operation timeout") from exc

def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()

report={"platform":platform.platform(),"cpu":next((l.strip() for l in pathlib.Path("/proc/cpuinfo").read_text().splitlines() if l.startswith("model name")),"unknown"),"tools":status,"cases":[]}
for name,spec in tools.items():
    directory=out/name; directory.mkdir(exist_ok=True)
    if not status[name]["available"]:continue
    binary=pathlib.Path("/opt/asset-tools")/name
    try:
        startup=[cmd([binary,"version"],directory/f"startup-{i}.txt")[0] for i in range(5)]
        status[name]["startupMedianMs"]=statistics.median(startup)
        actual=(directory/"startup-0.txt").read_text().strip()
        if spec["version"] not in actual:raise ValueError("unexpected version "+actual[:200])
        status[name]["actualVersion"]=actual
    except Exception as exc:
        status[name].update(available=False,reason=str(exc));continue
    for asset in manifest["assets"]:
        d=directory/asset["uid"];d.mkdir(exist_ok=True)
        model=root/"models"/asset["file"]; glb=d/"model.glb"
        item={"tool":name,"uid":asset["uid"],"sourceSHA256":digest(model),"success":False}
        report["cases"].append(item)
        try:
            samples=[]; hashes=[]
            for i in range(5):
                p=d/f"repeat-{i}.glb"
                ms,raw=cmd([binary,"eval","--scene","--json","--out",p,model],d/f"geometry-{i}.log")
                hashes.append(digest(p));samples.append(ms)
                if i==0:p.rename(glb)
                else:p.unlink()
            item.update(buildMedianMs=statistics.median(samples),buildSamplesMs=samples,sha256=hashes[0],byteDeterministic=len(set(hashes))==1,repeatSHA256=hashes)
            item.update(validate(glb,asset))
            item["success"]=True
            # Separate native fast preview; not equivalent image algorithms/cameras.
            try:
                preview=d/"preview.png"
                args=[binary,"render","--scene","--out",preview,model]
                extra=["--view","iso","--size","512"] if name=="sculta" else ["--fast","--size","512x512"]
                args=[binary,"render","--scene",*extra,"--out",preview,model]
                ms,_=cmd(args,d/"preview.log")
                b=preview.read_bytes()
                if not b.startswith(b"\x89PNG\r\n\x1a\n"):raise ValueError("not a PNG")
                item.update(previewMs=ms,previewBytes=len(b),previewSHA256=digest(preview))
            except Exception as ex:item["previewError"]=str(ex)
        except Exception as exc:item["error"]=str(exc)
        (d/"asset.json").write_text(json.dumps({"asset":asset,"tool":name,"release":spec,"evidence":item},indent=2))
report["accepted"]=sum(bool(x["success"]) for x in report["cases"])
(out/"report.json").write_text(json.dumps(report,indent=2))
lines=["# Сравнительный прогон ассетов", "",report["platform"],report["cpu"],"", "5 отдельных процессов; медиана запуска и полного eval+GLB (не чистое моделирование). PNG — разные нативные fast preview, не равнозначное качество. Размеры проверены независимо по трансформированным вершинам GLB, ось Y вверх. Строгий режим обоих CLI, исходные observation logs в артефакте.","", "| Инструмент | Ассет | eval+GLB, мс | PNG, мс | Байт | Треуг. | Δ мм | Байты повторяемы | Результат |","|---|---|---:|---:|---:|---:|---:|---|---|"]
for r in report["cases"]:
    def n(k):return str(round(r[k],3)) if k in r else "—"
    error=r.get("error",r.get("previewError","OK")).replace("|","/").replace("\n"," ")[:200]
    lines.append(f"|{r['tool']}|{r['uid']}|{n('buildMedianMs')}|{n('previewMs')}|{n('bytes')}|{n('triangles')}|{n('maxDimensionErrorMm')}|{r.get('byteDeterministic','—')}|{error}|")
for name,s in status.items():
    lines.append(f"\n- {name}: {s.get('actualVersion',s.get('reason',''))}; start median {s.get('startupMedianMs','—')} ms.")
lines+=["","Итог: "+str(report["accepted"])+"/6 GLB прошли проверку. Автоматическая оценка не заменяет визуальную проверку формы и материалов."]
(out/"report.md").write_text("\n".join(lines)+"\n")
print("\n".join(lines))
sys.exit(0 if report["accepted"]==6 and all("previewMs" in x for x in report["cases"]) else 1)

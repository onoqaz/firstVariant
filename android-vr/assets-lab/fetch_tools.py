"""Download exact tagged releases at image build time. Never execute installers."""
import hashlib, io, json, pathlib, tarfile, urllib.request
base = pathlib.Path("/lab")
target = pathlib.Path("/opt/asset-tools")
target.mkdir(parents=True, exist_ok=True)
status = {}
for name, spec in json.loads((base/"tools.json").read_text()).items():
    try:
        with urllib.request.urlopen(spec["url"], timeout=45) as resp:
            data = resp.read(25_000_001)
        if len(data)>25_000_000 or hashlib.sha256(data).hexdigest()!=spec["sha256"]:
            raise ValueError("release digest mismatch or size cap")
        if spec["archive"]:
            with tarfile.open(fileobj=io.BytesIO(data), mode="r:gz") as tar:
                candidates = [m for m in tar.getmembers() if m.isfile() and pathlib.PurePosixPath(m.name).name==name]
                if len(candidates)!=1 or candidates[0].size>25_000_000:
                    raise ValueError("expected exactly one regular binary archive member")
                data = tar.extractfile(candidates[0]).read()
        if not data.startswith(b"\x7fELF"):
            raise ValueError("not an ELF executable")
        (target/name).write_bytes(data)
        (target/name).chmod(0o555)
        status[name]={"available":True,"binaryBytes":len(data),"binarySHA256":hashlib.sha256(data).hexdigest()}
    except Exception as exc:
        status[name]={"available":False,"reason":str(exc)}
(target/"status.json").write_text(json.dumps(status,indent=2))
print(json.dumps(status,indent=2))

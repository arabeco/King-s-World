from pathlib import Path
import zipfile,json,hashlib
root=Path(__file__).resolve().parents[1]
artifact=root/".android-qa/KingsWorld-1.1.17-code35.aab"
staging=max((root/".android-qa").glob("imperio-*"),key=lambda p:p.stat().st_mtime)/"android/app/src/main/assets"
report=root/"reports/kw-reinado-35"
report.mkdir(parents=True,exist_ok=True)
with zipfile.ZipFile(artifact) as bundle:
    names=bundle.namelist()
    assert len(names)==len(set(names))
    config=json.loads(bundle.read("base/assets/capacitor.config.json"))
    assert config["appId"]=="com.kingsworld.app"
    assert "url" not in config.get("server",{})
    plugins=json.loads(bundle.read("base/assets/capacitor.plugins.json"))
    assert any("AppPlugin" in str(p) for p in plugins)
    assert any("SocialLogin" in str(p) for p in plugins)
    catalog=json.loads((root/"public/images/pessoas/catalogo.json").read_text("utf8"))
    for person in catalog:
        path="images/pessoas/"+person["id"]+".webp"
        assert bundle.read("base/assets/public/"+path)==(root/"public"/path).read_bytes(),path
    count=0
    for path in (staging/"public").rglob("*"):
        if path.is_file():
            relative=path.relative_to(staging).as_posix()
            assert bundle.read("base/assets/"+relative)==path.read_bytes(),relative
            count+=1
    for name in names:
        if name.startswith("base/assets/public/") and not name.endswith("/"):
            target=report/"aab35web"/name.removeprefix("base/assets/public/")
            target.parent.mkdir(parents=True,exist_ok=True)
            target.write_bytes(bundle.read(name))
digest=hashlib.sha256(artifact.read_bytes()).hexdigest().upper()
data=dict(artifact=str(artifact),size=artifact.stat().st_size,sha256=digest,files=count,portraits=len(catalog),config=config)
(report/"aab35-assets.json").write_text(json.dumps(data,indent=2),"utf8")
print(json.dumps(data,indent=2))

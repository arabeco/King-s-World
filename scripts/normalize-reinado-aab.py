"""Preserve signed entry bytes while placing the JAR manifest before stream readers."""
from pathlib import Path
import sys,zipfile,copy,tempfile,os,hashlib
artifact=Path(sys.argv[1]).resolve()
manifest="META-INF/MANIFEST.MF"
with zipfile.ZipFile(artifact) as source:
    entries=source.infolist()
    assert len(entries)==len({item.filename for item in entries})
    assert manifest in source.namelist()
    expected={item.filename:hashlib.sha256(source.read(item)).digest() for item in entries}
    ordered=sorted(entries,key=lambda item:(0 if item.filename==manifest else 1 if item.filename.startswith("META-INF/") else 2,item.filename))
    handle,path=tempfile.mkstemp(suffix=".aab",dir=artifact.parent)
    os.close(handle)
    target=Path(path)
    try:
        with zipfile.ZipFile(target,"w",compression=zipfile.ZIP_DEFLATED,compresslevel=9,allowZip64=True) as out:
            for entry in ordered:
                info=copy.copy(entry)
                info.create_system=0
                info.external_attr=0x10 if info.is_dir() else 0x20
                info.extra=b""
                out.writestr(info,source.read(entry))
        with zipfile.ZipFile(target) as check:
            assert check.namelist()[0]==manifest
            assert len(check.namelist())==len(expected)
            for name,digest in expected.items():
                assert hashlib.sha256(check.read(name)).digest()==digest,name
    except BaseException:
        target.unlink(missing_ok=True)
        raise
os.replace(target,artifact)
print("PASS normalized archive order and metadata; all",len(expected),"entry contents unchanged")

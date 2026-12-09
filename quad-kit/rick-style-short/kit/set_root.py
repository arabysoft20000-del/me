"""Run once from your project folder if the kit is not at /opt/cartoon-kit (Linux/CI default):  python set_root.py
Points the kit's scripts at this folder. Re-points both the Redrawn Linux root (/opt/cartoon-kit) and Mr Quad's
original Windows root (C:\\cartoon-kit), so it works on the adapted and the original files.
CI does not need it: the workflow symlinks /opt/cartoon-kit -> this folder."""
import pathlib
here = pathlib.Path(__file__).resolve().parent
n = 0
for p in here.rglob("*.py"):
    if p == pathlib.Path(__file__).resolve(): continue
    s = p.read_bytes().decode("utf8")
    t = s.replace("C:\\" + "cartoon-kit", str(here)).replace("C:/" + "cartoon-kit", here.as_posix())
    t = t.replace("/opt/" + "cartoon-kit", here.as_posix())
    if t != s: p.write_bytes(t.encode("utf8")); n += 1
print("pointed", n, "files at", here)

"""This episode's 3D world. REPLACE the placeholder props with the thing the story is about.
blender -b -P scene.py -- <workdir> <scale%> <frames: 0,30 or a-b> [--redo]
See episodes/pekerjaan_paling_ngeri_di_jalan_tol/v17/scene.py for a full example (truck, crash, cut-away)."""
import math, sys
from pathlib import Path
D = Path(__file__).resolve().parent; sys.path[:0] = [str(D), str(D.parents[2] / "tools/studio_v17")]
import shots as S, world as W
from world import box, cyl, mat
from stage import Stage
A = sys.argv[sys.argv.index("--") + 1:]; st = Stage(A[0], A[1], S.W, S.H, clear=5.5)
path = mat("path", (.46, .38, .28), .95, ink=0, var=.25, scale=.8); W.mesh("path", [(-3, -40, .02), (3, -40, .02), (3, 60, .02), (-3, 60, .02)], [(0, 1, 2, 3)], path, uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
wood = mat("wood", (.42, .22, .09), .7, var=.25); steel = mat("steel", (.55, .57, .6), .35, .3); red = mat("red", (.70, .06, .03), .4)      # PLACEHOLDER prop: a work table
box("top", (1.7, .8, .09), (.1, 1.1, .86), wood, .02)
for x in (-.62, .82):
    for y in (.8, 1.4): box("leg", (.09, .09, .84), (x, y, .42), wood, .01)
box("tool", (.5, .32, .26), (-.3, 1.1, 1.04), red, .03); cyl("can", .12, .3, (.45, 1.1, 1.06), steel)


def frame(f):
    p, t, fov, roll = S.camera(f); T = S.tod(f); st.camera(p, t, fov, roll); st.light(T)
    st.actor(f, "hero", (-.45, 0, .02), p, T=T); st.actor(f, "boss", (.95, .3, .02), p, T=T)
st.run(A[2], frame)

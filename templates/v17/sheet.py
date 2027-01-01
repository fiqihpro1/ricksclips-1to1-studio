"""sheet.py <out.png> <workdir>... : contact sheet of the frames last asked for"""
import cv2, json, os, sys, numpy as np
L = [p for d in sys.argv[2:] for p in (f"{d}/png/{int(f):05d}.png" for f in json.load(open(d + "/meta.json"))["sprites"]) if os.path.exists(p)]
if not L: sys.exit("sheet.py: none of these frames has been drawn yet")
I = [i for i in (cv2.imread(p) for p in L[::(len(L) + 39) // 40]) if i is not None]       # 40 pictures at most; skip a damaged file
if not I: sys.exit("sheet.py: the frames could not be read")
h, w = I[0].shape[:2]; k = 360 / min(w, h); I = [cv2.resize(i, (int(w * k), int(h * k)), interpolation=cv2.INTER_AREA) for i in I]; c = min(5 if h > w else 3, len(I)); I += [I[0] * 0] * (-len(I) % c); cv2.imwrite(sys.argv[1], np.vstack([np.hstack(I[i:i + c]) for i in range(0, len(I), c)]))

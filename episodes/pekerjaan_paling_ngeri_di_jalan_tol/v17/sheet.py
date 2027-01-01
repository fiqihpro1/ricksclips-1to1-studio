"""sheet.py <out.png> <dir>... : contact sheet of finished frames"""
import cv2, glob, sys, numpy as np
L = sorted(sum([glob.glob(d + "/png/*.png") for d in sys.argv[2:]], []), key=lambda p: p.replace("\\", "/").split("/")[-1]); w = 360; I = [cv2.resize(cv2.imread(p), (w, w * 16 // 9), interpolation=cv2.INTER_AREA) for p in L]; c = min(5, len(I)); I += [I[0] * 0] * (-len(I) % c); cv2.imwrite(sys.argv[1], np.vstack([np.hstack(I[i:i + c]) for i in range(0, len(I), c)]))

"""Face-band tracker: prints where a face is (y range, 1080x1920 coords) every 0.5 s.
Used to keep overlays away from the presenter's face.
Usage: python3 scripts/face_track.py public/footage/<clip>.mp4 [out.json]"""
import sys, json, cv2
fc = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
pc = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_profileface.xml')
cap = cv2.VideoCapture(sys.argv[1]); out = []; i = 0
while True:
    ok, fr = cap.read()
    if not ok: break
    if i % 15 == 0:
        g = cv2.equalizeHist(cv2.cvtColor(cv2.resize(fr, (540, 960)), cv2.COLOR_BGR2GRAY))
        boxes = []
        for c in (fc, pc):
            boxes += [tuple(b) for b in c.detectMultiScale(g, 1.1, 6, minSize=(60, 60))]
        boxes += [(540 - x - w, y, w, h) for (x, y, w, h) in pc.detectMultiScale(cv2.flip(g, 1), 1.1, 6, minSize=(60, 60))]
        if boxes:
            out.append(dict(t=i / 30, x0=int(min(b[0] for b in boxes) * 2), x1=int(max(b[0] + b[2] for b in boxes) * 2),
                            y0=int(min(b[1] for b in boxes) * 2), y1=int(max(b[1] + b[3] for b in boxes) * 2)))
        else:
            out.append(dict(t=i / 30))
    i += 1
for r in out:
    print(f"{r['t']:5.1f}s", f"x {r['x0']}-{r['x1']}  y {r['y0']}-{r['y1']}" if 'y0' in r else '-')
if len(sys.argv) > 2: json.dump(out, open(sys.argv[2], 'w'))

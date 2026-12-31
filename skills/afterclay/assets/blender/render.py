"""Afterclay render pilot. One command, live progress, clean pause, clean resume.   Apache-2.0
  python render.py                start, or resume where it stopped; builds the video at the end
  python render.py --follow       live progress from any terminal (Ctrl+C closes the view, not the render)
  python render.py --pause        finish the current frame, then stop (Ctrl+C in the render window does the same)
  python render.py --status       one snapshot of the progress
  python render.py --view         open the video, or a preview of the frames that exist
  python render.py --download     copy that video to your Downloads folder, never overwriting
  python render.py --blender 60   open a copy of the scene at frame 60 in Blender (no number: last finished frame)
  python render.py --test 1,60    a few quick half-size frames in test/, plus sheet.png
  python render.py --clay 1,60    the same frames in grey clay, to judge shape and framing first
  python render.py --edit         build the video again
  python render.py --fresh        start over (old frames are moved to renders/old_*, never deleted)
Settings: project.json. Needs Blender 4.2 or newer, and ffmpeg. Set BLENDER=/path/to/blender if it is not found."""
import ctypes, glob, hashlib, json, os, re, shutil, subprocess, sys, time
ROOT = os.path.dirname(os.path.abspath(__file__)); A = sys.argv[1:]; ME = os.path.abspath(__file__); WIN, MAC = os.name == "nt", sys.platform == "darwin"
P = dict(name="render", scene="scene.py", frames=120, fps=24, width=1920, height=1080, scale=67, samples=48, audio="", grade="")
if os.path.exists(os.path.join(ROOT, "project.json")): P.update(json.load(open(os.path.join(ROOT, "project.json"), encoding="utf8")))
OUT = os.path.join(ROOT, "renders"); FRAMES = os.path.join(OUT, "frames"); STATE = os.path.join(OUT, "pilot.json"); STOP = os.path.join(OUT, "PAUSE"); PRINT = os.path.join(OUT, "fingerprint.txt"); LOG = os.path.join(OUT, "blender.log"); VIDEO = os.path.join(ROOT, P["name"] + ".mp4")
TTY = sys.stdout.isatty()
if WIN: os.system("")
for s in (sys.stdout, sys.stderr):
    try: s.reconfigure(encoding="utf8", errors="replace")
    except Exception: pass
C = dict(g="\x1b[32m", y="\x1b[33m", d="\x1b[90m", b="\x1b[1m", r="\x1b[31m", c="\x1b[36m", z="\x1b[0m") if TTY else dict.fromkeys("gydbrcz", "")
RUN = f'{"python" if WIN else "python3"} "{ME}"'

def blender():
    if os.environ.get("BLENDER"): return os.environ["BLENDER"]
    L = glob.glob(os.path.join(os.environ.get("ProgramFiles", r"C:\Program Files"), "Blender Foundation", "Blender *", "blender.exe")) if WIN else glob.glob("/Applications/Blender*.app/Contents/MacOS/Blender") if MAC else []
    if L: return max(L, key=lambda q: [int(x) for x in re.findall(r"\d+", q)])
    q = shutil.which("blender")
    if not q: sys.exit("Blender was not found. Install it from blender.org, or set BLENDER to its full path.")
    return q
def need_ffmpeg():
    if not shutil.which("ffmpeg"): sys.exit("ffmpeg was not found. Frames are safe in renders/frames. Install ffmpeg, then run --edit.")
def png_ok(q):
    try:
        with open(q, "rb") as f: f.seek(-8, 2); return f.read() == b"IEND\xaeB`\x82"
    except OSError: return False
def path(i): return os.path.join(FRAMES, f"{i:04d}.png")
def done(): return [i for i in range(1, P["frames"] + 1) if os.path.exists(path(i))]
def tidy():
    for q in glob.glob(os.path.join(FRAMES, "*_writing.png")): os.remove(q)
    for i in done():
        if not png_ok(path(i)): os.remove(path(i)); print("broken frame, will render again:", i)
def fingerprint():
    h = hashlib.sha256(json.dumps([P[k] for k in ("scene", "fps", "width", "height", "scale", "samples")]).encode())
    for f in sorted(glob.glob(os.path.join(ROOT, "*.py"))):
        if os.path.abspath(f) != ME: h.update(open(f, "rb").read())
    return h.hexdigest()
def archive():
    if done(): d = os.path.join(OUT, time.strftime("old_%Y%m%d_%H%M%S")); shutil.move(FRAMES, d); print("old frames moved to", d)
# The pilot signs "alive" every 2 s, so a power cut never leaves a false "already running".
def beat(text):
    t = STATE + ".tmp"
    with open(t, "w", encoding="utf8") as f: json.dump(dict(t=time.time(), pid=os.getpid(), state=text), f)
    try: os.replace(t, STATE)
    except OSError: pass
def alive():
    try: e = json.load(open(STATE, encoding="utf8")); return e if time.time() - e["t"] < 20 else None
    except (OSError, ValueError): return None
def gpu():
    try: return [int(float(x)) for x in subprocess.run(["nvidia-smi", "--query-gpu=utilization.gpu,memory.used,memory.total,temperature.gpu", "--format=csv,noheader,nounits"], capture_output=True, text=True, timeout=10).stdout.strip().splitlines()[0].split(",")]
    except Exception: return None
def gpu_busy():
    m = []
    for _ in range(3): g = gpu(); m.append(g[0] if g else 0); time.sleep(.7)
    return min(m) > 35
def awake(on):
    if WIN:
        try: ctypes.windll.kernel32.SetThreadExecutionState(0x80000000 | (1 if on else 0))
        except Exception: pass
    elif MAC and on:
        try: subprocess.Popen(["caffeinate", "-i", "-w", str(os.getpid())])
        except OSError: pass

def speed():
    t = sorted(os.path.getmtime(path(i)) for i in done()[-15:]); d = sorted(b - a for a, b in zip(t, t[1:]) if 0 < b - a < 900)
    return d[len(d) // 2] if len(d) > 1 else None
def hm(s): s = int(s); return f"{s // 3600} h {s // 60 % 60:02d} min" if s >= 3600 else f"{s // 60} min {s % 60:02d} s" if s >= 60 else f"{s} s"
def board(state):
    n, tot = len(done()), P["frames"]; k = round(44 * n / tot); v = speed(); on = alive()
    L = [f"{C['b']}  {P['name']}{C['z']}{C['d']}   {P['width'] * P['scale'] // 100} x {P['height'] * P['scale'] // 100}   {time.strftime('%H:%M:%S')}{C['z']}", "", f"  Frames   {C['g']}{'█' * k}{C['d']}{'░' * (44 - k)}{C['z']}  {C['b']}{100 * n / tot:.0f} %{C['z']}   {n} / {tot}"]
    if v and n < tot: left = v * (tot - n) + 15; L += [f"  Speed    {v:.1f} s per frame", f"  Left     {C['b']}{C['c']}{hm(left)}{C['z']}" + (f"   done around {time.strftime('%H:%M', time.localtime(time.time() + left))}" if on else "   once resumed")]
    g = gpu()
    if g: L.append(f"  GPU      {g[0]} %   {g[1] / 1024:.1f} / {g[2] / 1024:.0f} GB   {g[3]} °C")
    L += [f"  State    {C['y']}{state}{C['z']}", "", f"  {C['d']}Pause    {RUN} --pause", f"  Resume   {RUN}{C['z']}"]
    if TTY: sys.stdout.write("\x1b[H" + "\n".join(l + "\x1b[K" for l in L) + "\n\x1b[J"); sys.stdout.flush()
    else: print("\n".join(L), flush=True)
def state():
    e = alive()
    if e: return "pausing: finishing the current frame" if os.path.exists(STOP) else e["state"]
    return "finished" if len(done()) >= P["frames"] else "paused (nothing is running)"

def launch(folder, scale, samples, which, pilot, log=LOG, clay=False):
    cmd = [blender(), "-b", "--factory-startup", "--python-exit-code", "1", "-P", os.path.join(ROOT, P["scene"]), "--", folder, str(P["width"]), str(P["height"]), str(scale), str(samples), str(P["fps"]), which, pilot]
    # Own process group: Ctrl+C reaches the pilot, never Blender, which therefore finishes its frame.
    kw = dict(creationflags=subprocess.CREATE_NEW_PROCESS_GROUP) if WIN else dict(start_new_session=True)
    return subprocess.Popen(cmd, stdout=open(log, "w", encoding="utf8"), stderr=subprocess.STDOUT, env={**os.environ, "AFTERCLAY_CLAY": "1" if clay else ""}, **kw)
def errors(log=LOG): return "\n".join([l.rstrip() for l in open(log, encoding="utf8", errors="replace") if "Error" in l or "line " in l and "Deprec" not in l][-8:])

GRADE = "split[a][b];[b]curves=all='0/0 0.72/0 1/1',gblur=sigma=26[h];[a][h]blend=all_mode=screen:all_opacity=0.30,format=yuv444p,vignette=PI/6,noise=alls=4:allf=t"
def edit():
    if len(done()) < P["frames"]: sys.exit(f"Some frames are missing. First run:  {RUN}")
    need_ffmpeg(); snd = os.path.join(ROOT, P["audio"]) if P["audio"] and os.path.exists(os.path.join(ROOT, P["audio"])) else None
    cmd = ["ffmpeg", "-v", "error", "-y", "-framerate", str(P["fps"]), "-i", os.path.join(FRAMES, "%04d.png")] + (["-i", snd] if snd else [])
    cmd += ["-filter_complex", f"[0:v]scale={P['width']}:{P['height']}:flags=lanczos,format=gbrp,{P['grade'] or GRADE},format=yuv420p[v]", "-map", "[v]"] + (["-map", "1:a", "-c:a", "aac", "-b:a", "192k", "-shortest"] if snd else [])
    subprocess.run(cmd + ["-c:v", "libx264", "-crf", "19", "-preset", "slow", "-movflags", "+faststart", VIDEO], check=True); subprocess.run(["ffmpeg", "-v", "error", "-i", VIDEO, "-f", "null", "-"], check=True)
    print(f"Video ready: {VIDEO}\n  Watch      {RUN} --view\n  Download   {RUN} --download")
def watchable():
    n = len(done())
    if n >= P["frames"] and os.path.exists(VIDEO) and os.path.getmtime(VIDEO) >= max(os.path.getmtime(path(i)) for i in done()): return VIDEO, "final video"
    k = 0
    while k < P["frames"] and png_ok(path(k + 1)): k += 1
    if k < 2: return None, "not enough frames for a preview yet"
    need_ffmpeg(); s = os.path.join(OUT, f"preview_{k:04d}.mp4")
    if not os.path.exists(s):
        e = subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(P["fps"]), "-i", os.path.join(FRAMES, "%04d.png"), "-frames:v", str(k), "-vf", "scale=trunc(iw/4)*2:trunc(ih/4)*2,format=yuv420p", "-c:v", "libx264", "-preset", "veryfast", "-crf", "22", s], capture_output=True, text=True)
        if e.returncode: return None, "preview failed: " + e.stderr.strip()[-200:]
    return s, f"preview of the first {k} frames, no sound, no grading"
def downloads():
    if WIN:
        try:
            class G(ctypes.Structure): _fields_ = [("a", ctypes.c_ulong), ("b", ctypes.c_ushort), ("c", ctypes.c_ushort), ("d", ctypes.c_ubyte * 8)]
            g = G(0x374DE290, 0x123F, 0x4565, (ctypes.c_ubyte * 8)(0x91, 0x64, 0x39, 0xC4, 0x92, 0x5E, 0x46, 0x7B)); p = ctypes.c_wchar_p()
            if ctypes.windll.shell32.SHGetKnownFolderPath(ctypes.byref(g), 0, None, ctypes.byref(p)) == 0: return p.value
        except Exception: pass
    elif not MAC and shutil.which("xdg-user-dir"):
        q = subprocess.run(["xdg-user-dir", "DOWNLOAD"], capture_output=True, text=True).stdout.strip()
        if os.path.isdir(q): return q
    return os.path.join(os.path.expanduser("~"), "Downloads")
def opened(f):
    if WIN: os.startfile(f)
    else: subprocess.Popen(["open" if MAC else "xdg-open", f], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
def view(): f, m = watchable(); f and opened(f); return f"opened: {m}" if f else m
def download():
    f, m = watchable()
    if not f: return m
    d = downloads(); os.makedirs(d, exist_ok=True); b, x = os.path.join(d, P["name"] + ("" if f == VIDEO else "-preview")), 1; q = b + ".mp4"
    while os.path.exists(q): x += 1; q = f"{b}-{x}.mp4"
    shutil.copy2(f, q); return f"{m} copied to {q}"
def in_blender(n=None):
    """A copy of the scene goes to renders/blend/. Change anything in it: the render never reads that file."""
    n = max(1, min(P["frames"], n or max(done(), default=1))); d = os.path.join(OUT, "blend"); os.makedirs(d, exist_ok=True); q = os.path.join(d, f"scene_{n:04d}.blend"); src = max(os.path.getmtime(f) for f in glob.glob(os.path.join(ROOT, "*.py")))
    if not os.path.exists(q) or os.path.getmtime(q) < src:
        if launch(d, P["scale"], P["samples"], f"blend:{n}", "-", os.path.join(d, "blender.log")).wait() or not os.path.exists(q): return "could not open the scene, see renders/blend/blender.log"
    if "--no-open" not in A: subprocess.Popen([blender(), q], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, **(dict(creationflags=subprocess.DETACHED_PROCESS) if WIN else dict(start_new_session=True)))
    return f"scene at frame {n}: {q}"
class Keys:
    """One key at a time, without Enter, on every system."""
    def __enter__(s):
        if not WIN: import termios, tty; s.f = sys.stdin.fileno(); s.old = termios.tcgetattr(s.f); tty.setcbreak(s.f)
        return s
    def __exit__(s, *a):
        if not WIN: import termios; termios.tcsetattr(s.f, termios.TCSADRAIN, s.old)
    def get(s):
        if WIN: import msvcrt; return msvcrt.getwch().lower() if msvcrt.kbhit() else ""
        import select; return sys.stdin.read(1).lower() if select.select([sys.stdin], [], [], 0)[0] else ""
def follow():
    if not TTY: return board(state())
    sys.stdout.write("\x1b[2J"); note = ""
    try:
        with Keys() as keys:
            while True:
                board(state()); print("\n  " + "   ".join(f"{C['b']}[{k}]{C['z']} {t}" for k, t in (("V", "view"), ("D", "download"), ("B", "open in Blender"), ("P", "pause"), ("Q", "close"))) + f"\n  {C['c']}{note}{C['z']}", flush=True)
                for _ in range(20):
                    k = keys.get()
                    if k:
                        if k in "q\x03": return
                        if k == "v": note = view()
                        elif k == "d": note = download()
                        elif k == "b": print("  Preparing the scene…", flush=True); note = in_blender()
                        elif k == "p":
                            note = "pause requested" if alive() else "nothing is running"
                            if alive(): open(STOP, "w").close()
                        break
                    time.sleep(.1)
    except KeyboardInterrupt: pass
    finally: print("\n  View closed. The render goes on.")

def main():
    os.makedirs(FRAMES, exist_ok=True); arg = lambda n: A[A.index(n) + 1] if n in A and A.index(n) + 1 < len(A) else ""
    if "--help" in A or "-h" in A: return print(__doc__)
    if "--status" in A: return board(state())
    if "--follow" in A: return follow()
    if "--view" in A: return print(view())
    if "--download" in A: return print(download())
    if "--blender" in A: print("Preparing the scene…", flush=True); return print(in_blender(int(arg("--blender")) if arg("--blender").isdigit() else None))
    if "--pause" in A:
        if not alive(): return print("Nothing is running: already paused, or finished.")
        open(STOP, "w").close(); print("Pause requested: finishing the current frame…", flush=True); t = time.time()
        while alive() and time.time() - t < 600: time.sleep(1)
        return print(f"Paused. {len(done())} / {P['frames']} frames kept. You can switch the computer off.\nTo resume:  {RUN}" if not alive() else "This frame is a long one. The pause comes right after it: check with --status.")
    if alive(): sys.exit(f"A render is already running. To see it:  {RUN} --follow")
    if "--edit" in A: return edit()
    for flag in ("--test", "--clay"):
        if flag not in A: continue
        d = os.path.join(ROOT, "test"); os.makedirs(d, exist_ok=True); L = [str(int(x)) for x in (arg(flag) or "1").split(",")]; log = os.path.join(d, "blender.log")
        for i in L:
            if os.path.exists(os.path.join(d, f"{int(i):04d}.png")): os.remove(os.path.join(d, f"{int(i):04d}.png"))
        bad = launch(d, 50, max(16, P["samples"] * 2 // 3), ",".join(L), "-", log, flag == "--clay").wait(); I = [os.path.join(d, f"{int(i):04d}.png") for i in L]
        if bad or not all(map(png_ok, I)): sys.exit("Error:\n" + errors(log))
        if len(I) > 1 and shutil.which("ffmpeg"): subprocess.run(["ffmpeg", "-v", "error", "-y"] + sum([["-i", i] for i in I], []) + ["-filter_complex", f"{'hstack' if P['height'] > P['width'] else 'vstack'}={len(I)}", os.path.join(d, "sheet.png")], check=True)
        return print("Test ready:", d)
    beat("starting"); awake(True)
    try:
        if os.path.exists(STOP): os.remove(STOP)
        e = fingerprint(); old = open(PRINT).read() if os.path.exists(PRINT) else e
        if "--fresh" in A or old != e: archive()
        os.makedirs(FRAMES, exist_ok=True); open(PRINT, "w").write(e); tidy()
        if TTY: sys.stdout.write("\x1b[2J")
        while "--force" not in A and len(done()) < P["frames"] and not os.path.exists(STOP) and gpu_busy(): beat("another program is using the graphics card, waiting (--force to ignore)"); TTY and board(state()); time.sleep(4)
        if len(done()) < P["frames"] and not os.path.exists(STOP):
            pr = launch(FRAMES, P["scale"], P["samples"], f"1-{P['frames']}", STATE)
            while pr.poll() is None:
                try: beat("rendering"); TTY and board(state()); time.sleep(2)
                except KeyboardInterrupt: open(STOP, "w").close()
            if pr.returncode or (len(done()) < P["frames"] and not os.path.exists(STOP)): sys.exit("Blender error (renders/blender.log):\n" + errors())
        if len(done()) >= P["frames"]: beat("building the video"); edit()
        else: print(f"\n  Paused. {len(done())} / {P['frames']} frames kept.\n  To resume:  {RUN}")
    except KeyboardInterrupt: print("\n  Paused.")
    finally:
        awake(False)
        for q in (STOP, STATE):
            if os.path.exists(q): os.remove(q)
if __name__ == "__main__": main()

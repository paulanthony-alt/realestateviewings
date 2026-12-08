#!/usr/bin/env python3
"""
Builds the demonstration films in public/media/films from the studio-rendered
stills in src/assets/stills (see render_scene.py).

These films are made with simple, deterministic camera moves (ffmpeg zoompan)
and cross-dissolves — no AI generation — and every titled film says on screen
that the property is fictional and studio-rendered. They are silent.

    FONT_DIR=/path/to/fonts python3 scripts/demo-media/make_films.py

FONT_DIR must contain InstrumentSerif-Regular.ttf and InstrumentSans-Regular.ttf
(SIL Open Font License, available from Google Fonts).
"""
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
STILLS = ROOT / "src/assets/stills"
OUT = ROOT / "public/media/films"
FONT_DIR = Path(os.environ.get("FONT_DIR", "/usr/share/fonts"))
SERIF = FONT_DIR / "InstrumentSerif-Regular.ttf"
SANS = FONT_DIR / "InstrumentSans-Regular.ttf"
FPS = 30
XF = 0.9  # cross-dissolve seconds

for f in (SERIF, SANS):
    if not f.exists():
        sys.exit(f"Missing font {f}. Set FONT_DIR.")


def move(kind: str, frames: int) -> str:
    """zoompan expressions for a gentle camera move over `frames` frames."""
    p = f"(on/{frames - 1})"
    ease = f"(0.5-0.5*cos(PI*{p}))"  # ease in/out
    cx, cy = "(iw/2-iw/zoom/2)", "(ih/2-ih/zoom/2)"
    if kind == "push":
        return f"z='1+0.10*{ease}':x='{cx}':y='{cy}'"
    if kind == "pull":
        return f"z='1.10-0.10*{ease}':x='{cx}':y='{cy}'"
    if kind == "right":
        return f"z='1.12':x='(iw-iw/zoom)*{ease}':y='{cy}'"
    if kind == "left":
        return f"z='1.12':x='(iw-iw/zoom)*(1-{ease})':y='{cy}'"
    if kind == "rise":
        return f"z='1.12':x='{cx}':y='(ih-ih/zoom)*(1-{ease})'"
    if kind == "hold":
        return f"z='1.04+0.02*{ease}':x='{cx}':y='{cy}'"
    raise ValueError(kind)


def esc(text: str) -> str:
    return text.replace("\\", "\\\\").replace(":", "\\:").replace("'", "’").replace(",", "\\,")


def text(t: str, font: Path, size: int, y: str, start: float, end: float, color="0xF2EEE7", fade=0.8) -> str:
    alpha = (
        f"if(lt(t,{start}),0,if(lt(t,{start + fade}),(t-{start})/{fade},"
        f"if(lt(t,{end - fade}),1,if(lt(t,{end}),({end}-t)/{fade},0))))"
    )
    return (
        f"drawtext=fontfile='{font}':text='{esc(t)}':fontsize={size}:fontcolor={color}:"
        f"x=(w-text_w)/2:y={y}:alpha='{alpha}':shadowcolor=0x000000@0.45:shadowx=0:shadowy=2"
    )


def build(name: str, shots, size=(1280, 720), titles=None, crf=27, vertical=False, fades=True):
    w, h = size
    args = ["ffmpeg", "-loglevel", "error", "-y"]
    for still, _, dur in shots:
        args += ["-loop", "1", "-framerate", str(FPS), "-t", f"{dur}", "-i", str(STILLS / still)]
    chains = []
    for i, (_, kind, dur) in enumerate(shots):
        frames = int(round(dur * FPS))
        pre = "crop=ih*9/16:ih," if vertical else ""
        # Upscale before zoompan so sub-pixel motion stays smooth.
        chains.append(
            f"[{i}:v]{pre}scale={w * 3}:{h * 3}:flags=lanczos,"
            f"zoompan={move(kind, frames)}:d={frames}:s={w}x{h}:fps={FPS},"
            f"trim=duration={dur},setpts=PTS-STARTPTS,format=yuv420p[s{i}]"
        )
    last, offset = "s0", shots[0][2]
    for i in range(1, len(shots)):
        offset -= XF
        chains.append(f"[{last}][s{i}]xfade=transition=fade:duration={XF}:offset={offset:.3f}[x{i}]")
        last, offset = f"x{i}", offset + shots[i][2]
    total = offset
    tail = [f"fade=t=in:st=0:d=0.8", f"fade=t=out:st={total - 1.0:.3f}:d=1.0"] if fades else ["null"]
    if titles:
        # Dim the picture slightly while a title card is on screen, for legibility.
        a, b = titles[0][4], titles[0][5]
        c, d = titles[2][4], titles[2][5]
        env = lambda s0, e0: f"(between(t,{s0},{e0})*min(1,min(t-{s0},{e0}-t)/0.8))"
        tail.append(f"eq=brightness='-0.16*({env(a, b)}+{env(c, d)})':eval=frame")
    for spec in titles or []:
        tail.append(text(*spec))
    chains.append(f"[{last}]" + ",".join(tail) + "[out]")
    out = OUT / name
    args += [
        "-filter_complex", ";".join(chains), "-map", "[out]",
        "-c:v", "libx264", "-preset", "slow", "-crf", str(crf), "-pix_fmt", "yuv420p",
        "-movflags", "+faststart", "-an", str(out),
    ]
    subprocess.run(args, check=True)
    print(f"{name}: {total:.1f}s, {out.stat().st_size / 1e6:.1f} MB")


def credits(total: float, h: int, title_size: int, small: int):
    """Opening title and closing card. Honest provenance on screen."""
    mid = f"(h*0.5-{title_size}*0.7)"
    return [
        ("The Mesa House", SERIF, title_size, mid, 0.6, 4.6),
        ("Demonstration film · fictional residence · studio-rendered", SANS, small, f"(h*0.5+{title_size}*0.55)", 1.0, 4.6),
        ("Estate Studio", SERIF, int(title_size * 0.8), mid, total - 4.2, total - 0.4),
        ("Demonstration only — this property does not exist", SANS, small, f"(h*0.5+{title_size}*0.5)", total - 3.9, total - 0.4),
    ]


def main():
    OUT.mkdir(parents=True, exist_ok=True)

    signature = [
        ("mesa-golden.jpg", "push", 5.5),
        ("mesa-pool.jpg", "right", 4.6),
        ("mesa-living.jpg", "left", 4.6),
        ("mesa-kitchen.jpg", "push", 4.2),
        ("mesa-dining.jpg", "right", 4.2),
        ("mesa-bedroom.jpg", "pull", 4.2),
        ("mesa-twilight.jpg", "hold", 7.5),
    ]
    t = sum(d for *_, d in signature) - XF * (len(signature) - 1)
    build("mesa-signature-landscape.mp4", signature, titles=credits(t, 720, 64, 20))

    vertical = [
        ("mesa-golden.jpg", "push", 4.8),
        ("mesa-living.jpg", "rise", 4.0),
        ("mesa-kitchen.jpg", "push", 3.8),
        ("mesa-bedroom.jpg", "pull", 3.8),
        ("mesa-pool.jpg", "hold", 3.6),
        ("mesa-twilight.jpg", "hold", 6.6),
    ]
    t = sum(d for *_, d in vertical) - XF * (len(vertical) - 1)
    build("mesa-signature-vertical.mp4", vertical, size=(720, 1280), vertical=True, titles=credits(t, 1280, 66, 19))

    twilight = [
        ("mesa-twilight.jpg", "push", 6.0),
        ("mesa-dining.jpg", "left", 5.0),
        ("mesa-living.jpg", "right", 5.0),
        ("mesa-twilight.jpg", "pull", 8.0),
    ]
    t = sum(d for *_, d in twilight) - XF * (len(twilight) - 1)
    build("mesa-essential-twilight.mp4", twilight, titles=credits(t, 720, 64, 20))

    # Homepage background loop: no titles, no text, lighter encode.
    build(
        "hero-loop.mp4",
        [("mesa-golden.jpg", "push", 5.0), ("mesa-pool.jpg", "right", 4.5), ("mesa-twilight.jpg", "hold", 5.0)],
        crf=30,
        fades=False,
    )
    # "Still to motion" illustration: a single photograph, one move.
    build("still-to-motion.mp4", [("mesa-pool.jpg", "push", 8.0)], crf=28)


if __name__ == "__main__":
    main()

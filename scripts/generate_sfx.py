#!/usr/bin/env python3
"""Zero-dependency 48 kHz stereo foley SFX generator for Travel Vlog Director.

Synthesizes three clean, cinema-grade WAV assets using Python stdlib only:
  - sfx_shutter.wav  (~0.18s tactile mechanical camera shutter dual-click)
  - sfx_sub.wav      (~1.20s deep warm cinema sub-bass title drop)
  - sfx_whoosh.wav   (~0.60s airy stereo film-transition whoosh)

Usage:
  python3 generate_sfx.py <out_dir>
"""

import math
import os
import random
import struct
import sys
import wave

SR = 48000


def smoothstep(x):
    x = max(0.0, min(1.0, x))
    return 0.5 - 0.5 * math.cos(math.pi * x)


def write_stereo_wav(path, left, right, target_dbfs=-2.0):
    peak = max(max(abs(v) for v in left), max(abs(v) for v in right), 1e-9)
    scale = (10.0 ** (target_dbfs / 20.0)) / peak
    frames = bytearray()
    for l_val, r_val in zip(left, right):
        il = max(-32767, min(32767, int(round(l_val * scale * 32767))))
        ir = max(-32767, min(32767, int(round(r_val * scale * 32767))))
        frames.extend(struct.pack("<hh", il, ir))
    with wave.open(path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(bytes(frames))


def make_shutter(out_path):
    dur = 0.18
    n = int(round(dur * SR))
    rng_l = random.Random(101)
    rng_r = random.Random(202)
    left = [0.0] * n
    right = [0.0] * n
    prev_l = 0.0
    prev_r = 0.0

    # Dual mechanical curtain clicks: open @ 4ms, close @ 46ms
    clicks = [
        (0.004, 1.00, 2400.0, 5100.0, 210.0),
        (0.046, 0.78, 2850.0, 5800.0, 190.0),
    ]
    for i in range(n):
        t = i / SR
        nl = rng_l.uniform(-1.0, 1.0)
        nr = rng_r.uniform(-1.0, 1.0)
        hpl = nl - 0.84 * prev_l
        hpr = nr - 0.84 * prev_r
        prev_l, prev_r = nl, nr

        sl = 0.0
        sr = 0.0
        for t0, amp, f1, f2, f_thud in clicks:
            dt = t - t0
            if dt < 0.0 or dt > 0.045:
                continue
            atk = smoothstep(dt / 0.0007)
            env_click = atk * math.exp(-dt / 0.0048)
            env_body = atk * math.exp(-dt / 0.0038)
            env_thud = atk * math.exp(-dt / 0.0085)
            body = (
                0.34 * math.sin(2.0 * math.pi * f1 * dt)
                + 0.20 * math.sin(2.0 * math.pi * f2 * dt)
            ) * env_body
            thud = 0.42 * math.sin(2.0 * math.pi * f_thud * dt) * env_thud
            sl += amp * (0.65 * hpl * env_click + body + thud)
            sr += amp * (0.65 * hpr * env_click + body + thud)
        left[i] = sl
        right[i] = sr

    write_stereo_wav(out_path, left, right, target_dbfs=-2.0)


def make_sub_drop(out_path):
    dur = 1.20
    n = int(round(dur * SR))
    left = [0.0] * n
    right = [0.0] * n
    phase = 0.0

    for i in range(n):
        t = i / SR
        freq = 36.0 + 54.0 * math.exp(-t / 0.14)
        phase += 2.0 * math.pi * freq / SR
        env = smoothstep(t / 0.015) * math.exp(-t / 0.42)
        if t > dur - 0.14:
            env *= smoothstep((dur - t) / 0.14)
        tone = (
            0.82 * math.sin(phase)
            + 0.18 * math.sin(2.0 * phase) * math.exp(-t / 0.24)
        )
        sample = tone * env
        left[i] = sample
        right[i] = sample

    write_stereo_wav(out_path, left, right, target_dbfs=-2.0)


def make_whoosh(out_path):
    dur = 0.60
    n = int(round(dur * SR))
    rng_l = random.Random(303)
    rng_r = random.Random(404)
    left = [0.0] * n
    right = [0.0] * n

    lp_l = lp_r = 0.0
    hp_l = hp_r = 0.0
    hp_alpha = 1.0 - math.exp(-2.0 * math.pi * 120.0 / SR)

    for i in range(n):
        t = i / SR
        u = t / dur
        bell = math.sin(math.pi * (u ** 0.85)) ** 1.6
        fc = 260.0 + 2050.0 * (math.sin(math.pi * (u ** 0.82)) ** 1.4)
        lp_alpha = 1.0 - math.exp(-2.0 * math.pi * fc / SR)

        nl = rng_l.uniform(-1.0, 1.0)
        nr = rng_r.uniform(-1.0, 1.0)
        lp_l += lp_alpha * (nl - lp_l)
        lp_r += lp_alpha * (nr - lp_r)
        hp_l += hp_alpha * (lp_l - hp_l)
        hp_r += hp_alpha * (lp_r - hp_r)

        pan = -0.22 + 0.44 * u
        gl = bell * math.sqrt(0.5 * (1.0 - pan))
        gr = bell * math.sqrt(0.5 * (1.0 + pan))
        left[i] = (lp_l - hp_l) * gl
        right[i] = (lp_r - hp_r) * gr

    write_stereo_wav(out_path, left, right, target_dbfs=-3.0)


def main():
    out_dir = sys.argv[1] if len(sys.argv) > 1 else "./sfx"
    os.makedirs(out_dir, exist_ok=True)
    files = [
        ("sfx_shutter.wav", make_shutter),
        ("sfx_sub.wav", make_sub_drop),
        ("sfx_whoosh.wav", make_whoosh),
    ]
    for name, fn in files:
        p = os.path.join(out_dir, name)
        fn(p)
        print("Wrote", p)


if __name__ == "__main__":
    main()

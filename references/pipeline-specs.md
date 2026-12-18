# Travel Vlog Director — Technical Pipeline Specs & Gotchas

Battle-tested macOS FFmpeg, JXA (AppKit), and Python stdlib recipes for
frame-locked **720p preview -> native 4K UHD** travel vlog production.

---

## 1. Media Ingestion & Proxy Strategy

### Timezone-Safe Date Grouping
Cameras (DJI, GoPro, Sony, etc.) often retain the user's home timezone in
filenames while shooting abroad. Always extract UTC `creation_time` via
`ffprobe` and shift by the destination's UTC offset before filtering by local
date:

```bash
ffprobe -v quiet -print_format json -show_format -show_streams clip.MP4
```

### Fast Stage 1 Proxy Pairing
- **DJI Pocket / Action**: Pair native `.MP4` with matching `.LRF` proxy files.
- **GoPro**: Pair native `.MP4` with matching `.LRV` proxy files.
- **Mirrorless / Phone / No Proxy**: Either cut directly (for short timelines)
  or generate fast `1280x720` proxies once in scratch (`-vf scale=1280:-2 -c:v
  libx264 -preset ultrafast -crf 24 -c:a copy`).

---

## 2. Video Encoding & Color Grading Standards

### Frame Rate & Encoding Flags (`ENC_ARGS`)
Lock both Stage 1 (720p) and Stage 2 (4K) to `29.97fps` (`30000/1001`) with
`stitchable=1` and fixed GOP so lossless `concat` never glitches:

```python
FPS = 30000 / 1001
def frames_for(sec):
    return max(1, int(round(sec * FPS)))

# Stage 2: Native 4K UHD (3840x2160)
ENC_ARGS_4K = [
    "-c:v", "libx264", "-profile:v", "high", "-level:v", "5.1",
    "-crf", "15", "-preset", "fast", "-threads", "4",
    "-pix_fmt", "yuv420p", "-r", "30000/1001",
    "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
    "-x264-params", "keyint=60:min-keyint=60:scenecut=0:stitchable=1",
    "-video_track_timescale", "30000",
    "-an",
]
# Stage 1 (720p preview): identical except -level:v 4.1, -crf 19, -preset veryfast
```

### Subtle Natural Film Grades (Tune Per Lighting)
```python
GRADE_SUN   = "eq=contrast=1.06:saturation=1.12:brightness=0.01,colorbalance=rs=0.02:gs=0.005:bs=-0.015:rm=0.01"
GRADE_WARM  = "eq=contrast=1.07:saturation=1.16:brightness=0.015,colorbalance=rs=0.025:gs=0.008:bs=-0.01"
GRADE_NIGHT = "eq=contrast=1.08:saturation=1.14:brightness=0.015,colorbalance=rs=0.02:gs=0.005:bs=0.02"
```

### 4K Ken Burns for Photos (`1.12x` Overscan — Never `2x`!)
Using `2x` overscan on 4K photos creates 8K intermediate buffers and stalls
`zoompan`. Use `1.12x` (even-aligned) for smooth, fast, artifact-free drift:

```python
def img_kb_4k(dur, z0=1.0, z1=1.05, cx=0.5, cy=0.5, grade=GRADE_SUN, tw=3840, th=2160):
    nf = frames_for(dur)
    pw = int(round(tw * 1.12)) // 2 * 2
    ph = int(round(th * 1.12)) // 2 * 2
    z_expr = f"{z0:.4f}+({z1-z0:.4f})*on/{max(1, nf - 1)}"
    return (
        f"scale={pw}:{ph}:force_original_aspect_ratio=increase,crop={pw}:{ph},"
        f"zoompan=z='{z_expr}':x='(iw-iw/zoom)*{cx:.3f}':y='(ih-ih/zoom)*{cy:.3f}'"
        f":d={nf}:s={tw}x{th}:fps=30000/1001,setsar=1,{grade}"
    )
```

### Exact Diptych & Triptych Panel Geometry (Exact 3x Scaling)
| Layout | 720p (`1280x720`) | 4K (`3840x2160`) |
| :--- | :--- | :--- |
| Divider gap | `gap = 8` | `gap = 24` |
| 2-panel diptych | `636 + 8 + 636 = 1280` | `1908 + 24 + 1908 = 3840` |
| 3-panel triptych | `421 + 8 + 422 + 8 + 421 = 1280` | `1263 + 24 + 1266 + 24 + 1263 = 3840` |

### Golden Light-Leak Screen Blend (`format=gbrp` Fix!)
Generate the 24-frame sequence with `../scripts/generate_lightleak.js` (`1.0`
for 720p, `3.0` for 4K).

**CRITICAL**: FFmpeg `blend=all_mode=screen` in `rgb24` with `tpad=color=black`
causes a severe magenta tint bug. Always convert BOTH inputs to `format=gbrp`
before `blend`, then convert output to `format=yuv420p`:

```text
[base]format=gbrp[bg_g];
[leak]fps=30000/1001,format=gbrp,tpad=start_mode=add:start_duration=T:color=black:stop_mode=add:stop_duration=2.0:color=black[lk_g];
[bg_g][lk_g]blend=all_mode=screen:shortest=1,format=yuv420p[out]
```

### Frame-Locked Parallel 4K Build & Verification
1. Load Stage 1 `timeline_manifest.json` and assert:
   `sum(m["frames"] for m in manifest_4k) == MAN720["total_frames"]`.
2. Render segments in parallel via `ThreadPoolExecutor(max_workers=3)`.
3. Verify each segment with `ffprobe -count_packets -select_streams v:0 -show_entries stream=nb_read_packets`.
4. Lossless concat (`-f concat -safe 0 -i concat_4k.txt -c:v copy`) -> mux
   approved AAC 256k audio (`-c:v copy -c:a copy -movflags +faststart`).
5. **Mandatory Integrity & Visual Audit**:
   - Decode check: `ffmpeg -v error -i final_4k.mp4 -f null -` (MUST output
     zero stderr lines).
   - Render a 6-frame `3x2` visual spotcheck strip from the final 4K `.mp4` and
     inspect via `read_file`.

---

## 3. Pure-Stdlib Python Stereo Audio Engine (`48 kHz`)

Default macOS Python lacks `numpy` / `soundfile`. Build mixes with 100% stdlib
(`array('f')`, `struct`, `wave`, `math`, `subprocess`), and generate tactile
foley WAVs via `python3 ../scripts/generate_sfx.py <scratch>/sfx`:

```python
SR = 48000
def load_stereo_f32(path, ss=0.0, dur=None, af=None):
    cmd = ["ffmpeg", "-v", "error"]
    if ss > 0: cmd += ["-ss", f"{ss:.3f}"]
    if dur is not None: cmd += ["-t", f"{dur:.3f}"]
    cmd += ["-i", path, "-vn"]
    if af: cmd += ["-af", af]
    cmd += ["-ar", str(SR), "-ac", "2", "-f", "f32le", "-"]
    raw = subprocess.check_output(cmd)
    n = len(raw) // 8
    return struct.unpack(f"<{n*2}f", raw), n

def db_to_lin(db): return 10.0 ** (db / 20.0)
def smoothstep(x):
    x = max(0.0, min(1.0, x))
    return 0.5 - 0.5 * math.cos(math.pi * x)
```

### Standard FFmpeg Audio Pre-Processing Chains
- **BGM Bed**: `loudnorm=I=-18.5:TP=-2.0:LRA=10` (base gain `-1.5` to `-2.0 dB`).
- **Candid Real Voices**: `highpass=f=110,lowpass=f=11000,afftdn=nf=-22,loudnorm=I=-15.5:TP=-1.5:LRA=9` (gain `-1.5` to `+1.0 dB`).
- **Live Street Music (Bands / Bells / Buskers)**: `highpass=f=65,loudnorm=I=-15.0:TP=-1.5:LRA=11` (gain `-0.5` to `+0.5 dB`).
- **Subtle Street Ambience**: `highpass=f=90,lowpass=f=9000,loudnorm=I=-22.0:TP=-2.0:LRA=11` (gain `-7.5` to `-10.5 dB`).

### Smooth Cosine Ducking Targets
- Candid real voice: `-10.0` to `-12.0 dB` (`0.35-0.40s` ramp).
- Live bells / solo street musician: `-15.0` to `-16.0 dB` (`0.45-0.50s` ramp).
- **Live marching band / full music takeover**: **`-26.0 dB`** (`0.55s` ramp) so
  live music takes over cleanly without harmonic clash.
- Act crossfade: `2.4s` smoothstep crossfade aligned to the golden light-leak.
- Final chord alignment: measure the track's natural final cadence timestamp
  `T_cadence` and set `src_start = max(0.0, T_cadence - needed_dur)` so the
  ending chord lands cleanly on the end card fade-out.
- Foley SFX levels: cold-open shutter flashes `-5.0 dB`, title sub-bass
  `-4.5 dB`, diptych/triptych panel clicks `-11.5 dB`, light-leak whoosh
  `-9.0 dB`, viewfinder hero snap `-4.2 dB`.
- Limiter: soft-clip with `math.tanh(x * 1.05) * 0.89` if pre-limiter peak
  exceeds `0.89` (`-1.0 dBFS`), write 16-bit PCM WAV -> encode AAC `256k`.
- **Mandatory Ear-Check**: Export 3 short MP3 slices (opening voices, mid-act
  live sound / transition, closing cadence) and listen via `read_file`.

---

## 4. macOS JXA (`osascript -l JavaScript`) Graphics & Platform Gotchas

Many macOS Homebrew FFmpeg builds lack `libfreetype` (`No such filter:
'drawtext'`). Render all titles, route trackers, spotlights, panel tags, end
cards, and covers in JXA using `AppKit` + `CoreGraphics` + `Foundation`.

### Resolution-Independent CTM Scaling (`SCALE = 1.0` vs `3.0`)
Author every coordinate in `1280x720` design space and apply `xf.scaleBy(SCALE)`
(`1.0` for 720p preview, `3.0` for 4K native UHD) onto an `NSBitmapImageRep` of
size `1280*SCALE x 720*SCALE` for pixel-identical parity between preview and 4K.

### Recommended System Fonts (Built Into macOS)
- **Chinese / Bilingual**: `Songti SC` (cinematic video titles),
  `PingFangSC-Semibold` / `PingFangSC-Medium` / `PingFangSC-Regular` (crisp UI,
  subtitles, covers), `AvenirNext-DemiBold` / `HelveticaNeue-Medium` (uppercase
  English kickers).
- **English-Only**: `Georgia` / `Baskerville` (cinematic video titles),
  `AvenirNext-DemiBold` / `HelveticaNeue-Bold` (covers & labels).

### Known Gotchas & Fixes
1. **Color Attribute Key**: Use `$.NSForegroundColorAttributeName` (NOT
   `NSColorAttributeName`).
2. **Gradients**: Use `$.NSGradient.alloc.initWithColors($([c1, c2, ...]))`.
   Avoid C-variadic `initWithColorsAndLocations:` in JXA.
3. **Alpha Masking (`DestinationIn`)**: Use
   `$.NSBezierPath.bezierPathWithRect(...).fill` — NEVER `$.NSRectFill`, which
   forces `NSCompositingOperationCopy` and breaks transparency.
4. **Android UltraHDR & iPhone HEIC Photos**: Direct `NSImage` drawing can fail
   or shift tones on UltraHDR JPEGs. Pre-normalize selected phone photos via
   `ffmpeg -i phone.jpg -vf "scale=3840:2160:force_original_aspect_ratio=increase,crop=3840:2160" -q:v 2 base.jpg`
   before compositing in JXA.
5. **Segment Cache Invalidation**: Because cached segments match solely on
   `nb_read_packets == expected_frames`, ALWAYS `rm -f` modified segment `.mp4`
   files whenever trims, crops, or photos change without changing duration.
6. **Spotlight Coordinate Calibration**: Before finalizing any artwork or
   building spotlight callout, overlay a temporary 10x10 numbered grid onto the
   exact freeze frame and inspect via `read_file` so the rounded bright cutout
   and gold corner brackets frame the subject accurately.
7. **Sandbox Hygiene**: Run all FFmpeg, Python, and JXA rendering inside the
   sandbox. Only run isolated `adb` commands or isolated external-folder `cp`
   exports outside the sandbox when needed — never chain processing and export
   into one unsandboxed command.

---
name: travel-vlog-director
description: >-
  Universal end-to-end director's cut travel vlog editing, stereo audio mixing,
  frame-locked native 4K UHD rendering, and high-CTR 4K cover production on
  macOS using FFmpeg, Python stdlib, and JXA (AppKit). Use this skill whenever
  the user asks to edit travel footage (action cameras like DJI Pocket / GoPro,
  mirrorless cameras, and/or smartphone videos and photos), produce a cinematic
  travel vlog preview or native 4K master, mix candid real voices and CC BY BGM,
  or design clean 16:9 / 4:3-safe 4K covers and publishing packages for
  Bilibili, YouTube, or Xiaohongshu (剪辑旅行 vlog、结合手机照片做视频、导出原生
  4K、做 B 站/YouTube 封面和标题).
---

# Travel Vlog Director

Turn raw travel footage (action cam / mirrorless clips + phone photos) into a
cinematic, authentic, platform-ready **4K travel short** using a fast two-stage
**720p preview -> frame-locked native 4K UHD** macOS pipeline — with zero paid
NLE or third-party Python dependencies.

## Prerequisites & Scope

- **Environment**: macOS with `ffmpeg`, `ffprobe`, `python3` (stdlib only), and
  built-in `osascript` (JXA / AppKit). Optional: `adb` only if pulling photos
  directly from an Android phone.
- **Quick Intake (Ask Only What Is Missing)**: Before editing, confirm (or
  infer from context) only what is unspecified:
  1. Target trip date(s) / destination & local timezone (for UTC date matching).
  2. Source media location(s) (camera SD card / local folder / phone photos).
  3. Target output folder for exports (default to a user-chosen local folder
     like `~/Movies/TravelVlogs/` or `<workspace>/exports/` when writable).
  4. Target platform & language (e.g., Bilibili, YouTube, Xiaohongshu; Chinese,
     English, or bilingual).

## Core Editorial Principles

1. **Read-Only Source Devices**: NEVER write, rename, or delete files on camera
   SD cards, external source drives, or connected phones (`adb pull` read-only
   only). Store all temporary files in a scratch directory; export ONLY approved
   previews, 4K masters, covers, and chapter docs to the user's output folder.
2. **Standalone Poetic Storytelling (No `Day X` Diary Labels by Default)**:
   Avoid mechanical `Day 6` / `第X天` counters in titles, route trackers,
   captions, or covers unless the user explicitly asks for a numbered series.
   Frame each edit as a self-contained short film with a memorable thematic
   title (e.g., *"Light Over the Seine"*, *"Two Shades of Blue"*,
   `《塞纳河上的光》`).
3. **Authentic Real Voices & Live Ambience First**: Do NOT default to AI TTS or
   stiff third-person narration unless the user requests or supplies voiceover.
   Always mine raw audio tracks first for candid human moments (spontaneous
   reactions, warm chats with locals, greeting animals, humming/laughter) and
   live street soundscapes (musicians, bands, bells, waves, markets).
4. **Curation & Framing Hygiene**:
   - Prioritize scenery, architecture, local culture, street life, animals, and
     warm food/travel moments; skip logistics, receipts, shopping hauls, and
     work chatter unless requested.
   - Mute or trim swearing, wind-blasted audio, awkward remarks, or
     self-deprecating meta-chatter (e.g., *"I don't know how to vlog"*).
   - Avoid unflattering close-up angles, tilted horizons, distracting table
     clutter/bystanders in food shots (crop cleanly to the hero dish or swap),
     and the camera operator's own walking shadow on the ground.
5. **Mandatory Camera-Stability Audit**: Before rendering, visually inspect
   `0.5s-1.0s` motion strips of every candidate video clip and trim out sudden
   pans, whips, downward tilts, upward lifts, or shakes. Keep cuts crisp
   (`3-7s`) and steady.
6. **Pure Single-Photo 4K Covers (16:9 + Centered 4:3 Safe Zone)**: Use ONE
   clean, untouched 4K photograph (or a clean geometric day/night symmetry split
   on one centered landmark). Avoid cluttered Polaroid collages, floating round
   stickers, or muddy double exposures unless requested. Keep BOTH typography
   and the hero subject inside the centered 4:3 safe zone (`x=160..1120` in 720p
   / `x=480..3360` in 4K) so covers look razor-sharp on Bilibili's 4:3 feed,
   Xiaohongshu 4:3, AND YouTube 16:9.

---

## 6-Phase Production Workflow

### Phase 1: Media Ingestion & Timezone-Safe Indexing

1. **Camera Footage**:
   - Action cameras frequently record filenames in the user's home timezone while
     traveling abroad. NEVER filter solely by filename date.
   - Probe candidate clips with `ffprobe` (`creation_time`, duration,
     resolution, fps, audio stream) and convert UTC `creation_time` into the
     **local shooting timezone**. Scan adjacent filename dates (`YYYYMMDD` plus
     previous/next day boundary hours) so evening or early-morning clips are not
     missed.
   - Pair high-res `.MP4`/`.MOV` masters with lightweight proxies (`.LRF` on
     DJI, `.LRV` on GoPro, or quick 720p proxies generated in scratch) for fast
     Stage 1 previews.
2. **Phone Photos (Optional)**:
   - Import from a user-provided local folder, or pull read-only from an Android
     device via `adb` (ask the user to enable USB debugging if needed; common
     paths: `/sdcard/DCIM/Camera`, `/sdcard/Pictures/WeiXin`, etc.).
   - Pre-normalize Android UltraHDR / HEIC photos via `ffmpeg` into standard RGB
     JPEGs before compositing in macOS JXA.

### Phase 2: Full Visual, Motion & Audio Audit

1. **Visual Contact Sheets**: Generate clean grid contact sheets of all video
   mid-frames and selected phone photos (avoid FFmpeg `drawtext` since many
   macOS builds omit `libfreetype`; rely on deterministic grid indexing) and
   inspect via `read_file`.
2. **Motion & Stability Strips**: For every candidate clip, render `0.5s-1.0s`
   frame strips across its duration and inspect via `read_file` to select
   steady, shadow-free trim windows.
3. **Audio Mining & Ear-Check Reels**:
   - Run `ffmpeg volumedetect` across all clips to locate active audio.
   - Stitch short snippets of active clips into ear-check MP3 reels and listen
     via `read_file` to pick genuine highlight voices & live street soundscapes
     while flagging chatter/noise to mute.

### Phase 3: Director's Cut Blueprint (`01:30 - 03:30` Sweet Spot)

Structure a cohesive 3-act narrative arc with generated turnkey SFX & light-leak
assets:

- Generate bundled tactile SFX & 24-frame golden film light-leak overlays once
  per project:
  - `python3 scripts/generate_sfx.py <scratch>/sfx`
  - `osascript -l JavaScript scripts/generate_lightleak.js <scratch>/lightleak_720 1.0`
- **Cold Open (`2.4s`)**: 4-flash viewfinder shutter hook (4 highlight clips or
  photos, 2-frame white flashes + subtle HUD + shutter clicks) dropping with a
  cinema sub-bass hit into Act I.
- **Main Cinema Title (`4.5-5.0s`)**: Animated serif title (`Songti SC` for
  Chinese / `Georgia` for English), small uppercase location/date kicker,
  expanding thin gold diamond rule, subtle dark scrim behind text only.
- **Animated Route & Time Tracker (Top-Left)**: 4-5 story stops (`HH:MM` +
  landmark title + bilingual subtitle + animated gold progress dot/line) sliding
  cleanly across acts.
- **Kinetic Photo Diptychs & Triptychs**: Combine curated photos in 2-panel
  (`gap=8px`@720p / `24px`@4K) or 3-panel frames with staggered reveals, gentle
  Ken Burns drift (`1.00 <-> 1.05`), soft `-11.5 dB` shutter clicks, and clean
  bottom-left panel captions.
- **2-3 Cultural / Landmark Spotlight Callouts**:
  - Play `1.1-2.0s` of live motion, then freeze cleanly on a peak frame.
  - Dim outer frame while spotlighting the subject inside a rounded bright
    cutout with thin gold corner brackets, leader line to a concise title card,
    and a bottom story pill.
  - **Fact & Coordinate Discipline**: Verify every historical date, name, and
    fact via `search_web`, and verify spotlight cutout coordinates on a **10x10
    grid overlay** before rendering.
- **Act Transitions**: 24-frame golden film light-leak (`blend=all_mode=screen`
  in `format=gbrp`) + soft whoosh SFX + `2.4s` cosine music crossfade.
- **Viewfinder Shutter Snaps**: 1-2 crisp 2-frame flash + HUD + `-4.2 dB`
  shutter clicks on peak scenic moments.
- **Cinema End Card**: Fade gracefully onto the music track's **exact final
  resolved chord** (back-calculate audio start offset so the phrase resolves
  naturally), crediting exact music title, artist, and license.

### Phase 4: Fast 720p Preview & Pure-Stdlib Stereo Audio Mix

Read [references/pipeline-specs.md](./references/pipeline-specs.md) for exact
FFmpeg flags, color grades, JXA drawing patterns, and audio recipes.

1. **Graphics (`SCALE = 1.0`)**: Render all transparent PNG overlays/sequences at
   `1280x720` via macOS JXA (`osascript -l JavaScript` + AppKit).
2. **720p Segmented Render**: Render each segment from proxies + photos at
   `29.97fps` (`30000/1001`) with `stitchable=1` and per-segment packet-count
   checks; save `timeline_manifest.json` as the single source of truth.
3. **Music & Audio Mix**:
   - Select warm, melodic **royalty-free / CC BY** instrumental music fitting
     the destination's atmosphere (avoid harsh EDM unless requested; avoid
     reusing tracks across episodes of the same trip).
   - Mix `48 kHz` stereo audio using pure Python stdlib (`array('f')`, `struct`,
     `wave`, `math.cos` smoothstep — no `numpy`).
   - Loudnorm BGM (`-18.5 LUFS`), candid voices (`-15.5 LUFS` with
     `highpass=110,lowpass=11000,afftdn`), and live street performances
     (`-15.0 LUFS`).
   - Smooth cosine ducking: `-10 to -12 dB` under real voices, `-15 dB` for
     bells/buskers, and **`-26 dB` full takeover** for live bands/music.
   - Soft-clip limit `< -1.0 dBFS`, encode AAC `256k`, and **ear-check 3
     rendered MP3 QC clips** (`read_file`) before sharing the preview.
4. **Visual QC & Preview Export**: Build a multi-segment visual QC contact
   strip, inspect via `read_file` for typos, misaligned callouts, shadows, or
   crops, fix issues, then deliver the 720p preview for review.

### Phase 5: User Review & Precision Revision Loop

- Share the 720p preview with a brief breakdown of preserved real voices,
  soundtrack choices, and spotlight cards, and invite edits.
- **Cache Invalidation Rule**: Segment renders cache by matching packet count.
  Whenever a revision changes trims, crops, or photos without changing duration,
  **delete (`rm -f`) that cached segment `.mp4`** before re-rendering.
- Re-check edited frames and modified audio before re-exporting or upgrading to
  4K.

### Phase 6: Frame-Locked Native 4K UHD Master & Publishing Pack

1. **Native 4K Render**:
   - Re-render JXA graphics and light-leak frames at `SCALE = 3.0`
     (`3840x2160`).
   - Swap proxies for native 4K source masters, `gap=24` (`pw_dip=1908`,
     `pw_tri=1263/1266/1263`), Ken Burns `1.12x` overscan (never `2x`),
     `libx264 -crf 15 -preset fast -colorspace bt709`, 3 parallel workers.
   - **Strict Frame Lock**: Assert `4K total_frames == 720p approved
     total_frames` so the approved master audio muxes with zero sync drift.
   - Losslessly concat video, mux AAC 256k audio with `-movflags +faststart`,
     run full zero-error decode verification (`ffmpeg -v error -i final_4k.mp4
     -f null -`), and inspect a 6-frame 4K visual spotcheck strip.
2. **Pure Single-Photo 4K Cover(s) (1-2 Options)**:
   - Use [references/bilibili-cover-template.js](./references/bilibili-cover-template.js)
     for clean, high-CTR cinema covers:
     - Single untouched 4K photograph (straightened, glare-free, subject
       unobstructed).
     - Bold modern typography (`PingFangSC-Semibold` / `AvenirNext-DemiBold`),
       crisp white headline + ONE warm-gold hero highlight
       (`rgb(0.99, 0.85, 0.46)`), dark translucent scrim ONLY behind text,
       frosted gold-bar badge, and a sleek 3-stop golden route line.
     - **Mandatory Centered 4:3 Safe-Zone QC**: Keep all text, badges, route
       dots, AND the full hero subject inside `x=160..1120` (`4K: x=480..3360`).
       Render and inspect a cyan 4:3 overlay check before exporting.
3. **Publishing Package**:
   - Export to the user's target folder: 4K `.mp4`, 4K `.jpg` cover(s), and
     `<Episode>_Timecodes.md`.
   - Provide 3 high-CTR title options, copy-paste chapter timestamps
     (`00:00 ...`), exact CC BY music attribution block, 8-10 curated tags, and
     platform publishing tips.

---

## Bundled Scripts & References

- [scripts/generate_sfx.py](./scripts/generate_sfx.py) — Zero-dependency Python
  stdlib generator for tactile shutter clicks, cinema sub-bass hit, and soft
  transition whoosh WAVs (`48 kHz` stereo).
- [scripts/generate_lightleak.js](./scripts/generate_lightleak.js) — Built-in
  macOS JXA generator for 24-frame warm golden film light-leak overlays at 720p
  (`1.0`) or 4K (`3.0`).
- [references/pipeline-specs.md](./references/pipeline-specs.md) — Exact FFmpeg
  720p/4K encoding flags, color grades, Ken Burns `1.12x` math, `format=gbrp`
  light-leak fix, pure-stdlib stereo audio mixer & ducking parameters, JXA
  conventions, and platform gotchas.
- [references/bilibili-cover-template.js](./references/bilibili-cover-template.js)
  — Ready-to-run parameterized macOS JXA 4K single-photo cover generator
  implementing both `bottom-scrim` and `left-sky` layouts pre-calibrated to the
  universal 16:9 + centered 4:3 safe zone, plus the cyan QC check command.

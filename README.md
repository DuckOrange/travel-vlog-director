# Travel Vlog Director — Antigravity Skill

An open, shareable Antigravity Skill for turning raw travel footage (DJI Pocket / GoPro / mirrorless / smartphone videos & photos) into cinematic, authentic **native 4K UHD travel vlogs** with stereo voice/ambience mixing and **16:9 + 4:3-safe 4K covers** — powered entirely by macOS built-in tools + FFmpeg (no paid NLE or Python pip packages required).

一款可直接分享、开箱即用的 Antigravity 通用旅行 Vlog 导演剪辑 Skill：把运动相机/微单素材与手机照片，通过**两阶段「720p 快速审片 → 逐帧锁定的原生 4K UHD 导出」**管线，自动打造成有真实原声、有电影质感、带 4:3 安全区 4K 封面的平台级旅行短片。

---

## Highlights / 核心亮点

- **Zero Destructive Writes / 原始素材绝对只读**：绝不改动相机 SD 卡或手机文件，只在临时目录处理并导出成品到指定文件夹。
- **Authentic Real Sound First / 真实原声与现场感优先**：自动扫描全天音轨挖掘有趣对话与街头现场演奏（遇到现场乐队 BGM 自动 `-26 dB` 让位），拒绝僵硬 AI 读课文式旁白。
- **Camera-Stability & Framing Audit / 自动防抖与构图强审**：先做逐段运镜抽帧审查，切掉突然偏转、低头抖动与地面人影。
- **Director's Cut Language / 导演级视听语言**：4 闪快门冷开场、电影主标题、动态时间轴进度条、照片双/三联画微变焦、经联网核实与 10×10 网格校准的名画/地标定格科普卡、24 帧暖金胶片光斑转场、精准卡在音乐解决和弦上的片尾。
- **Turnkey Built-in Assets / 自带零依赖音效与光斑生成器**：内置纯 Python 标准库音效脚本与 macOS JXA 暖金胶片光斑脚本，拿到就能跑。
- **Universal 4K Cover Standard / 16:9 + 4:3 安全区纯单图 4K 封面**：支持 B 站（完美适配移动端 4:3 推荐封面不裁字、不裁主建筑）、YouTube 与小红书。

---

## Prerequisites / 环境要求

- **macOS** (uses built-in `osascript` / JXA AppKit for crisp vector typography & covers)
- **FFmpeg & FFprobe** (`brew install ffmpeg`)
- **Python 3** (standard library only — zero `pip install` needed)
- **Optional**: Android Platform Tools (`brew install android-platform-tools`) if you want to pull photos directly from an Android phone via USB debugging (`adb`)

---

## Installation / 安装方式

Clone directly into one of Antigravity's skill discovery directories (or copy the folder manually):

- **Global (recommended — works in every workspace / 全局生效，推荐)**:
  ```bash
  git clone https://github.com/DuckOrange/travel-vlog-director.git ~/.gemini/config/skills/travel-vlog-director
  ```
- **Project-local (only for one workspace / 仅当前项目生效)**:
  ```bash
  git clone https://github.com/DuckOrange/travel-vlog-director.git .agents/skills/travel-vlog-director
  ```

Folder layout:
```text
travel-vlog-director/
├── SKILL.md                             # Main Antigravity skill instructions
├── README.md                            # This guide
├── scripts/
│   ├── generate_sfx.py                  # Pure-stdlib 48 kHz stereo SFX generator
│   └── generate_lightleak.js            # macOS JXA 24-frame golden light-leak generator
└── references/
    ├── pipeline-specs.md                # FFmpeg 720p→4K, audio mix & macOS gotchas
    └── bilibili-cover-template.js       # 4K single-photo 16:9 + 4:3-safe cover generator
```

---

## Example Prompts / 使用示例

- *"帮我剪 11 月 14 号在海牙拍的素材，结合手机里的照片做成 2 分钟左右的旅行 vlog，尽量保留有趣的原声，导出到 `~/Movies/EuropeTrip`，顺便做两张 B 站 4K 封面和标题。"*
- *"Edit today's Kyoto footage from this folder together with the photos in `./phone_photos` into a 2-minute cinematic 4K travel short with authentic street audio and a YouTube 4K thumbnail."*
- *"给刚导出的 4K 视频重新做一张纯单图封面，确保 B 站 4:3 推荐封面不会裁掉标题和地标。"*

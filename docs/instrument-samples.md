# 音乐世界乐器采样署名与许可（Instrument Sample Credits）

本项目的「卡布的小电子琴」音乐世界使用完全离线部署的原声采样（经 `ffmpeg` 裁剪尾音、响度统一与 MP3 编码，存放于 `src/assets/piano/` 与 `src/assets/instruments/`）。本文档记录本次升级替换的大钢琴与木吉他开放许可采样来源；小提琴与尤克里里沿用项目原有离线采样。

## Grand Piano（大钢琴）

- **路径**：`src/assets/piano/{C3,Ds3,Fs3,A3,C4,Ds4,Fs4,A4,C5}.mp3`（9 组小三度立体声锚点）
- **来源**：[MusyngKite Soundfont (`acoustic_grand_piano`)](https://github.com/gleitz/midi-js-soundfonts/tree/gh-pages/MusyngKite/acoustic_grand_piano-mp3)，源自 **Musyng Kite** 开放 SoundFont，经 [gleitz/midi-js-soundfonts](https://github.com/gleitz/midi-js-soundfonts) 预渲染分发
- **许可证**：[CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- **处理**：去除前导静音、3.05s 自然延音与平滑 `qsin` 尾音淡出、230 Hz 琴板木质温暖微调（+1.5 dB）、3.2 kHz 上中频柔化（-1.2 dB）与 8.5 kHz 自然滚降、柔和立体声室内微反射（9 ms / 14 ms）、-2.5 dBFS 峰值对齐，编码为 44.1 kHz 立体声 VBR MP3（`libmp3lame -q:a 4`）

## Acoustic Steel Guitar（木吉他）

- **路径**：`src/assets/instruments/guitar/{C3,Ds3,Fs3,A3,C4,Ds4,Fs4,A4,C5}.mp3`（9 组小三度立体声锚点）
- **来源**：[FluidR3_GM Soundfont (`acoustic_guitar_steel`)](https://github.com/gleitz/midi-js-soundfonts/tree/gh-pages/FluidR3_GM/acoustic_guitar_steel-mp3)，源自 **Frank Wen** 的 `FluidR3_GM.sf2`，经 [gleitz/midi-js-soundfonts](https://github.com/gleitz/midi-js-soundfonts) 预渲染分发
- **许可证**：[CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/us/)
- **处理**：3.1s 自然余韵与平滑淡出、160 Hz 琴体木质共鸣微调、2.8 kHz 拨片刺耳频段柔化、8.5 kHz 以上自然衰减、从原单声道/双单声道 SoundFont 采样加入柔和立体声琴箱微反射（11 ms / 17 ms），-3.0 dBFS 峰值对齐，编码为 44.1 kHz 立体声 VBR MP3（`libmp3lame -q:a 4`）

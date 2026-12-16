# 回车之后 · Return Light

64 小节，88 BPM，44.1 kHz 立体声。公开工具已包含完整曲目，运行年报无需安装音频依赖。

只有重新编曲才需要 Python、NumPy、SciPy、FFmpeg 和钢琴采样。按 [sources.json](sources.json) 的文件名从 [Salamander Grand Piano V3](https://github.com/sfzinstruments/SalamanderGrandPiano/tree/master/Samples) 获取 40 个 FLAC，核对 SHA-256，放在自行建立的 `piano/` 中。在当前目录执行以下命令。

```sh
python3 compose.py --samples piano --out return-light.wav
ffmpeg -i return-light.wav -map_metadata -1 -c:a libmp3lame -compression_level 0 -b:a 320k -ar 44100 -write_xing 1 -metadata title=回车之后 -metadata "artist=Agent Rewind" -metadata album=光轨 return-light.mp3
```

钢琴采样由 Alexander Holm 录制，采用 [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)。制作时使用不同力度层，做了音高调整、剪辑、声像处理、混响与混音。合成器和打击乐由脚本生成。详见[配乐署名](../assets/MUSIC.txt)。

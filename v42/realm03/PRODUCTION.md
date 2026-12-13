# 凌哥的世界 · 混合电影制作
2026-12-14 170 秒，21 个镜头：原版 42 秒，图生视频 128 秒。
- films/日期.json：唯一的影片时间轴，所有新镜头有固定 ID、时长、参考图提示和动作提示。
- scenes/pit.html、air.html、game.html：直接复用已有原引擎，不能用 AI 重画冒充真实作品。
- frames/日期/ID.jpg：经人工审核的首帧。以用户提供的无眼镜凌哥参考图为准，真人微缩比例，不得随意变脸。
- clips/日期/ID.mp4：经过审核的生成视频。前台自动读取该路径，或从“素材”临时导入同名 MP4。素材不足时不允许正式导出。
- legacy-realtime.html：旧版保留，不再用于缺失镜头替补。

## 本地生成（先试一段，禁止无授权自动扣费）
需要 Python 3、FFmpeg、ffprobe 和已开通的方舟图片与视频模型。模型 ID 在控制台确认，不把 API Key 写入仓库或前端。
```sh
cd v42/realm03
python3 produce.py
# 在终端或安全环境变量中配置 ARK_API_KEY / ARK_IMAGE_MODEL / ARK_VIDEO_MODEL
python3 produce.py --reference /path/to/ling-reference.png --shot holo-entry --generate --frames-only
# 先检查 frames/2026-12-14/holo-entry.jpg：无眼镜、脸型一致、无畸形、镜头匹配
python3 produce.py --shot holo-entry --generate --approve-frames
```
默认每次最多处理一个镜头。生成失败保留任务 ID，避免重复扣费；需要再次提交时先核对控制台。所有镜头合格后，可提交 clips 文件至仓库或本地批量导入。若模型拒绝 Base64、时长或画质参数，按开通模型的接口说明调整，不自动重试付费生成。

## 后期
页面逐帧输出 1080p H.264 MP4；当前无声，可选择保留旁白字幕。网页实时 TTS 不等于成片音轨。已有独立配音文件时使用 FFmpeg 合并：
```sh
ffmpeg -i LingDaily-2026-12-14.mp4 -i narration.wav -map 0:v -map 1:a -c:v copy -c:a aac -af apad -shortest -movflags +faststart LingDaily-final.mp4
```
生成素材必须标示为艺术演绎，不把示意点击或演讲说成真实拍摄，不虚构平台发布记录。当前平台发布、首次使用 GPT-6.3 来自用户自述。

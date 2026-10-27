# VPU (Hardware Video Codec) Application Note

## Introduction

This application note describes the hardware video and JPEG codecs of the
MR-NavQ95. The VPU is part of
the i.MX&nbsp;95 itself, so the capabilities and most figures also apply to other
i.MX&nbsp;95 boards running a similar software stack.

It gives the measured performance (throughput, real-time playback, several
streams at once, transcoding, latency) and the GStreamer pipelines used for the
measurements.

## Results at a glance

| Question | Measured on MR-NavQ95 |
|---|---|
| Single-stream decode, maximum speed | H.264: ~360 fps at 1080p, ~116 fps at 2160p. HEVC: ~320 / ~103 fps |
| Single-stream encode, maximum speed | H.264: ~300 fps at 1080p, ~86 fps at 2160p. HEVC: ~293 / ~83 fps |
| Decoders playing in real time with no late frames | 8 x 1080p30 (H.264 or HEVC), 3 x 2160p30 (H.264), 1 x 2160p60 (HEVC) |
| Encoder latency per frame | ~6 ms at 1080p, ~20 ms at 2160p30 |
| Decoder latency per frame, stream without B-frames | ~3.2 ms (H.264) / ~3.5 ms (HEVC) at 1080p30, ~9-10 ms at 2160p30 |
| Decoder latency per frame, stream with B-frames | ~69 ms average at 1080p30, caused by frame reordering |
| CPU load of one real-time 1080p30 decode | ~3 % of one CPU core |
| JPEG encode / decode | ~162 Mpix/s (78 fps at 1080p) / ~330 Mpix/s (159 fps at 1080p) |

"2160p" is 3840x2160 (4K UHD), "1080p" is 1920x1080.

---

## Capabilities

| Feature | i.MX 95 VPU (Chips&Media Wave6) |
|---|---|
| Codecs (decode and encode) | H.264 Baseline, Constrained Baseline, Main, High up to Level 5.2; HEVC Main up to Level 5.1 |
| Not supported | VP8, VP9, MPEG-2, MPEG-4, VC-1; 10-bit decoding (HEVC Main10, H.264 High10) |
| Total capacity | 4K at 60 fps, shared by all decoders and encoders; up to 32 instances |
| Resolution | decoder 64x64 to 4096x4096, encoder 256x128 to 4096x4096 |
| Decoder output | NV12, I420, NV21; downscaling during decode, down to 1/8 |
| Encoder input | NV12 (native), I420, NV21, P010 (10-bit), YUV 4:2:2 (Y42B, NV16, YUY2), YUV 4:4:4 (NV24), RGB (RGBA, BGRx) |
| Encoder features | CBR, VBR, fixed QP, GOP size, profile/level, slices, intra refresh, crop, flip, rotate |
| Encoder limits | no B-frames, no interlaced video, no long-term reference frames |
| JPEG (separate mxc-jpeg block) | JPEG and Motion JPEG, YUV / RGB / grayscale, encoder up to 8192x8192, up to 4 streams |

B-frames: the encoder never produces B-frames, so each input frame gives one
output frame, in order. The decoder does support B-frames, but it has to reorder
them, and that raises decode latency from ~3 ms to ~69 ms at 1080p30. Streams
encoded by this VPU are therefore always low-latency to decode.

| GStreamer element | V4L2 device name |
|---|---|
| `v4l2h264dec`, `v4l2h265dec` | `C&M Wave6 VPU decoder` |
| `v4l2h264enc`, `v4l2h265enc` | `C&M Wave6 VPU encoder` |
| `v4l2jpegdec`, `v4l2jpegenc` | `mxc-jpeg-dec`, `mxc-jpeg-enc` |

The `/dev/videoN` numbers change between boots; the elements find their device
automatically.

---

## Usage

All pipelines below were run on MR-NavQ95 for this note; only the file names
have been changed. Three elements are there only for the measurement and can be
removed in production pipelines:

- `identity eos-after=300` stops the pipeline after 300 frames (10 s at 30 fps).
- `identity name=lat_in sync=true` releases each frame at the real frame rate
  (like a live camera) and is where the latency measurement starts.
- `fakesink name=sink` discards the output: `sync=false` runs as fast as
  possible, `sync=true` plays at the real frame rate.

### Decode

```bash
# H.264, maximum throughput (use sync=true for real-time playback)
gst-launch-1.0 filesrc location=video_h264.mp4 ! qtdemux ! h264parse ! identity eos-after=300 ! \
    v4l2h264dec ! fakesink name=sink sync=false

# HEVC, maximum throughput
gst-launch-1.0 filesrc location=video_h265.mp4 ! qtdemux ! h265parse ! identity eos-after=300 ! \
    v4l2h265dec ! fakesink name=sink sync=false

# Output to system memory (format=NV12, I420 or NV21)
gst-launch-1.0 filesrc location=video_h265.mp4 ! qtdemux ! h265parse ! identity eos-after=300 ! \
    v4l2h265dec ! video/x-raw,format=NV12 ! fakesink name=sink sync=false

# Downscaling in the VPU while decoding
gst-launch-1.0 filesrc location=video_h264.mp4 ! qtdemux ! h264parse ! identity eos-after=300 ! \
    v4l2h264dec ! "video/x-raw(memory:DMABuf),width=960,height=540" ! fakesink name=sink sync=false

# Latency, reordering disabled (only for streams without B-frames)
gst-launch-1.0 filesrc location=video_h264.mp4 ! qtdemux ! h264parse ! identity eos-after=300 ! \
    identity name=lat_in sync=true ! \
    v4l2h264dec extra-controls="decode,display_delay_enable=1,display_delay=0" ! fakesink name=sink sync=false
```

### Encode

The test application fed the encoders raw frames from memory through `appsrc`,
with caps `video/x-raw,format=NV12,width=1920,height=1080,framerate=30/1`. In a
production pipeline, `appsrc` is replaced by the raw video source, for example a
camera. The lines below are pipeline descriptions, not complete commands.

```
appsrc name=src ! v4l2h264enc extra-controls="encode,video_bitrate_mode=1,video_bitrate=8000000,video_gop_size=30" ! \
    video/x-h264,profile=high ! h264parse ! fakesink name=sink sync=false

appsrc name=src ! v4l2h265enc extra-controls="encode,video_bitrate_mode=1,video_bitrate=8000000,video_gop_size=30" ! \
    video/x-h265,profile=main ! h265parse ! fakesink name=sink sync=false
```

Encoder settings go in `extra-controls="encode,..."`. The profile goes in the
caps after the encoder: `video/x-h264,profile=constrained-baseline`, `main` or
`high`; a level can be added, e.g. `level=(string)5.1`. Settings used in the
tests (each combined with `video_bitrate=8000000,video_gop_size=30`):

| Setting | `extra-controls` |
|---|---|
| CBR / VBR | `video_bitrate_mode=1` (CBR) / `video_bitrate_mode=0` (VBR), `video_bitrate=<bits/s>` |
| Key frame interval | `video_gop_size=<frames>` (`1` = every frame is a key frame) |
| Fixed QP, H.264 | `frame_level_rate_control_enable=0,h264_i_frame_qp_value=27,h264_p_frame_qp_value=27` |
| Fixed QP, HEVC | `frame_level_rate_control_enable=0,hevc_i_frame_qp_value=27,hevc_p_frame_qp_value=27` |
| CAVLC entropy coding (H.264) | `h264_entropy_mode=0` |
| 8x8 transform off (H.264) | `h264_8x8_transform_enable=0` |
| Multiple slices | `slice_partitioning_method=1,number_of_mbs_in_a_slice=510` |
| Cyclic intra refresh, no periodic key frame | `video_gop_size=0,intra_refresh_period=30` |
| Macroblock-level rate control off | `h264_mb_level_rate_control=0` |
| Deblocking filter off | `h264_loop_filter_mode=1` (H.264), `hevc_loop_filter=0` (HEVC) |
| Rotate / flip the input | `rotate=90` (or `180`, `270`), `horizontal_flip=1`, `vertical_flip=1` |

### Transcode and re-encode to a file

```bash
# Transcode H.264 -> HEVC; the decoder passes its frames to the encoder without a copy (DMABuf)
gst-launch-1.0 filesrc location=video_h264.mp4 ! qtdemux ! h264parse ! identity eos-after=300 ! v4l2h264dec ! \
    v4l2h265enc extra-controls="encode,video_bitrate=8000000,video_gop_size=30" ! h265parse ! fakesink name=sink sync=false

# Re-encode to a file (used to make the HEVC test streams), then wrap it in MP4 without re-encoding
gst-launch-1.0 -q filesrc location=video_h264.mp4 ! qtdemux ! h264parse ! v4l2h264dec ! \
    v4l2h265enc extra-controls=encode,video_bitrate=8000000,video_gop_size=30 ! h265parse ! filesink location=out.h265
ffmpeg -r 30 -i out.h265 -c copy -f mp4 out.mp4
```

Wrap raw `.h264` / `.h265` files in MP4 before use: in a raw stream only the
first frame carries a presentation timestamp. Use ffmpeg for this (`qtmux` fed
with a raw stream wrote an empty file), and put `-r <fps>` before `-i` (VPU-encoded
2160p60 streams signal 59 fps internally).

### Several streams at once

One branch per stream, each with its own `queue`:

```bash
gst-launch-1.0 \
    filesrc location=video_h264.mp4 ! qtdemux ! h264parse ! identity eos-after=300 ! queue ! v4l2h264dec ! fakesink name=sink0 sync=true \
    filesrc location=video_h264.mp4 ! qtdemux ! h264parse ! identity eos-after=300 ! queue ! v4l2h264dec ! fakesink name=sink1 sync=true
```

### JPEG

```bash
# Raw NV12 frames to Motion JPEG (used to make the JPEG test stream); the encoder only accepts colorimetry=1:4:7:1
gst-launch-1.0 -q filesrc location=frames.nv12 ! \
    rawvideoparse format=nv12 width=1920 height=1080 framerate=30/1 colorimetry=1:4:7:1 ! \
    v4l2jpegenc extra-controls=encode,compression_quality=75 ! filesink location=video.mjpeg

# Decode Motion JPEG
gst-launch-1.0 filesrc location=video.mjpeg ! image/jpeg,framerate=30/1 ! jpegparse ! identity eos-after=300 ! \
    v4l2jpegdec ! fakesink name=sink sync=false
```

---

## Measured performance

### Test setup

| Item | Value |
|---|---|
| Board / software | MR-NavQ95 (6 x Cortex-A55, 16 GB RAM), Ubuntu 24.04.5, Linux 6.18.37-2.1.0, GStreamer 1.28.1, VPU firmware 4.0.1 |
| Test content | Big Buck Bunny, 1080p and 2160p, 30 and 60 fps; 10 s per case, 201 cases, all passed |
| Decoder inputs (MP4) | original clip: H.264 High with B-frames; VPU re-encoded: H.264 High and HEVC Main without B-frames, CBR 8 / 12 / 25 / 40 Mbps for 1080p30 / 1080p60 / 2160p30 / 2160p60 |
| Encoder input | raw NV12 frames from memory |
| CPU % | 100 % = one fully used core (of 6); for encoders it includes the application feeding the frames |

A real-time frame counts as late if it reaches the sink more than one frame
interval after it was due.

### Decoder, single stream

Maximum throughput (fps):

| Stream | 1080p30 | 1080p60 | 2160p30 | 2160p60 |
|---|---|---|---|---|
| H.264, no B-frames (VPU re-encoded) | 361.5 | 366.1 | 116.3 | 117.9 |
| H.264, with B-frames (original clip) | 301.1 (1) | 314.9 | 98.0 | 82.6 (1) |
| HEVC (VPU re-encoded) | 319.7 | 326.3 | 103.0 | 101.4 |

(1) Repeated runs gave 301-318 fps and 83-97 fps; the VPU hardware rate
reported by the driver did not change between runs.

Output format and downscaling (fps; H.264 = original clip with B-frames):

| Decoder output | H.264 1080p | H.264 2160p | HEVC 1080p | HEVC 2160p |
|---|---|---|---|---|
| System memory, NV12 / I420 / NV21 | 317.5-318.1 | 97.5-98.0 | 322.5-322.8 | 102.8-103.1 |
| Downscaled to 960x540 / 480x270 (2160p also to 1920x1080) | 317.0 | 97.6-97.9 | 320.8-322.2 | 102.7-103.1 |

Neither system-memory output nor downscaling slows the decoder. The test did
not read the pixels, so any CPU processing of the frames is not included.

Real-time playback, single stream: 0 late frames at 1080p30, 1080p60, 2160p30
and 2160p60, for both H.264 (with B-frames) and HEVC, using 2.6-6.1 % CPU.

### Encoder, single stream

Maximum throughput, NV12 input, CBR (fps):

| Resolution | Target bitrate | H.264 High | HEVC Main |
|---|---|---|---|
| 720p30 | 4 Mbps | 573.6 | 553.6 |
| 1080p30 | 8 Mbps | 299.9 | 293.4 |
| 1080p60 | 12 Mbps | 300.2 | 293.8 |
| 2160p30 | 25 Mbps | 85.8 | 83.3 |
| 2160p60 | 40 Mbps | 85.5 | 83.2 |

Delivered bitrate at 1080p30 (kbps):

| Target | CBR H.264 | CBR HEVC | VBR H.264 | VBR HEVC |
|---|---|---|---|---|
| 2 Mbps | 1962 | 1989 | 2002 | 2020 |
| 4 Mbps | 3841 | 3803 | 3996 | 3936 |
| 8 Mbps | 5938 | 4874 | 6028 | 4857 |
| 16 Mbps | 6382 | 5047 | 6349 | 5021 |

| Fixed QP (1080p30) | 22 | 27 | 32 | 37 |
|---|---|---|---|---|
| H.264 kbps | 1756 | 1035 | 643 | 398 |
| HEVC kbps | 1538 | 885 | 519 | 307 |

At 2160p30, CBR targets of 10 / 25 / 50 Mbps delivered 9.5 / 17.0 / 18.0 Mbps
(H.264) and 9.5 / 13.6 / 13.9 Mbps (HEVC). With this content the bitrate
stopped rising at about 6 Mbps (H.264) / 5 Mbps (HEVC) at 1080p30 and
18 / 14 Mbps at 2160p30. The cause was not investigated, so the bitrate should be
checked with the target content. Rate-control settings barely change the speed (293-325 fps
at 1080p).

Other settings, 1080p30, 8 Mbps target:

| Setting | H.264 kbps | H.264 fps | HEVC kbps | HEVC fps |
|---|---|---|---|---|
| Reference: GOP 30, H.264 High / HEVC Main | 5938 | 300 | 4874 | 293 |
| GOP 1 (every frame is a key frame) | 8034 | 341 | 8034 | 307 |
| GOP 10 | 7865 | 303 | 7658 | 295 |
| GOP 60 | 5177 | 300 | 4026 | 295 |
| GOP 300 | 4719 | 310 | 3559 | 301 |
| Constrained Baseline profile | 6368 | 297 | - | - |
| Main profile | 6045 | 298 | - | - |
| High profile, CAVLC | 6421 | 293 | - | - |
| High profile, 8x8 transform off | 6045 | 298 | - | - |
| 510 macroblocks per slice | 6096 | 286 | 4874 (2) | 294 |
| Intra refresh over 30 frames | 6425 | 308 | 5687 | 302 |
| Macroblock-level rate control off | 5938 | 299 | 4868 | 294 |
| Deblocking filter off | 5940 | 299 | 4989 | 294 |

(2) Same as the reference; the setting had no measurable effect on HEVC.

Input pixel format, 1080p30 (fps):

| Input format | H.264 | HEVC |
|---|---|---|
| NV12 | 299.8 | 292.8 |
| I420, NV21, Y42B, NV16, YUY2, NV24 | 249.9-255.8 | 247.9-252.4 |
| BGRx, RGBA | 241.7-242.7 | 239.5-239.6 |
| P010_10LE (10-bit) | 251.8 | 249.9 |

NV12 is the fastest input format; use it when the source can produce it.
Rotating (90/180/270) or flipping the input costs at most 2 % (294-299 fps
H.264, 293-294 fps HEVC).

### JPEG

| | 720p | 1080p | 2160p |
|---|---|---|---|
| Encode, quality 75, NV12 input | 176.5 fps | 78.3 fps | 19.8 fps |
| Decode, quality 75 stream | - | 158.8 fps | 40.1 fps |

- Encode runs at about 162 Mpix/s and decode at about 330 Mpix/s, whatever the resolution.
- The quality setting (50-100) does not change encode speed. Average 1080p image
  size: ~75 / 101 / 174 / 493 kB at quality 50 / 75 / 90 / 100.
- Decoding to system memory (NV12) is as fast as DMABuf output. With YUY2 input
  the encoder ran at 91.3 fps at 1080p.

### Several streams at once

All instances share the VPU, so the total throughput stays the same however
many streams there are (tested up to 16).

Concurrent decoders, maximum throughput:

| Stream | Streams | fps per stream | Total fps |
|---|---|---|---|
| H.264 no B-frames, 1080p | 1 / 2 / 4 / 8 / 16 | 361.7 / 179.1 / 89.7 / 44.7 / 22.3 | 356.7-361.7 |
| HEVC, 1080p | 4 / 8 / 16 | 80.0 / 40.1 / 20.0 | 319.7-320.6 |
| H.264 no B-frames, 2160p | 1 / 2 / 3 | 116.2 / 58.0 / 38.6 | 115.8-116.2 |
| HEVC, 2160p | 1 / 2 | 103.9 / 51.8 | 103.7-103.9 |

Concurrent decoders, real-time playback:

| Stream | 0 late frames with | Fails with | CPU % |
|---|---|---|---|
| H.264 1080p30 | 1, 2, 4, 8 streams | 16 streams (22 fps each) | 22 % with 8 streams |
| HEVC 1080p30 | 4, 8 streams | 16 streams (20 fps each) | 22 % with 8 streams |
| H.264 2160p30 | 1, 2, 3 streams (more not tested) | - | 12 % with 3 streams |
| HEVC 2160p60 | 1 stream | 2 streams (52 fps each) | 7 % with 1 stream |

Concurrent encoders, maximum throughput:

| Stream | Streams | fps per stream | Total fps |
|---|---|---|---|
| H.264 1080p30, CBR 8 Mbps | 1 / 2 / 4 / 8 | 297.6 / 157.1 / 78.1 / 39.2 | 297.6-314.2 |
| HEVC 1080p30, CBR 8 Mbps | 4 / 8 | 76.5 / 38.2 | 305.2-306.1 |
| HEVC 2160p30, CBR 25 Mbps | 1 / 2 | 83.2 / 42.4 | 83.2-84.8 |

Decoder and encoder together:

| Case | fps |
|---|---|
| 2160p30 H.264 decode + independent 2160p30 HEVC encode | 49 each (both faster than real time) |
| Transcode H.264 -> HEVC, 1080p30, 8 Mbps | 157.7 |
| Transcode H.264 -> HEVC, 1080p60, 12 Mbps | 156.6 |
| Transcode H.264 -> HEVC, 2160p30, 25 Mbps | 45.7 |
| Transcode HEVC -> H.264, 2160p30, 25 Mbps | 47.5 |
| Transcode H.264 -> H.264, 2160p60, 40 Mbps | 46.2 (not real time) |

### Memory and start-up time

- VPU memory per instance: ~40 MB at 1080p (54 MB for an H.264 stream with
  B-frames), 103-146 MB at 2160p (199 MB with B-frames), 17-18 MB for a 720p encoder.
- Time to the first output frame: ~40 ms for a 1080p decoder, 60-65 ms at 2160p
  (110-150 ms for a stream with B-frames); ~60 ms for a 1080p encoder, ~90 ms at 2160p.

---

## Sizing guide

Decoders and encoders share the VPU's time. To check whether a set of streams
fits, multiply each stream's frame rate by its VPU time per frame and add the
results. The total must stay below 1000 ms per second, with some margin.

| VPU time per frame | 720p | 1080p | 2160p |
|---|---|---|---|
| H.264 decoder, stream without B-frames | - | 2.8 ms | 8.6 ms |
| H.264 decoder, stream with B-frames | - | 3.1-3.3 ms | 10.2 ms |
| HEVC decoder | - | 3.1 ms | 9.7 ms |
| H.264 encoder | 1.7 ms | 3.3 ms | 11.7 ms |
| HEVC encoder | 1.8 ms | 3.4 ms | 12.0 ms |

Example: 4 cameras encoded as H.264 1080p30 (4 x 30 x 3.3 = 396 ms) plus one HEVC
2160p30 decode (30 x 9.7 = 291 ms) adds up to 687 ms, so it fits. The rule
matches every real-time result above: for example 8 x H.264 1080p30 decode is
672 ms (passes) and 16 streams is 1344 ms (fails). Decode time depends on the
stream, so measure with the target content when close to the limit.

---

## Latency

Latency is measured for every frame, inside the pipeline: from the moment the
frame enters the codec element, fed at the real frame rate, until the matching
output frame reaches the sink. Camera capture, display and network are not
included.

| Case | 1080p30 avg / p95 / max (ms) | 2160p30 avg / p95 / max (ms) |
|---|---|---|
| H.264 encoder (CBR 8 / 25 Mbps) | 5.96 / 6.78 / 45.2 | 19.82 / 33.45 / 120.5 |
| HEVC encoder (CBR 8 / 25 Mbps) | 5.80 / 6.31 / 44.7 | 19.52 / 35.54 / 123.0 |
| H.264 decoder, no B-frames | 3.16 / 3.29 / 30.7 | 9.20 / 9.41 / 52.5 |
| HEVC decoder | 3.54 / 3.69 / 26.7 | 10.28 / 10.42 / 51.1 |
| H.264 decoder, with B-frames | 69.37 / 203.76 / 270.4 | 76.63 / 211.29 / 344.2 |

- Encoders: ~6 ms at 1080p (also 5.8-5.9 ms at 1080p60) and ~20 ms at
  2160p30, for both H.264 and HEVC.
- Decoders, streams without B-frames: 3-4 ms at 1080p and 9-10 ms at 2160p,
  very stable (p95 within 0.25 ms of the average). That is only 0.4-0.6 ms above
  the VPU time per frame.
- Decoder, stream with B-frames: 69 ms average, because the decoder holds
  frames back to put them in display order. For low latency, use streams without
  B-frames, for example streams encoded by this VPU.
- `display_delay_enable=1,display_delay=0` made no measurable difference on
  streams without B-frames (3.16 vs 3.16 ms, 3.54 vs 3.49 ms, 9.20 vs 9.20 ms,
  10.28 vs 10.25 ms); they are already output frame by frame.
- The maximum is most likely the first frame, which includes setup and stream
  headers (inferred, not measured per frame).

---

## Troubleshooting

| Symptom | Likely cause | Action |
|---|---|---|
| Decode latency of tens of milliseconds | The stream uses B-frames | Check with `ffprobe -v error -select_streams v:0 -show_entries frame=pict_type -of csv=p=0 input.mp4 \| sort \| uniq -c`; any `B` means B-frames. `display_delay=0` does not help |
| `v4l2jpegenc` does not negotiate | Missing colorimetry in the raw caps | Add `colorimetry=1:4:7:1` before the encoder |
| Wrong timestamps or latency with `.h264` / `.h265` files | Raw stream: only the first frame has a timestamp | Wrap it in MP4: `ffmpeg -r <fps> -i in.h264 -c copy -f mp4 out.mp4` |
| Late frames with several streams | Shared VPU budget exceeded | See the [Sizing guide](#sizing-guide); reduce resolution, frame rate or stream count |
| Bitrate lower than the CBR / VBR target | Seen with easy-to-compress content | Check with the target content; use fixed QP for constant quality |
| Lower performance than in this note | Another process is using the VPU | `sudo sh -c 'cat /sys/kernel/debug/wave6/instance.*'` lists the open VPU instances with their fps and VPU time per frame |

---

## Known limitations

- No B-frame encoding and no 10-bit decoding (hardware). 10-bit input to the
  encoder is accepted; the output is 8-bit.
- CBR / VBR bitrate stopped rising below high targets with the test content
  (see [Encoder, single stream](#encoder-single-stream)).
- The 2160p60 streams encoded by the VPU signal 59 fps inside the stream
  (1080p60 streams signal 60 fps). Give the frame rate explicitly when muxing.
- With `rotate=90` / `270` the caps after the encoder still showed 1920x1080;
  check the resolution of the encoded output.

---

## References

- V4L2 codec controls: <https://www.kernel.org/doc/html/latest/userspace-api/media/v4l/ext-ctrls-codec.html>
- GStreamer documentation: <https://gstreamer.freedesktop.org>
- i.MX&nbsp;Linux Reference Manual: https://www.nxp.com/docs/en/reference-manual/RM00293.pdf
- i.MX&nbsp;95 Applications Processor Reference Manual (VPU and JPEG chapters)

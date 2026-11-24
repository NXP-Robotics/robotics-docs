# MR-NavQ95 VPU Performance with GStreamer

## Overview

This application note measures the performance of the video processing unit (VPU) on MR-NavQ95.
It covers H.264 and High Efficiency Video Coding (HEVC, also known as H.265) encoding and
decoding. It also covers JPEG, which runs on a separate JPEG block. All examples use GStreamer and
Video4Linux2 (V4L2).

The note gives throughput, real-time playback, concurrent streams, latency, CPU load, transcoding
and memory use. It also gives the GStreamer pipeline used for each measurement.

> **Scope:** All measurements were made on MR-NavQ95. The VPU is part of the NXP i.MX 95
> applications processor. The capabilities and most figures may also apply to other i.MX 95 boards
> with a similar software stack. Results can vary with the board, Linux kernel, VPU firmware,
> GStreamer version, memory and system load.

---

## What Performance Does the VPU Deliver?

On MR-NavQ95, one H.264 decoder ran at about 360 fps at 1080p and 116 fps at 2160p. Eight 1080p30
H.264 or HEVC streams played in real time with no late frames. Encoder latency was about 6 ms per
frame at 1080p.

| Question | Result on MR-NavQ95 |
|---|---|
| How fast is H.264 decoding? | ~360 fps at 1080p, ~116 fps at 2160p |
| How fast is HEVC decoding? | ~320 fps at 1080p, ~103 fps at 2160p |
| How fast is H.264 encoding? | ~300 fps at 1080p, ~86 fps at 2160p |
| How fast is HEVC encoding? | ~293 fps at 1080p, ~83 fps at 2160p |
| How many streams play in real time with no late frames? | 8 × 1080p30 (H.264 or HEVC), 3 × 2160p30 (H.264), 1 × 2160p60 (HEVC) |
| What is the encoder latency? | ~6 ms at 1080p, ~20 ms at 2160p30 |
| What is the decoder latency without B-frames? | ~3.2 ms (H.264) / ~3.5 ms (HEVC) at 1080p30, ~9-10 ms at 2160p30 |
| What is the decoder latency with B-frames? | ~69 ms average at 1080p30, due to frame reordering |
| How much CPU does one real-time 1080p30 decode use? | ~3% of one CPU core |
| How fast is JPEG? | Encode: ~162 Mpix/s (78 fps at 1080p). Decode: ~330 Mpix/s (159 fps at 1080p) |

Encode and decode speeds are for one stream at maximum throughput.

In this note, 1080p is 1920 × 1080. 2160p is 3840 × 2160, also called 4K UHD.

---

## Which Codecs and Formats Does the VPU Support?

The VPU is a Chips&Media Wave6 core. It decodes and encodes H.264 up to Level 5.2 and HEVC Main up
to Level 5.1. All decoders and encoders share a total capacity of 4K UHD at 60 fps. JPEG and Motion
JPEG run on a separate mxc-jpeg block.

| Feature | VPU (Chips&Media Wave6) | Tested in this note |
|---|---|---|
| Codecs (decode and encode) | H.264 Baseline, Constrained Baseline, Main, High up to Level 5.2; HEVC Main up to Level 5.1 | Decode: H.264 High and HEVC Main. Encode: H.264 Constrained Baseline, Main and High; HEVC Main. Levels: Not tested |
| Not supported | VP8, VP9, MPEG-2, MPEG-4, VC-1; 10-bit decoding (HEVC Main10, H.264 High10) | Not applicable |
| Total capacity | 4K UHD at 60 fps, shared by all decoders and encoders; up to 32 instances | Up to 16 concurrent decoders and up to 8 concurrent encoders |
| Resolution | Decoder: 64 × 64 to 4096 × 4096. Encoder: 256 × 128 to 4096 × 4096 | Decoder: 1080p and 2160p. Encoder: 720p, 1080p and 2160p |
| Decoder output | NV12, I420, NV21; downscaling during decode, down to 1/8 | All three formats; downscaling to 1/2, 1/4 and 1/8 |
| Encoder input | NV12 (native), I420, NV21, P010 (10-bit), YUV 4:2:2 (Y42B, NV16, YUY2), YUV 4:4:4 (NV24), RGB (RGBA, BGRx) | All listed formats, at 1080p30 |
| Encoder features | Constant bitrate (CBR), variable bitrate (VBR), fixed quantization parameter (QP), group of pictures (GOP) size, profile/level, slices, intra refresh, crop, flip, rotate | All except level and crop (Not tested) |
| Encoder limits | No B-frame encoding, interlaced video or long-term reference frames | Not applicable |
| JPEG (separate mxc-jpeg block) | JPEG and Motion JPEG, YUV / RGB / grayscale, encoder up to 8192 × 8192, up to 4 streams | Motion JPEG, one stream, up to 2160p, NV12 and YUY2 input. Not tested: RGB, grayscale, concurrent streams |

**B-frames:** The encoder never produces B-frames. Each input frame gives one output frame, in
order. The decoder does support B-frames, but it must reorder them. This raises decode latency from
about 3 ms to about 69 ms at 1080p30. Streams from the VPU encoder have no B-frames, so they avoid
this reordering latency.

---

## Prerequisites

The pipelines were validated with:

- Ubuntu 24.04.5
- Linux kernel 6.18.37-2.1.0
- GStreamer 1.28.1
- VPU firmware 4.0.1
- FFmpeg and ffprobe, for muxing and stream inspection

To check that the codec elements are available, run:

```bash
gst-inspect-1.0 v4l2<h264/h265/jpeg><enc/dec>
```

Each command prints the element details if the element is available.

---

## How Do You Use the VPU with GStreamer?

Use the V4L2 GStreamer elements below.

| GStreamer element | V4L2 device name |
|---|---|
| `v4l2h264dec`, `v4l2h265dec` | `C&M Wave6 VPU decoder` |
| `v4l2h264enc`, `v4l2h265enc` | `C&M Wave6 VPU encoder` |
| `v4l2jpegdec`, `v4l2jpegenc` | `mxc-jpeg-dec`, `mxc-jpeg-enc` |

Each element finds its device automatically. The `/dev/videoN` numbers change between boots, so
the pipelines do not use them.

All pipelines below were run on MR-NavQ95 for this note. Only the file names were changed.

### Which GStreamer Elements Are Used for Measurement?

Three elements are only there for the measurement. You can remove them in production pipelines:

- `identity eos-after=300` stops the pipeline after 300 frames (10 s at 30 fps).
- `identity name=lat_in sync=true` releases each frame at the real frame rate, like a live camera.
  The latency measurement starts here.
- `fakesink name=sink` discards the output. With `sync=false`, it runs as fast as possible
  (maximum throughput). With `sync=true`, it plays at the real frame rate (real-time playback).

### How Do You Decode H.264 and HEVC with GStreamer?

Demux the MP4 file with `qtdemux`. Parse the stream with `h264parse` or `h265parse`. Decode it with
`v4l2h264dec` or `v4l2h265dec`.

The decoder can output Direct Memory Access Buffer (DMA-BUF) frames. It can also output NV12, I420
or NV21 frames in system memory. It can downscale while decoding.

In the commands, `video_h264.mp4` and `video_h265.mp4` are MP4 files with an H.264 or HEVC stream.

#### H.264 Decoding at Maximum Throughput

For real-time playback, use `sync=true` instead of `sync=false`.

```bash
gst-launch-1.0 filesrc location=video_h264.mp4 \
    ! qtdemux \
    ! h264parse \
    ! identity eos-after=300 \
    ! v4l2h264dec \
    ! fakesink name=sink sync=false
```

#### HEVC Decoding at Maximum Throughput

```bash
gst-launch-1.0 filesrc location=video_h265.mp4 \
    ! qtdemux \
    ! h265parse \
    ! identity eos-after=300 \
    ! v4l2h265dec \
    ! fakesink name=sink sync=false
```

#### Decoding to System Memory

Set `format` to `NV12`, `I420` or `NV21`.

```bash
gst-launch-1.0 filesrc location=video_h265.mp4 \
    ! qtdemux \
    ! h265parse \
    ! identity eos-after=300 \
    ! v4l2h265dec \
    ! video/x-raw,format=NV12 \
    ! fakesink name=sink sync=false
```

#### Downscaling in the VPU While Decoding

```bash
gst-launch-1.0 filesrc location=video_h264.mp4 \
    ! qtdemux \
    ! h264parse \
    ! identity eos-after=300 \
    ! v4l2h264dec \
    ! "video/x-raw(memory:DMABuf),width=960,height=540" \
    ! fakesink name=sink sync=false
```

#### Decoding with Frame Reordering Disabled

This pipeline measures latency with frame reordering disabled. Use it only for streams without
B-frames.

```bash
gst-launch-1.0 filesrc location=video_h264.mp4 \
    ! qtdemux \
    ! h264parse \
    ! identity eos-after=300 \
    ! identity name=lat_in sync=true \
    ! v4l2h264dec extra-controls="decode,display_delay_enable=1,display_delay=0" \
    ! fakesink name=sink sync=false
```

### How Do You Encode H.264 and HEVC with GStreamer?

Feed raw video to `v4l2h264enc` or `v4l2h265enc`, preferably in NV12. Set the encoder options in
`extra-controls`. Set the profile in the caps after the encoder.

The test application fed raw frames from memory through `appsrc`. The caps were
`video/x-raw,format=NV12,width=1920,height=1080,framerate=30/1`.

The examples below are pipeline fragments, not complete commands. They begin at `appsrc`. In
production, replace `appsrc` with your raw video source, for example a camera.

#### H.264 Encoder Pipeline Fragment

```bash
appsrc name=src \
    ! v4l2h264enc extra-controls="encode,video_bitrate_mode=1,video_bitrate=8000000,video_gop_size=30" \
    ! video/x-h264,profile=high \
    ! h264parse \
    ! fakesink name=sink sync=false
```

#### HEVC Encoder Pipeline Fragment

```bash
appsrc name=src \
    ! v4l2h265enc extra-controls="encode,video_bitrate_mode=1,video_bitrate=8000000,video_gop_size=30" \
    ! video/x-h265,profile=main \
    ! h265parse \
    ! fakesink name=sink sync=false
```

#### Encoder Settings

Encoder settings go in `extra-controls="encode,..."`. The profile goes in the caps after the
encoder: `video/x-h264,profile=constrained-baseline`, `main` or `high`. You can add a level, for
example `level=(string)5.1`.

The table lists the settings used in the tests. Each was combined with
`video_bitrate=8000000,video_gop_size=30`.

| Setting | `extra-controls` |
|---|---|
| CBR / VBR | `video_bitrate_mode=1` (CBR) / `video_bitrate_mode=0` (VBR), `video_bitrate=<bits/s>` |
| Key frame interval | `video_gop_size=<frames>` (`1` = every frame is a key frame) |
| Fixed QP, H.264 | `frame_level_rate_control_enable=0,h264_i_frame_qp_value=27,h264_p_frame_qp_value=27` |
| Fixed QP, HEVC | `frame_level_rate_control_enable=0,hevc_i_frame_qp_value=27,hevc_p_frame_qp_value=27` |
| CAVLC entropy coding (H.264) | `h264_entropy_mode=0` |
| 8 × 8 transform off (H.264) | `h264_8x8_transform_enable=0` |
| Multiple slices | `slice_partitioning_method=1,number_of_mbs_in_a_slice=510` |
| Cyclic intra refresh, no periodic key frame | `video_gop_size=0,intra_refresh_period=30` |
| Macroblock-level rate control off | `h264_mb_level_rate_control=0` |
| Deblocking filter off | `h264_loop_filter_mode=1` (H.264), `hevc_loop_filter=0` (HEVC) |
| Rotate / flip the input | `rotate=90` (or `180`, `270`), `horizontal_flip=1`, `vertical_flip=1` |

### How Do You Transcode and Re-Encode Video with GStreamer?

Link a V4L2 decoder directly to a V4L2 encoder. The decoder then passes its frames to the encoder
as DMA-BUF, without a copy.

#### Transcode H.264 to HEVC

```bash
gst-launch-1.0 filesrc location=video_h264.mp4 \
    ! qtdemux \
    ! h264parse \
    ! identity eos-after=300 \
    ! v4l2h264dec \
    ! v4l2h265enc extra-controls="encode,video_bitrate=8000000,video_gop_size=30" \
    ! h265parse \
    ! fakesink name=sink sync=false
```

#### Re-Encode to a File and Wrap It in MP4

The HEVC test streams were made this way. First, re-encode to a raw HEVC file:

```bash
gst-launch-1.0 -q filesrc location=video_h264.mp4 \
    ! qtdemux \
    ! h264parse \
    ! v4l2h264dec \
    ! v4l2h265enc extra-controls=encode,video_bitrate=8000000,video_gop_size=30 \
    ! h265parse \
    ! filesink location=out.h265
```

Then wrap the raw stream in MP4, without re-encoding:

```bash
ffmpeg -r 30 -i out.h265 -c copy -f mp4 out.mp4
```

> **Note:** Wrap raw `.h264` / `.h265` files in MP4 before use. In a raw stream, only the first
> frame has a presentation timestamp. Use ffmpeg for this: `qtmux` fed with a raw stream wrote an
> empty file. Put `-r <fps>` before `-i`, because VPU-encoded 2160p60 streams signal 59 fps
> internally.

### How Do You Process Multiple Video Streams Concurrently?

Use one branch per stream in the same pipeline. Give each branch its own `queue`. All branches
share the VPU.

```bash
gst-launch-1.0 \
    filesrc location=video_h264.mp4 ! qtdemux ! h264parse ! identity eos-after=300 ! queue ! v4l2h264dec ! fakesink name=sink0 sync=true \
    filesrc location=video_h264.mp4 ! qtdemux ! h264parse ! identity eos-after=300 ! queue ! v4l2h264dec ! fakesink name=sink1 sync=true
```

### How Do You Encode and Decode JPEG?

Use `v4l2jpegenc` and `v4l2jpegdec`. They run on the separate mxc-jpeg block. The encoder only
accepts raw caps with `colorimetry=1:4:7:1`.

#### Encode Raw NV12 Frames to Motion JPEG

The JPEG test stream was made this way.

```bash
gst-launch-1.0 -q filesrc location=frames.nv12 \
    ! rawvideoparse format=nv12 width=1920 height=1080 framerate=30/1 colorimetry=1:4:7:1 \
    ! v4l2jpegenc extra-controls=encode,compression_quality=75 \
    ! filesink location=video.mjpeg
```

#### Decode Motion JPEG

```bash
gst-launch-1.0 filesrc location=video.mjpeg \
    ! image/jpeg,framerate=30/1 \
    ! jpegparse \
    ! identity eos-after=300 \
    ! v4l2jpegdec \
    ! fakesink name=sink sync=false
```

---

## Measured VPU Performance

This section gives the measured results. It starts with the test setup and the measurement terms.

### How Was the VPU Performance Tested?

All results were measured on MR-NavQ95 with the pipelines above. The content was Big Buck Bunny at
1080p and 2160p, at 30 and 60 fps. Each case ran for 10 s, and all 201 cases passed.

| Item | Value |
|---|---|
| Board | MR-NavQ95 (6 × Arm Cortex-A55, 16 GB RAM) |
| Software | Ubuntu 24.04.5, Linux 6.18.37-2.1.0, GStreamer 1.28.1, VPU firmware 4.0.1 |
| Test content | Big Buck Bunny, 1080p and 2160p, 30 and 60 fps; 10 s per case, 201 cases, all passed |
| Decoder input, original clip | H.264 High with B-frames (MP4) |
| Decoder input, VPU re-encoded | H.264 High and HEVC Main without B-frames (MP4). CBR 8 / 12 / 25 / 40 Mbps for 1080p30 / 1080p60 / 2160p30 / 2160p60 |
| Encoder input | Raw NV12 frames from memory |

#### Measurement Terms

- **Maximum throughput:** frames per second with `fakesink sync=false`, so the pipeline runs as
  fast as it can. It is measured at the sink, from the first to the last output frame. Start-up
  time is excluded.
- **Real-time playback:** the pipeline runs with `fakesink sync=true`. Frames play at the real
  frame rate of the stream.
- **Late frame:** a real-time frame that reaches the sink more than one frame interval after it was
  due.
- **CPU percentage:** CPU time as a share of one core. 100% is one fully used core of the six. For
  encoders, it includes the application that feeds the frames.
- **Codec latency:** the time from a frame entering the codec element until its output frame
  reaches the sink. Input frames arrive at the real frame rate. This is not end-to-end latency; see
  [What Is the Video Codec Latency?](#what-is-the-video-codec-latency).
- **VPU time per frame:** 1000 ms divided by the maximum single-stream throughput. For example,
  1000 / 361.5 fps = 2.8 ms. Use it to [size a VPU workload](#how-do-you-size-a-vpu-workload).
- **Total fps:** the sum of the frame rates of all concurrent streams.
- **Start-up time:** the time to the first output frame. See
  [How Much Memory Does the VPU Use and How Long Does It Take to Start?](#how-much-memory-does-the-vpu-use-and-how-long-does-it-take-to-start).
  Latency statistics include every frame, including the first.
- **Not measured:** camera capture, display and network transport. Decoders read MP4 files.
  Encoders read raw frames from memory.

### What Is the H.264 and HEVC Decode Performance?

Without B-frames, one decoder reached 361.5 fps (H.264) and 319.7 fps (HEVC) at 1080p30. At
2160p30, it reached 116.3 fps and 103.0 fps. In real-time playback, one stream had 0 late frames at
every tested format, from 1080p30 to 2160p60.

#### Maximum Single-Stream Decode Throughput

Maximum throughput (fps), DMA-BUF output:

| Stream | 1080p30 | 1080p60 | 2160p30 | 2160p60 |
|---|---|---|---|---|
| H.264, no B-frames (VPU re-encoded) | 361.5 | 366.1 | 116.3 | 117.9 |
| H.264, with B-frames (original clip) | 301.1 (1) | 314.9 | 98.0 | 82.6 (1) |
| HEVC (VPU re-encoded) | 319.7 | 326.3 | 103.0 | 101.4 |

(1) Repeated runs gave 301-318 fps and 83-97 fps. The VPU hardware rate reported by the driver did
not change between runs.

#### Decoder Output Format and Downscaling

Maximum throughput (fps). H.264 is the original clip with B-frames. HEVC is VPU re-encoded.

| Decoder output | H.264 1080p | H.264 2160p | HEVC 1080p | HEVC 2160p |
|---|---|---|---|---|
| System memory, NV12 / I420 / NV21 | 317.5-318.1 | 97.5-98.0 | 322.5-322.8 | 102.8-103.1 |
| Downscaled to 960 × 540 / 480 × 270 (2160p also to 1920 × 1080) | 317.0 | 97.6-97.9 | 320.8-322.2 | 102.7-103.1 |

**Key finding:** Neither system-memory output nor downscaling slows the decoder. The test did not
read the pixels, so CPU processing of the frames is not included.

#### Real-Time Single-Stream Playback

One stream played in real time with 0 late frames at 1080p30, 1080p60, 2160p30 and 2160p60. This
held for both H.264 (with B-frames) and HEVC. CPU load was 2.6-6.1%.

### What Is the H.264 and HEVC Encode Performance?

With NV12 input and CBR, one encoder reached 299.9 fps (H.264 High) and 293.4 fps (HEVC Main) at
1080p30. At 2160p30, it reached 85.8 fps and 83.3 fps.

#### Maximum Single-Stream Encode Throughput

Maximum throughput, NV12 input, CBR (fps):

| Resolution | Target bitrate | H.264 High | HEVC Main |
|---|---|---|---|
| 720p30 | 4 Mbps | 573.6 | 553.6 |
| 1080p30 | 8 Mbps | 299.9 | 293.4 |
| 1080p60 | 12 Mbps | 300.2 | 293.8 |
| 2160p30 | 25 Mbps | 85.8 | 83.3 |
| 2160p60 | 40 Mbps | 85.5 | 83.2 |

#### Delivered Bitrate with CBR and VBR

Delivered bitrate at 1080p30 (kbps):

| Target | CBR H.264 | CBR HEVC | VBR H.264 | VBR HEVC |
|---|---|---|---|---|
| 2 Mbps | 1962 | 1989 | 2002 | 2020 |
| 4 Mbps | 3841 | 3803 | 3996 | 3936 |
| 8 Mbps | 5938 | 4874 | 6028 | 4857 |
| 16 Mbps | 6382 | 5047 | 6349 | 5021 |

At 2160p30, CBR targets of 10 / 25 / 50 Mbps delivered:

- H.264: 9.5 / 17.0 / 18.0 Mbps
- HEVC: 9.5 / 13.6 / 13.9 Mbps

With this content, the bitrate stopped rising at about 6 Mbps (H.264) and 5 Mbps (HEVC) at 1080p30.
At 2160p30, it stopped at about 18 Mbps (H.264) and 14 Mbps (HEVC).

> **Important:** With the test content, the delivered bitrate stopped rising below some higher CBR
> and VBR targets. The cause was not investigated. Validate rate control with representative
> content before choosing production settings.

#### Delivered Bitrate with Fixed QP

| Fixed QP (1080p30) | 22 | 27 | 32 | 37 |
|---|---|---|---|---|
| H.264 kbps | 1756 | 1035 | 643 | 398 |
| HEVC kbps | 1538 | 885 | 519 | 307 |

**Key finding:** Rate-control settings barely change the speed: 293-325 fps at 1080p.

#### Effect of GOP Size

1080p30, 8 Mbps target, H.264 High and HEVC Main:

| GOP size | H.264 kbps | H.264 fps | HEVC kbps | HEVC fps |
|---|---|---|---|---|
| 1 (every frame is a key frame) | 8034 | 341 | 8034 | 307 |
| 10 | 7865 | 303 | 7658 | 295 |
| 30 (reference) | 5938 | 300 | 4874 | 293 |
| 60 | 5177 | 300 | 4026 | 295 |
| 300 | 4719 | 310 | 3559 | 301 |

**Key finding:** A longer GOP gave a lower bitrate. It fell from 8034 kbps at GOP 1 to 4719 kbps
(H.264) and 3559 kbps (HEVC) at GOP 300.

#### Effect of H.264 Profile and Entropy Coding

1080p30, 8 Mbps target, GOP 30. These settings exist for H.264 only.

| Setting | H.264 kbps | H.264 fps |
|---|---|---|
| Reference: High profile | 5938 | 300 |
| Constrained Baseline profile | 6368 | 297 |
| Main profile | 6045 | 298 |
| High profile, CAVLC | 6421 | 293 |
| High profile, 8 × 8 transform off | 6045 | 298 |

**Key finding:** All profile and entropy-coding settings ran at 293-300 fps.

#### Effect of Slices, Intra Refresh, Rate Control and Deblocking

1080p30, 8 Mbps target:

| Setting | H.264 kbps | H.264 fps | HEVC kbps | HEVC fps |
|---|---|---|---|---|
| Reference: GOP 30, H.264 High / HEVC Main | 5938 | 300 | 4874 | 293 |
| 510 macroblocks per slice | 6096 | 286 | 4874 (2) | 294 |
| Intra refresh over 30 frames | 6425 | 308 | 5687 | 302 |
| Macroblock-level rate control off | 5938 | 299 | 4868 | 294 |
| Deblocking filter off | 5940 | 299 | 4989 | 294 |

(2) Same as the reference. The setting had no measurable effect on HEVC.

**Key finding:** These settings ran at 286-308 fps (H.264) and 294-302 fps (HEVC). The reference ran
at 300 and 293 fps.

#### Effect of Input Pixel Format

Input pixel format, 1080p30 (fps):

| Input format | H.264 | HEVC |
|---|---|---|
| NV12 | 299.8 | 292.8 |
| I420, NV21, Y42B, NV16, YUY2, NV24 | 249.9-255.8 | 247.9-252.4 |
| BGRx, RGBA | 241.7-242.7 | 239.5-239.6 |
| P010_10LE (10-bit) | 251.8 | 249.9 |

**Key finding:** NV12 gave the highest encoder throughput at 1080p30. Use it when the source can
produce it.

#### Effect of Rotation and Flipping

Rotating (90/180/270) or flipping the input reduced throughput by no more than 2%. H.264 ran at
294-299 fps and HEVC at 293-294 fps.

### What Is the JPEG Encode and Decode Performance?

The JPEG encoder ran at about 162 Mpix/s and the decoder at about 330 Mpix/s, at every resolution.
At 1080p, that is 78.3 fps and 158.8 fps.

| JPEG operation | 720p | 1080p | 2160p |
|---|---|---|---|
| Encode, quality 75, NV12 input | 176.5 fps | 78.3 fps | 19.8 fps |
| Decode, quality 75 stream | Not tested | 158.8 fps | 40.1 fps |

- The quality setting (50-100) does not change encode speed.
- Average 1080p image size: about 75 / 101 / 174 / 493 kB at quality 50 / 75 / 90 / 100.
- Decoding to system memory (NV12) is as fast as DMA-BUF output.
- With YUY2 input, the encoder ran at 91.3 fps at 1080p.

### How Many Video Streams Can the VPU Process Concurrently?

On MR-NavQ95, eight concurrent 1080p30 H.264 or HEVC streams decoded with no late frames. Three
concurrent 2160p30 H.264 streams, or one 2160p60 HEVC stream, also decoded in real time.

All instances share the VPU. The total throughput stays the same, whatever the number of streams
(tested up to 16).

#### Maximum Multi-Stream Decoder Throughput

| Stream | Streams | fps per stream | Total fps |
|---|---|---|---|
| H.264 no B-frames, 1080p | 1 / 2 / 4 / 8 / 16 | 361.7 / 179.1 / 89.7 / 44.7 / 22.3 | 356.7-361.7 |
| HEVC, 1080p | 4 / 8 / 16 | 80.0 / 40.1 / 20.0 | 319.7-320.6 |
| H.264 no B-frames, 2160p | 1 / 2 / 3 | 116.2 / 58.0 / 38.6 | 115.8-116.2 |
| HEVC, 2160p | 1 / 2 | 103.9 / 51.8 | 103.7-103.9 |

#### Real-Time Multi-Stream Decode Results

| Stream | 0 late frames with | Fails with | CPU % |
|---|---|---|---|
| H.264 1080p30 | 1, 2, 4, 8 streams | 16 streams (22 fps each) | 22% with 8 streams |
| HEVC 1080p30 | 4, 8 streams | 16 streams (20 fps each) | 22% with 8 streams |
| H.264 2160p30 | 1, 2, 3 streams | Not tested (more than 3 streams) | 12% with 3 streams |
| HEVC 2160p60 | 1 stream | 2 streams (52 fps each) | 7% with 1 stream |

**Key finding:** Eight 1080p30 H.264 or HEVC streams played in real time with no late frames. With
16 streams, the shared VPU capacity was exceeded.

#### Maximum Multi-Stream Encoder Throughput

| Stream | Streams | fps per stream | Total fps |
|---|---|---|---|
| H.264 1080p30, CBR 8 Mbps | 1 / 2 / 4 / 8 | 297.6 / 157.1 / 78.1 / 39.2 | 297.6-314.2 |
| HEVC 1080p30, CBR 8 Mbps | 4 / 8 | 76.5 / 38.2 | 305.2-306.1 |
| HEVC 2160p30, CBR 25 Mbps | 1 / 2 | 83.2 / 42.4 | 83.2-84.8 |

#### Combined Decode and Encode Performance

A 2160p30 H.264 decode and a separate 2160p30 HEVC encode ran together at 49 fps each. Both were
faster than real time.

### What Is the Transcoding Performance?

One H.264-to-HEVC transcode ran at 157.7 fps at 1080p30 and 45.7 fps at 2160p30. Only the 2160p60
H.264-to-H.264 transcode (46.2 fps) did not reach real time.

One transcode, maximum throughput. The decoder passes its output to the encoder as DMA-BUF.

| Transcode | fps |
|---|---|
| H.264 to HEVC, 1080p30, 8 Mbps | 157.7 |
| H.264 to HEVC, 1080p60, 12 Mbps | 156.6 |
| H.264 to HEVC, 2160p30, 25 Mbps | 45.7 |
| HEVC to H.264, 2160p30, 25 Mbps | 47.5 |
| H.264 to H.264, 2160p60, 40 Mbps | 46.2 (not real time) |

### How Much Memory Does the VPU Use and How Long Does It Take to Start?

Each VPU instance used about 40 MB at 1080p and 103-146 MB at 2160p. The first frame came out after
about 40 ms for a 1080p decoder and 60 ms for a 1080p encoder.

- VPU memory per instance:
  - 1080p: about 40 MB (54 MB for an H.264 stream with B-frames)
  - 2160p: 103-146 MB (199 MB with B-frames)
  - 720p encoder: 17-18 MB
- Time to the first output frame:
  - 1080p decoder: about 40 ms
  - 2160p decoder: 60-65 ms (110-150 ms for a stream with B-frames)
  - 1080p encoder: about 60 ms
  - 2160p encoder: about 90 ms

---

## How Do You Size a VPU Workload?

Decoders and encoders share the VPU's time. To check whether a set of streams fits:

1. Multiply each stream's frame rate by its VPU time per frame.
2. Add the results.
3. Keep the total below 1000 ms per second, with some margin.

| VPU time per frame | 720p | 1080p | 2160p |
|---|---|---|---|
| H.264 decoder, stream without B-frames | Not tested | 2.8 ms | 8.6 ms |
| H.264 decoder, stream with B-frames | Not tested | 3.1-3.3 ms | 10.2 ms |
| HEVC decoder | Not tested | 3.1 ms | 9.7 ms |
| H.264 encoder | 1.7 ms | 3.3 ms | 11.7 ms |
| HEVC encoder | 1.8 ms | 3.4 ms | 12.0 ms |

#### Worked Example

1. List the streams: 4 cameras encoded as H.264 1080p30, plus one HEVC 2160p30 decode.
2. Add up the VPU time:
   - Encoders: 4 × 30 × 3.3 = 396 ms
   - Decoder: 30 × 9.7 = 291 ms
   - Total: 687 ms per second
3. Compare with the capacity: 687 ms is below 1000 ms, so the workload fits.

The rule matches every real-time result above. For example, 8 × H.264 1080p30 decode is 672 ms and
passes. 16 streams is 1344 ms and fails. Decode time depends on the stream, so measure with your
content when close to the limit.

---

## What Is the Video Codec Latency?

Without B-frames, average decode latency at 1080p30 was 3.16 ms (H.264) and 3.54 ms (HEVC). With
B-frames, H.264 decode latency rose to 69.37 ms, because the decoder reorders frames. Encoder
latency was about 6 ms at 1080p and 20 ms at 2160p30.

Latency is measured for every frame, inside the pipeline. It runs from the moment a frame enters
the codec element until its output frame reaches the sink. Input frames arrive at the real frame
rate. This is codec latency, not end-to-end latency. Camera capture, display and network are not
included.

Average, 95th percentile (p95) and maximum latency per frame:

| Case | 1080p30 avg / p95 / max (ms) | 2160p30 avg / p95 / max (ms) |
|---|---|---|
| H.264 encoder (CBR 8 / 25 Mbps) | 5.96 / 6.78 / 45.2 | 19.82 / 33.45 / 120.5 |
| HEVC encoder (CBR 8 / 25 Mbps) | 5.80 / 6.31 / 44.7 | 19.52 / 35.54 / 123.0 |
| H.264 decoder, no B-frames | 3.16 / 3.29 / 30.7 | 9.20 / 9.41 / 52.5 |
| HEVC decoder | 3.54 / 3.69 / 26.7 | 10.28 / 10.42 / 51.1 |
| H.264 decoder, with B-frames | 69.37 / 203.76 / 270.4 | 76.63 / 211.29 / 344.2 |

**Key finding:** B-frame reordering raised the average 1080p30 H.264 decode latency from 3.16 ms to
69.37 ms.

- **Encoders:** about 6 ms at 1080p (5.8-5.9 ms at 1080p60) and about 20 ms at 2160p30. This holds
  for both H.264 and HEVC.
- **Decoders, streams without B-frames:** 3-4 ms at 1080p and 9-10 ms at 2160p. The latency is very
  stable: p95 is within 0.25 ms of the average. It is only 0.4-0.6 ms above the VPU time per frame.
- **Decoder, stream with B-frames:** 69 ms average. The decoder holds frames back to put them in
  display order. For low latency, use streams without B-frames, such as streams from this VPU
  encoder.
- **Reordering control:** `display_delay_enable=1,display_delay=0` made no measurable difference on
  streams without B-frames. These streams already come out frame by frame. Results: 3.16 vs
  3.16 ms, 3.54 vs 3.49 ms, 9.20 vs 9.20 ms, 10.28 vs 10.25 ms.
- **Inferred:** The first frame likely caused the maximum latency, because it includes setup and
  stream headers. This was not measured per frame.

---

## How Do You Troubleshoot VPU and GStreamer Issues?

Each issue below lists the likely cause and the action to take.

### Why Is the Decode Latency Tens of Milliseconds?

- **Likely cause:** The stream uses B-frames.
- **Action:** Check the frame types with ffprobe. Any `B` in the output means the stream uses
  B-frames. `display_delay=0` does not help.

```bash
ffprobe -v error -select_streams v:0 -show_entries frame=pict_type -of csv=p=0 input.mp4 | sort | uniq -c
```

### Why Does v4l2jpegenc Not Negotiate?

- **Likely cause:** Missing colorimetry in the raw caps.
- **Action:** Add `colorimetry=1:4:7:1` before the encoder.

### Why Are Timestamps or Latency Wrong with .h264 or .h265 Files?

- **Likely cause:** Raw stream: only the first frame has a timestamp.
- **Action:** Wrap it in MP4:

```bash
ffmpeg -r <fps> -i in.h264 -c copy -f mp4 out.mp4
```

### Why Are Frames Late with Multiple Concurrent Streams?

- **Likely cause:** Shared VPU budget exceeded.
- **Action:** See [How Do You Size a VPU Workload?](#how-do-you-size-a-vpu-workload). Reduce the
  resolution, frame rate or stream count.

### Why Is the Delivered Bitrate Lower Than the CBR or VBR Target?

- **Likely cause:** Seen with easy-to-compress content.
- **Action:** Check with your target content. Use fixed QP for constant quality.

### Why Is Performance Lower Than in This Note?

- **Likely cause:** Another process is using the VPU.
- **Action:** List the open VPU instances, with their fps and VPU time per frame:

```bash
sudo sh -c 'cat /sys/kernel/debug/wave6/instance.*'
```

---

## What Are the Known VPU Limitations?

The VPU hardware cannot encode B-frames or decode 10-bit video. The other limits below were seen
with the test content and software.

- No B-frame encoding and no 10-bit decoding (hardware limits).
- The encoder accepts 10-bit input, but the output is 8-bit.
- With the test content, CBR / VBR bitrate stopped rising below high targets. See
  [Delivered Bitrate with CBR and VBR](#delivered-bitrate-with-cbr-and-vbr).
- VPU-encoded 2160p60 streams signal 59 fps inside the stream. 1080p60 streams signal 60 fps. Set
  the frame rate explicitly when muxing.
- With `rotate=90` / `270`, the caps after the encoder still showed 1920 × 1080. Check the
  resolution of the encoded output.

---

## Terminology

- **Video processing unit (VPU):** Hardware block for video encoding and decoding
- **B-frame:** Bidirectionally predicted frame. It can add frame-reordering latency
- **Direct Memory Access Buffer (DMA-BUF):** Linux buffer-sharing mechanism. It passes frames
  between compatible elements
- **Group of pictures (GOP):** Pattern of intra-coded and predicted frames. In this note, the GOP
  size is the key frame interval (`video_gop_size`)
- **Quantization parameter (QP):** Value that sets the trade-off between compression and quality

Measurement terms, such as maximum throughput and late frame, are defined in
[Measurement Terms](#measurement-terms).

# Drone Integration Guide

NXP Robotics SDK v0.8.0

The NXP Robotics SDK provides software, reference configurations, and
documentation for building distributed robotics systems using NXP
compute, real-time control, sensing, connectivity, and motor-control
platforms.

This guide presents the system-level architecture of a drone built with
NXP Robotics SDK v0.8.0. It explains how the supported platforms work
together, identifies the software and communication mechanisms used
between them, and describes the end-to-end data paths validated for this
release. Platform-specific hardware setup, software installation,
flashing, and configuration procedures remain in the corresponding user
manuals and application notes.

The drone architecture in this guide is a reference integration baseline
rather than a mandatory product architecture. Individual products may
use a subset of the platforms or replace particular components according
to their performance, safety, cost, size, weight, and fault-containment
requirements.

Only configurations explicitly marked Supported have been enabled
and validated within the stated v0.8.0 validation scope. Preview
elements are available for evaluation but are not yet fully validated.
Planned elements illustrate intended roadmap direction and are not part
of the supported release.

## How to read this document

Status is shown consistently throughout, in both the tables and the
diagrams:

| Symbol      | Meaning                                                   |
|-------------|-----------------------------------------------------------|
| Yes     | Supported — enabled and validated in v0.8.0               |
| Preview | Preview — available in v0.8.0 for evaluation, validation ongoing |
| Planned | Planned — on the roadmap for a later release              |
| —           | Not applicable to this platform                           |

In the diagrams, solid boxes are available in v0.8.0 and dashed/dimmed
boxes are planned.

## 1. Overview

### 1.1 What is inside a modern drone

A modern drone is a distributed system of interconnected compute nodes. Each
node implements one of these functions:

| Function | Role |
|---|---|
| Autonomy compute | Fuses sensor data, runs AI, and makes mission decisions |
| Flight management unit (FMU) | Stabilizes the vehicle and runs the real-time control loops |
| Motor control (one ESC per motor) | Converts flight commands into precise and efficient propulsion |
| Perception and localization | Determines position, movement, and surroundings |
| Communication | Maintains the command, control, and telemetry links to the ground |
| Networking | Connects the distributed compute and sensor nodes |
| Energy management | Monitors, protects, and optimizes the battery |

Drones are moving from remotely piloted aircraft running deterministic control
loops to autonomous, software-defined systems running a perception-to-action
loop. This increases the need for AI processing, more and better sensors,
connectivity, safety, and security, while size, weight, and power remain
constrained. The NXP Robotics SDK addresses this with open-source software
(ROS 2, Ubuntu, PX4, Zephyr), a deterministic real-time domain kept separate
from the AI workloads, and reusable reference hardware.

### 1.2 The NXP Robotics SDK

The NXP Robotics SDK provides validated software for a family of
mobile-robotics boards that together cover the full compute-to-actuation
range of a drone. A typical NXP drone is built from two cooperating
software domains running across one or more boards:

- Compute domain (Linux / Application Processor) — the high-level
  "brain": ROS 2, the camera and vision pipeline, on-device AI
  inference, and connectivity. This runs on the Cortex-A cores of the
  MR-NavQ95 (i.MX 95), optionally accelerated by an Ara240 vision-AI NPU
  module.

- Real-time domain (RTOS / firmware) — the deterministic "reflexes":
  flight control, sensor and I/O nodes, and motor control. This runs
  on the Cortex-M real-time core of the MR-NavQ95, on the MR-VMU-Tropic
  or MR-VMU-RT1176 flight controller, on the MR-MCXN-T1 sensor/I-O
  nodes, and on the MR-ESC-AM32 electronic speed controller.

The two domains are joined by a common, ROS 2-native communication
fabric — ROS 2 over Zenoh on the Linux side, zenoh-pico on the
microcontroller nodes, and RPMsg between the cores of the i.MX 95 —
carried physically over 100BASE-T1 automotive Ethernet, CAN, and the
standard sensor buses (MIPI-CSI, SPI, I2C, UART).

<figure>
  <img src="resources/fig1-software-domains.svg" alt="The two software domains of an NXP drone and how they connect" width="820">
</figure>

Figure 1 — The two software domains of an NXP drone and how they connect.

## 2. The platforms at a glance

The SDK supports the following hardware platforms for drones. The
MR-NavQ95 is the system compute host and can also run the real-time
flight stack on its Cortex-M core; the other platforms are dedicated
real-time boards. For board bring-up, flashing, and pin-level detail,
follow the per-platform documentation in the SDK repository
(robotics-docs).

| Platform            | Silicon                            | Role in the system                                                                       | Domain(s)             |
|---------------------|------------------------------------|------------------------------------------------------------------------------------------|-----------------------|
| MR-NavQ95           | i.MX 95 (A55, M7, and Neutron NPU) | Vehicle computer — perception, AI, ROS 2, connectivity; optional on-board flight control | Compute and Real-time |
| MR-VMU-Tropic       | i.MX RT1064                        | Flight / vehicle-management controller                                                   | Real-time             |
| MR-VMU-RT1176       | i.MX RT1176                        | Flight / vehicle-management controller                                                   | Real-time             |
| MR-MCXN-T1          | MCX N947 (Cortex-M33)              | Sensor and I/O node on 100BASE-T1 Ethernet (GNSS, optical flow, I/O, UWB shields)        | Real-time             |
| MR-ESC-AM32         | MCX A133 (Cortex-M33)              | Electronic speed controller (motor drive)                                                | Real-time             |
| Ara240 (add-on)     | Vision-AI NPU (M.2)                | Vision-AI accelerator for the MR-NavQ95                                                  | Compute               |

> Note: The Ara240 is an optional companion NPU module on the MR-NavQ95 M.2
> connector. The i.MX 95 on-SoC Neutron NPU provides AI inference on its own; the
> Ara240 adds headroom for heavier vision workloads. See the
> [eIQ Neutron NPU](../../../platforms/mr-navq95/application-notes/eiq-neutron-npu/index.md) and
> [ARA-240 DNPU](../../../platforms/mr-navq95/application-notes/ara-240-dnpu/index.md) Application Notes.

## 3. Hardware view

At the hardware level, an NXP drone is organized around the MR-NavQ95
vehicle computer as the central compute hub, a flight controller for
deterministic control, sensor/I-O nodes distributed on
automotive Ethernet, and one or more ESCs driving the motors.

<figure>
  <img src="resources/fig2-hardware-topology.svg" alt="System hardware topology (v0.8.0)" width="820">
</figure>

Figure 2 — System hardware topology (v0.8.0). The MR-NavQ95 hosts both the
Compute (A55) and Real-time (M7) domains; sensor nodes and the flight controller
(MR-VMU-Tropic or MR-VMU-RT1176) share a 100BASE-T1 Ethernet fabric; ESCs are
driven over DShot/PWM.

### Evolution of drone interconnects

The way the nodes are connected changes with the size of the vehicle:

- Small drones: the flight controller connects to the ESCs, GNSS, receiver,
  telemetry radio, and camera mostly over UART and I2C, and drives the motors
  with PWM or DShot.
- Mid-size drones: CAN or CAN-FD buses and 100BASE-T1 Ethernet connect the
  flight controller to the ESCs, battery management, RTK GNSS, UWB, and
  payloads, with parallels to automotive architectures.
- Next generation: a 100BASE-T1 Ethernet backbone connects every sensor and
  actuator node to the flight controller and the companion computer, and a
  single board such as the MR-NavQ95 can host both.

The NXP Robotics SDK supports this Ethernet-based architecture, while keeping
UART, CAN, and PWM/DShot for existing peripherals.

### Interconnects

| Interconnect                              | Where it is used                                                                  | Notes                                                                                                |
|-------------------------------------------|-----------------------------------------------------------------------------------|------------------------------------------------------------------------------------------------------|
| 100BASE-T1 Ethernet (SJA1110 and TJA1103) | Between MR-NavQ95, MR-VMU-Tropic, MR-VMU-RT1176, MR-MCXN-T1 nodes                       | The system data backbone; carries the Zenoh fabric between nodes. See the Ethernet Application Note. |
| RPMsg                                     | Between the i.MX 95 A55 and M7 on the MR-NavQ95                                   | Inter-core messaging inside the vehicle computer.                                                    |
| MIPI-CSI                                  | Cameras → MR-NavQ95                                                               | Camera capture into the vision pipeline. See the Camera Application Note.                            |
| CAN / CAN-FD                              | Auxiliary sensors, servos, peripherals                                            | Field bus for distributed nodes and payload devices.                                                 |
| DShot / PWM                               | Flight controller → ESC                                                           | Motor-command protocol. DShot300 and DShot600 supported.                                             |
| SPI / I2C / UART                          | On-board sensors and peripherals                                                  | Standard MCU sensor buses on the MR-MCXN-T1 shields and controllers.                                 |
| Wi-Fi / Bluetooth / LTE                   | MR-NavQ95                                                                         | Wireless connectivity for telemetry, command, and data offload.                                      |

## 4. Software layer model

The NXP Robotics SDK is organized as a set of layered software building
blocks spanning compute, communication, real-time control, and hardware
platforms. At the application level, the system is composed of two
complementary software domains: Autonomy & AI, responsible for
perception, decision making, and robot intelligence, and Flight &
Vehicle Control, responsible for deterministic sensing, state
estimation, and actuator control. These domains operate as cooperating
peers, exchanging information through the underlying communication
infrastructure while remaining logically independent of one another. As
a result, they are represented side-by-side in the layer model rather
than as higher and lower layers.

<figure>
  <img src="resources/fig3-software-layer-model.svg" alt="The v0.8.0 drone software layer model" width="820">
</figure>

Figure 3 — The v0.8.0 drone software layer model. Autonomy & AI (ROS 2) and
Flight & Vehicle Control (PX4) are co-equal application software that talk
through the Middleware & Communication layer beneath them.

The layers, top to bottom:

- Robotics Applications — the drone mission and reference
  applications.

- Application software (over the data fabric) — contains two equal
  groups: Autonomy & AI (ROS 2 nodes, perception / Vision AI) and Flight & Vehicle Control (PX4 autopilot with EKF2
  / uORB, MAVLink).

- Middleware & Communication — Zenoh (rmw_zenoh_cpp / zenoh-pico /
  zenohd), CDR / Micro-CDR serialization, inter-core RPMsg, and the
  MAVLink router.

- Real-time OS & BSP — Linux (A55), NuttX (PX4), Zephyr RTOS, and
  MCUboot secure boot.

- Sensors, Actuators & Hardware — cameras (MIPI-CSI), GNSS / IMU /
  optical flow / UWB, 100BASE-T1 (SJA1110 / TJA1103) and CAN,
  motors (DShot / PWM).

### Open-source flight stacks

The flight stack is the real-time software that runs on the flight
controller. The main open-source flight stacks are:

| Flight stack | Main use | Status | NXP hardware support | Language, RTOS, license |
|---|---|---|---|---|
| PX4 | Hobby, academic, commercial, and defense (autonomous) | Active | i.MX RT106x, i.MX RT117x, S32K1, S32K3, i.MX 95 (Cortex-M7), i.MX 8M Plus (Cortex-M) | C, C++; NuttX; BSD-3-Clause |
| ArduPilot | Hobby, commercial, and defense (autonomous) | Active | i.MX RT1176 (port to Zephyr in progress) | C++, C; ChibiOS; GPL-3.0 |
| Betaflight | Hobby (racing and freestyle) | Active | i.MX 95 (MR-NavQ95, 0.8.0), i.MX RT1176, i.MX RT1064 | C; GPL-3.0 |
| CogniPilot | Academic (autonomous) | Active | i.MX RT106x, i.MX RT117x, S32K1, S32K3, i.MX 95 (Cortex-M) | C; Zephyr; Apache-2.0 |
| INAV | Hobby (autonomous) | Active | None | C; GPL-3.0 |
| Paparazzi | Academic (autonomous) | Active | LPC2148 | C; GPL-2.0 |

PX4 and ArduPilot have the largest developer and user communities. Zephyr is
becoming a common RTOS foundation for these stacks: CogniPilot already runs on
Zephyr, PX4 on Zephyr is being developed with the i.MX RT1176 among the first
flight controllers, and ArduPilot on Zephyr has a first public proof of
concept on the i.MX RT1176. The NXP Robotics SDK provides Zephyr support on
the MR-NavQ95, MR-VMU-Tropic, and MR-MCXN-T1.

## 5. The communication fabric

The NXP Robotics SDK provides a unified data-sharing architecture across
Linux and microcontroller nodes while using the communication mechanism
best suited to each domain. Distributed sensor and application data are
exchanged through a Zenoh-based data plane, consisting of
rmw_zenoh_cpp for ROS 2 applications on the MR-NavQ95, zenohd as
the local Zenoh router, and zenoh-pico on resource-constrained
microcontroller nodes such as the MR-MCXN-T1. This
enables supported MCU-generated data to be consumed by Linux
applications as standard ROS 2 topics without requiring a user-developed
gateway application. Within the heterogeneous i.MX 95 device,
communication between the Cortex-A55 and Cortex-M7 cores is provided
through RPMsg, while MAVLink is used for flight-controller
telemetry, status, and command exchange.

<figure>
  <img src="resources/fig4-zenoh-fabric.svg" alt="The Zenoh-based ROS 2 fabric" width="820">
</figure>

Figure 4 — The Zenoh-based ROS 2 fabric. A microcontroller node using zenoh-pico
interoperates directly with ROS 2 on the MR-NavQ95 through zenohd and rmw_zenoh_cpp.

> Note: For the exact configuration and validation of the T1-node Zenoh link
> (px4_msgs install, static T1 IP, SJA-switch network fixes, zenoh_px4 client-mode
> setup, and verification with `ros2 topic echo`), see the
> [ROS 2 Multinode Communication guide](../../../platforms/mr-navq95/middleware/ros2/ros2-multinode.md).
> This document does not repeat those steps.

## 6. Reference architecture (drone)

The following reference architecture shows how the SDK components
combine for a drone. Solid boxes are available in v0.8.0; dashed/dimmed
boxes are planned for a later release.

The MR-NavQ95 hosts perception, AI, ROS 2, and connectivity on Linux
(A55) while running the PX4 flight stack on the real-time core (M7); an
MR-VMU-Tropic or an MR-VMU-RT1176 can serve as a dedicated flight
controller. Sensor nodes attach over 100BASE-T1 Ethernet, and the MR-ESC-AM32 drives the motors.

<figure>
  <img src="resources/fig5-drone-reference-architecture.svg" alt="Drone reference architecture" width="820">
</figure>

Figure 5 — Drone reference architecture. Solid = v0.8.0; dashed = planned.
Radar/LiDAR, SDR, and TSN/gPTP/DroneCAN are on the roadmap.

### Flexible flight-controller placement

Because the MR-NavQ95 is a heterogeneous i.MX 95 device, its Cortex-M7
real-time core runs the same PX4/NuttX flight stack as the
MR-VMU-Tropic and the MR-VMU-RT1176. So, the MR-NavQ95 can serve as the
companion computer and the flight controller in a single board.
Depending on drone complexity, the architecture can therefore be built
around a dedicated flight controller (MR-VMU-Tropic or MR-VMU-RT1176),
around the MR-NavQ95 alone (compute and flight control combined,
reducing board count, size, and weight), or around a dedicated flight
controller and the MR-NavQ95 together. Simpler or space-constrained
vehicles benefit from consolidating onto the MR-NavQ95, while more
complex or higher-assurance vehicles may prefer a dedicated
MR-VMU-Tropic or MR-VMU-RT1176 to keep the real-time flight control and
the companion compute on separate boards, which gives stronger fault
isolation between the two.

### Drone capability matrix (v0.8.0)

The capability matrix maps each software-layer component to the platform
that hosts it and its v0.8.0 status.

| Layer                                     | Component                                                                           | Platform                                         | v0.8.0      |
|-------------------------------------------|-------------------------------------------------------------------------------------|--------------------------------------------------|-------------|
| Applications                              | Reference apps (Hover / Gesture), Vision AI / eIQ                                    | MR-NavQ95 (+ Ara240)                             | Yes     |
| Application SW – Autonomy & AI            | ROS 2 (Jazzy), DDS, Zenoh                                                            | MR-NavQ95                                        | Yes     |
| Application SW – Flight & Vehicle Control | PX4                                                                                 | MR-NavQ95, MR-VMU-Tropic, MR-VMU-RT1176          | Yes     |
|                                           | Betaflight                                                                          | MR-NavQ95, MR-VMU-Tropic, MR-VMU-RT1176          | Planned |
|                                           | ArduPilot                                                                           | MR-NavQ95                                        | Planned |
| Middleware & Communication                | Zenoh (rmw_zenoh_cpp / zenoh-pico / zenohd), CDR / Micro-CDR, RPMsg, MAVLink router | (all)                                            | Yes     |
|                                           | TSN / gPTP, DroneCAN                                                                | MR-NavQ95, MR-MCXN-T1                            | Planned |
| Real-time OS & BSP                        | NuttX, Zephyr, Linux, MCUboot                                                       | MR-NavQ95, MR-VMU-Tropic, MR-VMU-RT1176, MR-MCXN-T1 | Yes     |
| Services & Drivers                        | MAVLink / Remote-ID, Camera (MIPI-CSI)                                              | MR-NavQ95                                        | Yes     |
|                                           | Ethernet (SJA1110 and TJA1103), Wi-Fi / BT / LTE, ESC (AM32)                          | MR-NavQ95, MR-ESC-AM32                           | Yes     |
|                                           | SDR (LA9310)                                                                        | MR-NavQ95                                        | Planned |
| Hardware                                  | MR-NavQ95, MR-VMU-Tropic, MR-VMU-RT1176, MR-ESC-AM32, MR-MCXN-T1, Ara240            | (all)                                            | Yes     |
|                                           | Radar / LiDAR, Dual Ara240                                                          | MR-NavQ95, sensors                               | Planned |

## 7. End-to-end data flows

This section describes the data flows that the SDK enables in v0.8.0.

### 7.1 Distributed sensor data (MR-MCXN-T1)

A sensor connected to an MR-MCXN-T1 node (optical flow, GNSS, the I/O
expander, or UWB) is encoded as a message and published over the Zenoh
fabric. On the compute host it can be consumed as a normal ROS 2 topic by a node on the MR-NavQ95 A55, and
on the flight-control side it can be consumed by a PX4 flight
controller.

<figure>
  <img src="resources/fig6-distributed-sensor-dataflow.svg" alt="Distributed sensor to ROS 2 data flow" width="840">
</figure>

Figure 6 — Distributed sensor to ROS 2 data flow.

The following table records which of these consumers are validated as of
the current release. It is the authoritative view of the supported
MR-MCXN-T1 sensor data paths — the MR-MCXN-T1 node validated setup
matrix.

| Setup variant | Data path | MR-MCXN-T1 OFLO (optical-flow shield) | MR-MCXN-T1 F9P / GNSS (F9P GNSS shield) | MR-MCXN-T1 IO (IO expander shield) | MR-MCXN-T1 UWB (SR250 UWB shield) |
|---------------|-----------|:----------------------------------:|:------------------------------------:|:-------------------------------:|:---------------------------------:|
| Routed Zenoh → ROS 2 and PX4 (MR-NavQ95) | T1 node → TCP client → Zenoh router (MR-NavQ95 Ubuntu / A55). Router serves both consumers at once: topics visible to ROS 2 on the A55 and routed over Ethernet to PX4 | ✅ | ✅ | ✅ | Preview |
| Routed Zenoh → ROS 2 only (MR-NavQ95, no PX4) | T1 node → TCP client → Zenoh router (MR-NavQ95 Ubuntu / A55) → ROS 2 on A55 (`ros2 topic list` / `ros2 topic echo`) — no PX4 connected | ✅ | ✅ | ✅ | Preview |
| Peer-to-Peer PX4 → MAVLink → QGC (MR-NavQ95 M7) | T1 node ↔ zenoh peer-to-peer PX4 (MR-NavQ95 M7) → MAVLink over RPMsg → mavlink-router (A55) → Ethernet LAN → QGroundControl on laptop | ✅ | ✅ | ✅ | Planned |
| Peer-to-Peer PX4 (MR-VMU-Tropic) | T1 node ↔ PX4 on MR-VMU-Tropic, zenoh peer-to-peer over T1 Ethernet | ✅ | ✅ | ✅ | Planned |
| Peer-to-Peer PX4 (MR-VMU-RT1176) | T1 node ↔ PX4 on MR-VMU-RT1176, zenoh peer-to-peer over T1 Ethernet | ✅ | ✅ | ✅ | Planned |

> Note: The configuration and verification steps for the MR-MCXN-T1 → MR-NavQ95 A55
> Zenoh link are documented in the
> [ROS 2 Multinode Communication guide](../../../platforms/mr-navq95/middleware/ros2/ros2-multinode.md); they are
> not repeated here.

### 7.2 Camera and Vision AI

The MR-NavQ95 provides two inference accelerators:

| | eIQ Neutron NPU | ARA-240 DNPU |
|---|---|---|
| Hardware | Built into the i.MX 95 | M.2 module in the top M.2 Key M slot |
| Runtime | eIQ Neutron SDK, TensorFlow Lite with the Neutron delegate | Ara runtime SDK (rt-sdk-ara2) |
| Model format | Quantized INT8 TensorFlow Lite | Precompiled `.dvm` models |
| Vision examples | YOLOv8, MoveNet pose | YOLOv8, YOLOX detection |
| Generative AI | Small language models (below about 1B parameters) | LLMs such as Qwen2.5-7B-Instruct and Qwen2.5-1.5B-Coder |
| Measured detection rate | YOLOv8n 37, YOLOX-s 15, YOLOv8x 3.3 inferences per second | YOLOv8n 298, YOLOX-s 154, YOLOv8x 16 inferences per second |

Two complementary views describe the Vision-AI data path. They serve
different purposes:

- Conceptual view (Figure 7) — shows the logical stages (capture,
  inference, post-process) and where inference is offloaded (Neutron NPU
  or Ara240). Use it to understand the flow at a glance and to see the
  accelerator choice.

- Concrete pipeline view (Figure 8) — shows an actual GStreamer /
  NNStreamer pipeline on the i.MX 95, mapping each processing function
  to the specific hardware accelerator that executes it. It can be used
  as a template when building or profiling a real pipeline.

<figure>
  <img src="resources/fig7-camera-vision-ai-conceptual.svg" alt="Conceptual camera-to-Vision-AI data flow" width="840">
</figure>

Figure 7 — Conceptual camera-to-Vision-AI data flow. Models run on the Neutron
NPU or the Ara240 module. See the eIQ Neutron NPU and ARA-240 DNPU Application
Notes.

Figure 8 shows an example pipeline for an object-detection model. Camera
frames are captured with libcamerasrc, corrected and rotated, then split
into an inference branch (downscale → tensor conversion → model
inference on the NPU → tensor sink → user post-processing) and a display
branch (colour conversion → overlay → display). Each block is annotated
with the i.MX 95 hardware accelerator that runs it (3D GPU, DPU, or
NPU); the AI model itself is generic and can be replaced with any
supported detector.

<figure>
  <img src="resources/fig8-vision-ai-pipeline.svg" alt="Example Vision-AI pipeline on the i.MX 95 (GStreamer + NNStreamer)" width="820">
</figure>

Figure 8 — Example Vision-AI pipeline on the i.MX 95 (GStreamer + NNStreamer).
Processing functions are mapped to the specific hardware accelerators; the AI
model name is generic.

> Note: For building and running the camera and Vision-AI pipeline (drivers,
> models, and the eIQ / Neutron and Ara240 runtimes), see the
> [Camera](../../../platforms/mr-navq95/application-notes/camera/index.md),
> [eIQ Neutron NPU](../../../platforms/mr-navq95/application-notes/eiq-neutron-npu/index.md), and
> [ARA-240 DNPU](../../../platforms/mr-navq95/application-notes/ara-240-dnpu/index.md) Application
> Notes in the SDK documentation. This document does not duplicate that content.

## Abbreviations

| Acronym | Description |
|---------|-------------|
| CAN | Controller Area Network |
| DDS | Data Distribution Service |
| DNPU | Discrete neural processing unit |
| ESC | Electronic speed controller |
| MIPI-CSI | Mobile Industry Processor Interface Camera Serial Interface |
| NPU | Neural processing unit |
| RPMsg | Remote Processor Messaging |
| ROS 2 | Robot Operating System 2 |
| RTOS | Real-time operating system |
| SDK | Software development kit |
| TSN | Time-Sensitive Networking |
| UWB | Ultra-wideband |

## References

- [Modular Drone Platform product page](https://www.nxp.com/design/design-center/development-boards-and-designs/MODULAR-DRONE-PLATFORM) — overview, documentation, software, tools, and ordering information
- [MR-NavQ95 Hardware Architecture and Reference Design](../../../platforms/mr-navq95/application-notes/hardware-overview/index.md)
- [MR-VMU-Tropic Hardware Architecture and Reference Design](../../../platforms/mr-vmu-tropic/application-notes/hardware-overview/index.md)
- [MR-VMU-RT1176 Hardware Architecture and Reference Design](../../../platforms/mr-vmu-rt1176/application-notes/hardware-overview/index.md)
- [MR-MCXN-T1 Hardware Architecture and Reference Design](../../../platforms/mr-mcxn-t1/application-notes/hardware-overview/index.md)
- [MR-ESC-AM32 Hardware Architecture and Reference Design](../../../platforms/mr-esc-am32-mcxa133/application-notes/hardware-overview/index.md)
- [Camera Application Note](../../../platforms/mr-navq95/application-notes/camera/index.md)
- [Automotive Ethernet Application Note](../../../platforms/mr-navq95/application-notes/ethernet/index.md)
- [eIQ Neutron NPU Application Note](../../../platforms/mr-navq95/application-notes/eiq-neutron-npu/index.md)
- [ARA-240 DNPU Application Note](../../../platforms/mr-navq95/application-notes/ara-240-dnpu/index.md)

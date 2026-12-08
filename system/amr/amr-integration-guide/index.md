# AMR Integration Guide

NXP Robotics SDK v0.8.0

The NXP Robotics SDK provides software, reference configurations, and
documentation for building distributed robotics systems using NXP
compute, real-time control, sensing, connectivity, and motor-control
platforms.

This guide presents the system-level architecture of an autonomous
mobile robot (AMR) built with NXP Robotics SDK v0.8.0. It explains how
the supported platforms work together, identifies the software and
communication mechanisms used between them, and describes the
end-to-end data paths validated for this release. Platform-specific
hardware setup, software installation, flashing, and configuration
procedures remain in the corresponding user manuals and application
notes, and in the robotics-autonomy repository.

NXP Robotics SDK v0.8.0 is the first release that adds an autonomy
(navigation) baseline for AMRs: ROS 2 Jazzy and a Nav2 navigation stack
running on the MR-NavQ95, delivered with reference robot
implementations.

The autonomy baseline is provided by the Autonomy Framework in the
robotics-autonomy repository: a collection of ready-to-install modules
for autonomous ROS 2 robots, with an installer that builds the modules
of a chosen robot into a working workspace. A module is a robot, a
reusable component (for example a planner or a sensor driver), or a set
of shared parameters. In v0.8.0 the framework covers navigation, with
the reference robots listed in Section 2.1.

The AMR architecture in this guide is a reference
integration baseline rather than a mandatory product architecture.
Individual products may use a subset of the platforms or replace
particular components according to their performance, safety, cost,
size, and fault-containment requirements.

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

A typical NXP AMR is built from the same two cooperating software
domains as other NXP robots, running across one or more boards:

- Compute domain (Linux / Application Processor) — the high-level
  "brain": ROS 2, the Nav2 navigation stack (mapping, localization,
  planning, and control), sensor drivers, the camera and vision
  pipeline, on-device AI inference, and connectivity. This runs on the
  Cortex-A cores of the MR-NavQ95 (i.MX 95), optionally accelerated by
  an Ara240 vision-AI NPU module.

- Real-time domain (RTOS / firmware) — the deterministic "reflexes":
  the robot base (wheel motor control and odometry) and the sensor and
  I/O nodes. The robot base controller is robot-specific; the
  MR-MCXN-T1 sensor/I-O nodes run Zephyr, and the Cortex-M7 core of the MR-NavQ95 is available for real-time services.

The two domains are joined by a common, ROS 2-native communication
fabric — ROS 2 over Zenoh on the Linux side, zenoh-pico on the
microcontroller nodes, and RPMsg between the cores of the i.MX 95 —
carried physically over 100BASE-T1 automotive Ethernet and the standard
sensor and device buses (MIPI-CSI, USB, SPI, I2C, UART). The robot base
receives velocity commands (`/cmd_vel`) and returns wheel odometry.

<figure>
  <img src="resources/fig1-software-domains.svg" alt="The two software domains of an NXP AMR and how they connect" width="820">
</figure>

Figure 1 — The two software domains of an NXP AMR and how they connect.

## 2. The platforms at a glance

The following hardware platforms are used in the AMR reference
architecture. The MR-NavQ95 is the robot computer; the other NXP
platforms are real-time nodes on the 100BASE-T1 fabric. The robot base
(chassis, motor drivers, and base controller) is robot-specific; v0.8.0
supports the reference robots listed in Section 2.1. For board
bring-up, flashing, and pin-level detail, follow the per-platform
documentation in the SDK repository (robotics-docs).

| Platform            | Silicon                            | Role in the system                                                                          | Domain(s)             |
|---------------------|------------------------------------|---------------------------------------------------------------------------------------------|-----------------------|
| MR-NavQ95           | i.MX 95 (A55, M7, and Neutron NPU) | Robot computer — navigation, perception, AI, ROS 2, connectivity                            | Compute and Real-time |
| MR-MCXN-T1          | MCX N947 (Cortex-M33)              | Sensor and I/O node on 100BASE-T1 Ethernet (GNSS, optical flow, I/O, UWB shields)           | Real-time             |
| Ara240 (add-on)     | Vision-AI NPU (M.2)                | Vision-AI accelerator for the MR-NavQ95                                                     | Compute               |
| Robot base          | Robot-specific                     | Wheel motor control, encoders, odometry; accepts `/cmd_vel`                                 | Real-time             |

> Note: The Ara240 is an optional companion NPU module on the MR-NavQ95 M.2
> connector. The i.MX 95 on-SoC Neutron NPU provides AI inference on its own; the
> Ara240 adds headroom for heavier vision workloads. See the
> [eIQ Neutron NPU](../../../platforms/mr-navq95/application-notes/eiq-neutron-npu/index.md) and
> [ARA-240 DNPU](../../../platforms/mr-navq95/application-notes/ara-240-dnpu/index.md) Application Notes.

### 2.1 Robots supported in v0.8.0

The Autonomy Framework is the same for every robot, plus a
small per-robot recipe (components, parameters, robot model, and launch
files). Three robot implementations are provided in v0.8.0:

| Robot                     | Type                                          | Real hardware | Simulation                     | Typical use                                                   |
|---------------------------|-----------------------------------------------|:-------------:|:------------------------------:|---------------------------------------------------------------|
| Waveshare UGV Rover       | Differential-drive rover with 2D LiDAR        | Yes       | Yes (Gazebo)               | Reference AMR on real hardware and in simulation               |
| CogniPilot B3RB           | Ackermann-steered rover                       | —             | Yes (Gazebo)               | Simulated Ackermann reference                                  |
| Nav2 loopback             | Minimal Nav2 loopback simulator               | —             | Yes                        | Quick start and framework check without sensors or a robot         |

> Note: The Autonomy Framework (the robot catalog, the robot and component
> recipes, and the installer scripts) is delivered through the robotics-autonomy
> repository, tagged and pinned to the SDK release baseline. Deployment from Git,
> APT packages, or local sources is supported. See the robotics-autonomy
> documentation for installation and per-robot instructions; this guide does not
> repeat those steps.

## 3. Hardware view

At the hardware level, an NXP AMR is organized around the MR-NavQ95
robot computer as the central compute hub, with navigation sensors
(2D LiDAR, cameras, IMU) attached directly, sensor/I-O nodes
distributed on automotive Ethernet, and a robot base that drives the
wheel motors.

<figure>
  <img src="resources/fig2-hardware-topology.svg" alt="AMR hardware topology (v0.8.0)" width="820">
</figure>

Figure 2 — AMR hardware topology (v0.8.0). The MR-NavQ95 hosts both the
Compute (A55) and Real-time (M7) domains; sensor nodes share a
100BASE-T1 Ethernet fabric; the robot base receives velocity commands from Nav2.
Dashed boxes are planned.

### Interconnects

| Interconnect                              | Where it is used                                         | Notes                                                                                                   |
|-------------------------------------------|----------------------------------------------------------|---------------------------------------------------------------------------------------------------------|
| 100BASE-T1 Ethernet (SJA1110 and TJA1103) | Between MR-NavQ95 and MR-MCXN-T1 nodes                   | The system data backbone; carries the Zenoh fabric between nodes. See the Ethernet Application Note.    |
| RPMsg                                     | Between the i.MX 95 A55 and M7 on the MR-NavQ95          | Inter-core messaging inside the robot computer.                                                         |
| MIPI-CSI                                  | Cameras → MR-NavQ95                                      | Camera capture into the vision pipeline. See the Camera Application Note.                               |
| USB / UART                                | 2D LiDAR, depth camera, robot base controller            | Sensor and base-controller links; the exact interface depends on the device and the robot.              |
| Serial / USB (robot-specific)             | MR-NavQ95 ↔ robot base controller                        | Carries velocity commands (`/cmd_vel`) to the base and odometry / IMU data back (Waveshare UGV Rover reference).  |
| CAN / CAN-FD                              | Robot base, auxiliary devices                            | Field bus for motor controllers and peripherals where the robot uses it.                                |
| SPI / I2C / UART                          | On-board sensors and peripherals                         | Standard MCU sensor buses on the MR-MCXN-T1 shields.                                                    |
| Wi-Fi / Bluetooth / LTE                   | MR-NavQ95                                                | Operator UI (RViz2), teleoperation, and fleet connectivity.                                             |

## 4. Software layer model

The NXP Robotics SDK is organized as a set of layered software building
blocks spanning compute, communication, real-time control, and hardware
platforms. For an AMR, the application software on the MR-NavQ95 is
made of three groups: Navigation & Localization (Nav2, SLAM, odometry),
Perception & AI (vision pipeline, eIQ inference, sensor-node topics), and Robot
integration (robot recipes, base driver, simulation and visualization).
These groups exchange information as ROS 2 topics and actions through
the underlying communication infrastructure.

<figure>
  <img src="resources/fig3-software-layer-model.svg" alt="The v0.8.0 AMR software layer model" width="820">
</figure>

Figure 3 — The v0.8.0 AMR software layer model.

The layers, top to bottom:

- Robotics Applications — the Nav2 navigation sample (map, localize,
  navigate), the reference robots, and Vision AI applications.

- Application software (ROS 2 Jazzy) — Navigation & Localization (Nav2
  planner, controller and behaviour-tree navigator, SLAM Toolbox, AMCL,
  odometry and EKF), Perception & AI (vision pipeline nodes, eIQ AI,
  MR-MCXN-T1 sensor-node topics), and Robot integration (robot recipes and launch,
  base driver, Gazebo, RViz2).

- Middleware & Communication — Zenoh (rmw_zenoh_cpp / zenoh-pico /
  zenohd), CDR / Micro-CDR serialization, inter-core RPMsg, TF2 and
  ROS 2 actions.

- Real-time OS & BSP — Linux (A55, Ubuntu), Zephyr RTOS, and MCUboot
  secure boot.

- Sensors, Actuators & Hardware — cameras (MIPI-CSI), 2D LiDAR, IMU and
  wheel encoders, GNSS, optical flow / UWB, wheel motors, 100BASE-T1 (SJA1110
  / TJA1103) and CAN-FD.

### 4.1 Autonomy Framework

Figure 4 shows the Autonomy Framework inside a running robot. The framework is
the same for every robot; only the per-robot recipe (components,
parameters, robot model, and launch files) changes. In simulation,
Gazebo replaces the hardware drivers and devices, so the same framework runs
unchanged against a simulated robot.

<figure>
  <img src="resources/fig9-amr-autonomy-stack.svg" alt="AMR Autonomy Framework on the MR-NavQ95" width="820">
</figure>

Figure 4 — AMR Autonomy Framework on the MR-NavQ95: applications, Nav2, world model,
and hardware drivers, with the main ROS 2 topics and the per-robot recipe.

| Level         | Components (v0.8.0)                                                     | Main ROS 2 interfaces                         |
|---------------|-------------------------------------------------------------------------|-----------------------------------------------|
| Applications  | RViz2 operator UI, NavigateToPose client, teleoperation                 | `/goal_pose`, `NavigateToPose` action, `/cmd_vel` |
| Navigation    | Nav2: BT navigator, planner (global costmap), controller (local costmap), behaviours (recovery), collision monitor (optional) | `/plan`, `/cmd_vel`                    |
| World model   | Odometry (wheel odometry, EKF), mapping and localization (SLAM Toolbox, AMCL), perception, robot model and TF | `/odom`, `/map`, `/tf`             |
| Hardware      | Base driver, LiDAR driver, camera driver, IMU driver, sensor-node topics | `/scan`, `/image`, `/imu`, `/joint_states`    |

## 5. The communication fabric

The AMR uses the same communication fabric as other NXP robots.
Distributed sensor and application data are exchanged through a
Zenoh-based data plane, consisting of rmw_zenoh_cpp for ROS 2
applications on the MR-NavQ95, zenohd as the local Zenoh router,
and zenoh-pico on resource-constrained microcontroller nodes such as
the MR-MCXN-T1. This enables supported
MCU-generated data to be consumed by the navigation stack as standard
ROS 2 topics without requiring a user-developed gateway application.
Within the i.MX 95 device, communication between the Cortex-A55 and
Cortex-M7 cores is provided through RPMsg.

<figure>
  <img src="resources/fig4-zenoh-fabric.svg" alt="The Zenoh-based ROS 2 fabric" width="820">
</figure>

Figure 5 — The Zenoh-based ROS 2 fabric. A microcontroller node using zenoh-pico
interoperates directly with ROS 2 on the MR-NavQ95 through zenohd and rmw_zenoh_cpp.

> Note: For the exact configuration and validation of the T1-node Zenoh link
> (static T1 IP, SJA-switch network fixes, zenoh client-mode setup, and
> verification with `ros2 topic echo`), see the
> [ROS 2 Multinode Communication guide](../../../platforms/mr-navq95/middleware/ros2/ros2-multinode.md).
> This document does not repeat those steps.

## 6. Reference architecture (AMR)

The following reference architecture shows how the SDK components
combine for an AMR. Solid boxes are available in v0.8.0; dashed/dimmed
boxes are planned for a later release.

The MR-NavQ95 hosts ROS 2, the Nav2 navigation stack, the sensor
drivers, perception, AI, and connectivity on Linux (A55). Navigation
sensors (2D LiDAR, cameras) attach directly to the MR-NavQ95; sensor
nodes attach over 100BASE-T1 Ethernet. The robot base controller
receives `/cmd_vel` commands and returns odometry. An operator sends
navigation goals from RViz2 or drives the robot manually through
teleoperation.

<figure>
  <img src="resources/fig5-amr-reference-architecture.svg" alt="AMR reference architecture" width="820">
</figure>

Figure 6 — AMR reference architecture. Solid = v0.8.0; dashed = planned.
VSLAM, depth camera and 3D LiDAR, additional T1 nodes (radar, BMS), an NXP motion controller, mobile manipulation, and TSN/gPTP are on the
roadmap.

### Flexible robot base

The navigation stack interacts with the robot base only through standard
ROS 2 interfaces: velocity commands (`/cmd_vel`) go to the base, and
odometry, IMU and joint-state data come back. An existing robot base
controller can therefore be kept and integrated through its own driver
node, as in the Waveshare UGV Rover reference. A dedicated NXP motion controller
(wheel motor control, encoders, odometry) connected over the T1 fabric
or CAN-FD is planned for a later release.

### AMR capability matrix (v0.8.0)

The capability matrix maps each software-layer component to the platform
that hosts it and its v0.8.0 status.

| Layer                                     | Component                                                                       | Platform                         | v0.8.0      |
|-------------------------------------------|---------------------------------------------------------------------------------|----------------------------------|-------------|
| Applications                              | Nav2 navigation sample (route planning and navigation with RViz2)               | MR-NavQ95                        | Yes     |
|                                           | Reference robots: Waveshare UGV Rover (real + simulated), CogniPilot B3RB (simulated), Nav2 loopback | MR-NavQ95, Gazebo        | Yes     |
|                                           | Vision AI / eIQ                                                                 | MR-NavQ95 (+ Ara240)             | Yes     |
|                                           | Mobile manipulation                                                             | MR-NavQ95                        | Planned |
| Application SW – Navigation & Localization | ROS 2 (Jazzy), Nav2 (planner, controller, BT navigator, behaviours)            | MR-NavQ95                        | Yes     |
|                                           | SLAM Toolbox, AMCL, odometry, EKF                                               | MR-NavQ95                        | Yes     |
|                                           | VSLAM (RealSense depth, learned features)                                       | MR-NavQ95                        | Planned |
| Application SW – Perception & AI          | Vision pipeline nodes, eIQ inference                                            | MR-NavQ95 (+ Ara240)             | Yes     |
| Application SW – Robot integration        | Robot catalog, robot / component recipes, installer (Git, APT, local sources)   | MR-NavQ95                        | Yes     |
|                                           | Gazebo simulation, RViz2                                                        | Host PC / MR-NavQ95              | Yes     |
| Middleware & Communication                | Zenoh (rmw_zenoh_cpp / zenoh-pico / zenohd), CDR / Micro-CDR, RPMsg              | (all)                            | Yes     |
|                                           | TSN / gPTP                                                                      | MR-NavQ95, MR-MCXN-T1            | Planned |
| Real-time OS & BSP                        | Linux (Ubuntu), Zephyr, MCUboot                                                 | MR-NavQ95, MR-MCXN-T1            | Yes     |
| Services & Drivers                        | Camera (MIPI-CSI), Ethernet (SJA1110 and TJA1103), Wi-Fi / BT / LTE               | MR-NavQ95                        | Yes     |
|                                           | 2D LiDAR, IMU and base drivers (per robot recipe)                               | MR-NavQ95                        | Yes     |
| Hardware                                  | MR-NavQ95, MR-MCXN-T1, Ara240                                                   | (all)                            | Yes     |
|                                           | Radar node, BMS node, NXP motion controller, Dual Ara240                        | MR-NavQ95, T1 nodes              | Planned |

## 7. End-to-end data flows

This section describes the data flows that the SDK enables for AMRs in
v0.8.0.

### 7.1 Navigation

The navigation data flow runs entirely on the MR-NavQ95 A55, except for
the robot base. The drivers publish LiDAR scans, IMU data and wheel
odometry; odometry (optionally fused with the IMU in an EKF) provides
the `odom → base_link` transform; SLAM Toolbox builds the map, or AMCL
localizes the robot in an existing map, and provides the
`map → odom` transform; Nav2 plans a path on the global costmap,
follows it with the controller on the local costmap, and sends velocity
commands to the robot base.

<figure>
  <img src="resources/fig10-navigation-dataflow.svg" alt="AMR navigation data flow" width="840">
</figure>

Figure 7 — AMR navigation data flow, from sensors to the robot base.

The following table records the navigation setups validated as of the
current release.

| Setup variant                         | Data path                                                                                  | Status      |
|---------------------------------------|--------------------------------------------------------------------------------------------|-------------|
| Waveshare UGV Rover — real robot                | LiDAR + odometry → SLAM / localization → Nav2 on MR-NavQ95 → `/cmd_vel` → Waveshare UGV Rover base; goals from RViz2 | Yes     |
| Waveshare UGV Rover — Gazebo simulation         | Simulated world in Gazebo → same Autonomy Framework → simulated base                         | Yes     |
| CogniPilot B3RB — Gazebo simulation   | Simulated Ackermann rover → same Autonomy Framework                                           | Yes     |
| Nav2 loopback                         | Nav2 loopback simulator → Nav2 on MR-NavQ95 (no sensors, no robot)                          | Yes     |

> Note: AMR bring-up and RViz2 navigation are part of the v0.8.0 system
> validation. Step-by-step instructions for installing the Autonomy Framework,
> selecting a robot, and running the navigation sample are in the
> robotics-autonomy repository.

### 7.2 Distributed sensor data (MR-MCXN-T1)

A sensor connected to an MR-MCXN-T1 node (optical flow, GNSS, the I/O
expander, or UWB) is encoded as a message and
published over the Zenoh fabric. On the MR-NavQ95 A55 it is consumed as
a normal ROS 2 topic, for example by a localization node.

<figure>
  <img src="resources/fig6-distributed-sensor-dataflow.svg" alt="Distributed sensor to ROS 2 data flow" width="840">
</figure>

Figure 8 — Distributed sensor to ROS 2 data flow.

| Setup variant | Data path | MR-MCXN-T1 OFLO (optical-flow shield) | MR-MCXN-T1 F9P / GNSS (F9P GNSS shield) | MR-MCXN-T1 IO (IO expander shield) | MR-MCXN-T1 UWB (SR250 UWB shield) |
|---------------|-----------|:----------------------------------:|:------------------------------------:|:-------------------------------:|:---------------------------------:|
| Routed Zenoh → ROS 2 (MR-NavQ95) | T1 node → TCP client → Zenoh router (MR-NavQ95 Ubuntu / A55) → ROS 2 on A55 (`ros2 topic list` / `ros2 topic echo`) | ✅ | ✅ | ✅ | Preview |

### 7.3 Camera and Vision AI

Two complementary views describe the Vision-AI data path. They serve
different purposes:

- Conceptual view (Figure 9) — shows the logical stages (capture,
  inference, post-process) and where inference is offloaded (Neutron NPU
  or Ara240). Use it to understand the flow at a glance and to see the
  accelerator choice.

- Concrete pipeline view (Figure 10) — shows an actual GStreamer /
  NNStreamer pipeline on the i.MX 95, mapping each processing function
  to the specific hardware accelerator that executes it. It can be used
  as a template when building or profiling a real pipeline.

<figure>
  <img src="resources/fig7-camera-vision-ai-conceptual.svg" alt="Conceptual camera-to-Vision-AI data flow" width="840">
</figure>

Figure 9 — Conceptual camera-to-Vision-AI data flow. Models run on the Neutron
NPU or the Ara240 module. See the eIQ Neutron NPU and ARA-240 DNPU Application
Notes.

Figure 10 shows an example pipeline for an object-detection model. Camera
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

Figure 10 — Example Vision-AI pipeline on the i.MX 95 (GStreamer + NNStreamer).
Processing functions are mapped to the specific hardware accelerators; the AI
model name is generic.

> Note: For building and running the camera and Vision-AI pipeline (drivers,
> models, and the eIQ / Neutron and Ara240 runtimes), see the
> [Camera](../../../platforms/mr-navq95/application-notes/camera/index.md),
> [eIQ Neutron NPU](../../../platforms/mr-navq95/application-notes/eiq-neutron-npu/index.md), and
> [ARA-240 DNPU](../../../platforms/mr-navq95/application-notes/ara-240-dnpu/index.md) Application
> Notes in the SDK documentation. This document does not duplicate that content.

## 8. Roadmap direction

The following items extend the AMR architecture in later releases. They
are shown as planned elements in the diagrams and are not part of the
v0.8.0 validated scope:

- Visual SLAM — RealSense-based VSLAM first, then learned features
  accelerated on the Neutron NPU and the Ara240.
- UWB navigation — UWB ranging from the MR-MCXN-T1 UWB shield fused with
  odometry for positioning, docking, and follow-me.
- NXP motion controller — wheel motor control, encoders, and odometry
  on an NXP MCU, connected over CAN-FD or the T1 fabric.
- Mobile manipulation — an arm and gripper on the AMR base.
- Deterministic networking — TSN and gPTP time synchronization on the
  T1 fabric.

## Abbreviations

| Acronym | Description |
|---------|-------------|
| AMCL | Adaptive Monte Carlo Localization |
| AMR | Autonomous mobile robot |
| BT | Behavior tree |
| CAN | Controller Area Network |
| DNPU | Discrete neural processing unit |
| EKF | Extended Kalman filter |
| LiDAR | Light detection and ranging |
| MIPI-CSI | Mobile Industry Processor Interface Camera Serial Interface |
| NPU | Neural processing unit |
| RPMsg | Remote Processor Messaging |
| ROS 2 | Robot Operating System 2 |
| RTOS | Real-time operating system |
| SDK | Software development kit |
| SLAM | Simultaneous localization and mapping |
| TSN | Time-Sensitive Networking |
| UWB | Ultra-wideband |
| VSLAM | Visual SLAM |

## References

- [Drone Integration Guide](../../drone/drone-integration-guide/index.md)
- [MR-NavQ95 Hardware Architecture and Reference Design](../../../platforms/mr-navq95/application-notes/hardware-overview/index.md)
- [MR-MCXN-T1 Hardware Architecture and Reference Design](../../../platforms/mr-mcxn-t1/application-notes/hardware-overview/index.md)
- [ROS 2 Setup](../../../platforms/mr-navq95/middleware/ros2/ros2-setup.md)
- [ROS 2 Multinode Communication](../../../platforms/mr-navq95/middleware/ros2/ros2-multinode.md)
- [Camera Application Note](../../../platforms/mr-navq95/application-notes/camera/index.md)
- [Automotive Ethernet Application Note](../../../platforms/mr-navq95/application-notes/ethernet/index.md)
- [eIQ Neutron NPU Application Note](../../../platforms/mr-navq95/application-notes/eiq-neutron-npu/index.md)
- [ARA-240 DNPU Application Note](../../../platforms/mr-navq95/application-notes/ara-240-dnpu/index.md)
- [Nav2 documentation](https://docs.nav2.org/)

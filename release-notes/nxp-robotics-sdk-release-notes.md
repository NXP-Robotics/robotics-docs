# NXP Robotics SDK — Release Notes

This document is the cumulative release notes record for the NXP Robotics SDK. Each release is
documented as a self-contained entry under [Releases](#releases), with the newest release
first.

---

## About the Robotics SDK

The NXP Robotics SDK provides validated software support across NXP robotics hardware platforms,
organized into two software domains:

- Real-time domain — flight and motion-control firmware (PX4 on NuttX, Zephyr RTOS, ESC
  firmware, System Manager, and the real-time control core)
- Compute domain (Linux/Application Processor) — the application-processor software stack
  (Linux BSP, U-Boot, ROS2, camera and vision pipeline, NPU inference, and connectivity)

Each release entry below lists the supported platforms, the capabilities enabled per platform, the
new features introduced, and the known limitations for that specific version.

## How to read this document

- Releases are listed newest-first. The latest release appears immediately below.
- Every release entry follows the same fixed structure, so features and limitations can be compared
  across versions.
- The capability matrix in each entry reflects the state of that release only.

---

## Releases

### v0.8.0

#### Overview

NXP Robotics SDK v0.8.0 delivers validated software support across five robotics hardware
platforms (MR-NavQ95, MR-VMU-Tropic, MR-VMU-RT1176, MR-MCXN-T1 + shield variants, and
MR-ESC-AM32), spanning both the Real-time and Compute domains.

- MR-VMU-RT1176 is a new supported platform in this release.
- Quick Start Guides are provided for each supported platform.
- Platform binaries are available for all five supported platforms.
- Test Plan and Test Report are available for this release.

#### Software components and versions

The following table lists the versions of the main software components integrated in this release.

| Domain | Component | Version | Notes |
| --- | --- | --- | --- |
| — | NXP Robotics SDK | v0.8.0 | Overall release version |
| Compute | Linux kernel / BSP | 6.18.37-2.1.0 | MR-NavQ95 |
| Compute | U-Boot | 2026.04 (3ace40bec40052243a4f94b0a261e14489b11259) | MR-NavQ95 bootloader |
| Compute | eIQ Neutron (BSP) | neutron 3.1.1; LiteRT Neutron delegate 2.1.0; TensorFlow Lite Neutron delegate 2.19.0 | Neutron NPU driver, firmware, and delegates from the i.MX Linux BSP 6.18.37-2.1.0 (MR-NavQ95) |
| Real-time | System Manager | 5b2ad2b0031dbd86dd818d87af3d83d1e3b79448 | MR-NavQ95 |
| Real-time | PX4 Autopilot | 1.17-based, with selected backports (bb2d81718a1488d0fbe306b23f119c6779b1a38e) | Flight-control stack (MR-NavQ95, MR-VMU-Tropic, MR-VMU-RT1176) |
| Real-time | NuttX RTOS | 12.12.0 (61ce713dfe7c4720ae6598598a86d734031af870) | Underlying RTOS for PX4 |
| Real-time | Zephyr RTOS | 4.4.99 (9d154099040d77c3c2abbce212a5806eeaa4e35f) | MR-NavQ95, MR-VMU-Tropic, MR-VMU-RT1176, MR-MCXN-T1 (+ shields) |
| Real-time | Betaflight | 2026.6.2 (54c6649a136d528db1fbec9ab0014252cf6a66e4) | MR-NavQ95 |
| Real-time | Robotics apps | 64682cbbb4acff91a0aaa86a3f79552da5bb8d1d | MR-MCXN-T1 (+ shields) |
| Real-time | ESC firmware (AM32) | 2.20 (7e6358dd2fadf1d41e3e367e0197a6b0042b25e3) | MR-ESC-AM32 |

#### Supported platforms and capabilities

MR-NavQ95 (i.MX 95 vehicle computer, A55 + M7) — Compute and Real-time
- Compute (Linux): Linux BSP 6.18.37-2.1.0.
- Vision Pipeline as ROS2 nodes, Smart Vision, and eIQ GenAI Flow validated.
- Standalone VSLAM (Intel RealSense D455).
- AMR navigation stack, provided by the standalone robotics-navigation repository.
- Real-time: PX4 on NuttX and Betaflight on the real-time control core.

MR-VMU-Tropic (Vehicle Management Unit) — Real-time
- PX4 NuttX flight stack fully validated.
- All Zephyr peripheral tests fully validated.

MR-VMU-RT1176 (Vehicle Management Unit on i.MX RT1176) — Real-time
- PX4 NuttX flight stack fully validated.
- All Zephyr peripheral tests fully validated.
- ESC pass-through and virtualization paths exercised.

MR-MCXN-T1 (+ shield variants) (sensor / IO node) — Real-time (Zephyr) with ROS2 sensor bridging
- Three shield variants validated (GNSS, IO, and OFLO).
- Zephyr applications and ROS2 virtualization paths validated across all three shields.
- SR250 UWB ranging (T1 Node) with ROS2 and Zenoh bridging to MR-NavQ95, provided as Early
  Availability.

MR-ESC-AM32 (electronic speed controller, MCXA) — Real-time (ESC firmware AM32 2.20)
- Boot, RC-PWM, DShot300, and DShot600 validated.
- Driven via MR-VMU-RT1176 pass-through.

Capability matrix

| Capability | MR-NavQ95 | MR-VMU-Tropic | MR-VMU-RT1176 | MR-MCXN-T1 | MR-ESC-AM32 |
| --- | :---: | :---: | :---: | :---: | :---: |
| Linux BSP (Compute) | Yes | — | — | — | — |
| Vision Pipeline (ROS2 nodes) | Yes | — | — | — | — |
| Smart Vision | Yes | — | — | — | — |
| eIQ GenAI Flow | Yes | — | — | — | — |
| AMR navigation (standalone repository) | Yes | — | — | — | — |
| PX4 (NuttX) | Yes | Yes | Yes | — | — |
| Betaflight | Yes | — | — | — | — |
| VSLAM (standalone) | Yes | — | — | — | — |
| Zephyr RTOS | — | Yes | Yes | Yes (3 shields) | — |
| ROS2 sensor bridging / virtualization | — | — | Yes | Yes | — |
| UWB ranging (SR250) | — | — | — | Early Availability | — |
| ESC firmware (DShot / PWM) | — | — | — | — | Yes (DShot300/600) |

Legend: Yes = enabled and validated · Early Availability = provided for evaluation, integration
validation not complete · — = not applicable.

#### New features

Robotics SDK
- Each downloaded or built image set now includes its license and SBOM files
  (`LICENSE`, `SBOM.spdx.json`, and, for PX4, `LICENSE-NuttX` and
  `SBOM-NuttX.spdx.json`) next to the binaries in `bin/<platform>/`.
- Removed "--no-venv" build option. This has been a no-op for a while now.
- Removed "--skip-preflight" build option. It is assumed that all packages
are already present on the build machine (handled via Docker builds).

Compute domain (Linux / Application Processor)
- Added support for the WM8962 codec found on the X-NAVQ95-IO expansion
board.
- TSN gPTP / PTP synchronization on the SJA1110 switch. (TARS-1029)
- Automatic network configuration script added to the MR-NavQ95 rootfs — bridge, VLANs, and TRX
  interfaces. (TARS-1037)
- AMR navigation stack — provided by the standalone
  [robotics-navigation](https://github.com/nxp-robotics/robotics-navigation) repository (formerly
  robotics-autonomy), which installs and launches a robot from a catalog of modules. Reference
  robot configurations in the catalog: Waveshare UGV Rover (real robot and Gazebo simulation),
  CogniPilot B3RB (Gazebo simulation only), and the Nav2 loopback simulator. The navigation stack
  is not yet fetched or built by `west sdk`; integration into the SDK and AMR navigation
  combined with VSLAM are planned for a later release.
- Platform image additions: MAVLink router and Remote-ID transmitter.
- U-Boot board configuration for MR-NavQ95.
- Vision Pipeline as ROS2 nodes — the `robotics-visionai-example` application provides a
  camera → inference vision pipeline exposed as ROS2 nodes, running object detection (for example,
  YOLOv8n INT8).
- eIQ GenAI Flow — generative-AI / LLM inference flow validated on MR-NavQ95.
- Smart Vision — the `imx_smart_vision` ROS2 (Jazzy) pipeline captures frames with libcamera and
  runs object detection (CPU or Neutron NPU), segmentation (CPU), or depth estimation (CPU).
  Delivered as the `imx-smart-vision_0.2.0_arm64.deb` package. See
  [Smart Vision](../capabilities/perception/smart-vision.md).
- Standalone VSLAM — GPU-accelerated visual SLAM demo (imx-hc-slam, derived from ORB-SLAM3) with
  an Intel RealSense D455 camera and ROS2 Jazzy nodes. Delivered as the
  `imx-vslam-navq95_2.0.0+ds-2_arm64.deb` package. VSLAM is not integrated with the AMR
  navigation stack in this release. See [VSLAM](../capabilities/navigation/vslam.md).

Core ownership and resource partitioning (i.MX 95 A55 ↔ M7)
- SCMI MISC control for M7 reset with an A55-request / M7-acknowledge handshake. (TARS-1023)
- Arming-aware safe reset of the M7 on MR-NavQ95. (TARS-996)
- M7 Ethernet driver crash prevention on A55/Linux reset. (TARS-814)
- GPIO and peripheral ownership moved to the M7: GPIO5 transferred from A55 to M7 (TARS-977),
  GPIO2 access removed from A55 (TARS-976), and LPTPM6 moved to M7, re-enabling the MR-NavQ95
  buzzer (TARS-1015).
- Board control IDs corrected via the MR-NavQ95 DTS. (TARS-1031)

Real-time domain (PX4, Zephyr, ESC)
- PX4 1.17 (NuttX) validated on MR-NavQ95, MR-VMU-Tropic, and MR-VMU-RT1176.
- MR-VMU-RT1176 support added — the i.MX RT1176 VMU variant is brought up and validated in this
  release: PX4 standard functionalities (TARS-821), Zephyr demos, and ESC pass-through.
- Zephyr applications validated on MR-VMU-Tropic, MR-VMU-RT1176, and all three MR-MCXN-T1 shields
  (GNSS, IO, OFLO) with ROS2 sensor bridging.
- Zephyr Ethernet/TSN changes integrated for MR-MCXN-T1 (TARS-827); GNSS-disciplined gPTP
  Grandmaster on MR-MCXN-T1 using the u-blox F9P (TARS-824).
- UWB (Ultra-Wideband) ranging on the MR-MCXN-T1 (T1 Node), Early Availability — SR250 UWB shield
  mounted on the T1 node (connected to MR-NavQ95) brought up. Integration validation is not
  complete.
- `dhcpv4_client` Zephyr sample enabled on MR-NavQ95 over the T1 link. (TARS-1004)
- MR-NavQ95, MR-VMU-Tropic, and MR-MCXN-T1: MCUboot serial recovery, so the
  Cortex-M application can be updated over a serial port with an MCUmgr
  client. The images carry an MCUboot hash but no signature; see
  <a href="../sdk/index.html#mcuboot-image-signing">MCUboot image signing</a>.
- ESC firmware (AM32 2.20) — DShot300 / DShot600 and PWM on MR-ESC-AM32 (also exercised via
  MR-VMU-RT1176 pass-through).

Cross-platform / validation
- End-to-end validation across all five supported platforms (MR-NavQ95, MR-VMU-Tropic,
  MR-VMU-RT1176, MR-ESC-AM32, MR-MCXN-T1 + GNSS/IO/OFLO shields) and both software domains,
  covering BSP, ROS2, camera, connectivity, NPU, VPU, PX4, Betaflight, Zephyr, ESC, and
  virtualization.

#### Fixed issues

The following issues found during v0.8.0 testing are fixed in this release.

MR-NavQ95
- High PX4 CPU load (about 90 % and higher) and sensor dropouts in flight. The MCUboot
  bootloader set a lower NOR flash SPI clock, which slowed M7 code execution. (TARS-1422)
- Betaflight SPI access after GPIO1 is no longer accessible from the M7: the ICM-45686 chip
  select is now driven by the LPSPI peripheral. (TARS-1302)

MR-VMU-Tropic
- The Zephyr `pwmLED` sample did not drive the RGB LED. (TARS-1097)

MR-VMU-RT1176
- Some Zephyr samples showed no boot banner after flashing. (TARS-1059)
- The Zephyr watchdog sample did not print its expected message. (TARS-1061)
- Some Zephyr samples took a long time to boot. (TARS-1145)

MR-MCXN-T1 (+ shield variants)
- Random CPU halts when running the ROS2 node images, caused by a corrupted gPTP Pdelay response
  buffer. (TARS-1421)
- The QDEC sample reported the position toggling between 0 and 355 degrees. The sample now
  documents the required encoder wiring on MR-MCXN-T1-IO. (TARS-1084)
- The Zenoh application note listed an incorrect default configuration for the OFLO node.
  (TARS-1342)

#### Known limitations

Limitations are grouped per platform, then split into Hardware and Software gaps.

MR-NavQ95

Hardware
- The ENETC Ethernet ports are split between the M7 and A55 cores, which is a functional-safety
  risk. (TARS-400)
- ARA240 needs active cooling, otherwise the i.MX 95 throttles at about 85 °C. A fan cable is
  available as MR-NAVQ95-FANCB.

Software
- The M7 waits for Linux to provide its filesystem, so it boots late. (TARS-342)
- The M7 core does not survive an A55 reboot or failure. (TARS-498)
- PX4 on MR-NavQ95 is built from a different commit than on the other boards. (TARS-343)
- The PX4 `reboot` command does not work; a full power-cycle is needed. (TARS-407)
- ROS2 topics are not published and appear only with `--no-daemon`. (TARS-1214)
- The Zephyr `magn_polling` and `pressure_polling` samples report the BMM350 magnetometer and
  BMP581 barometer as not ready. (TARS-1047, TARS-1048)
- Wi-Fi throughput drops on the 5 GHz band, for example when downloading PX4 logs over MAVLink.
  Periodic background scans pause transmission for several seconds. Workaround: use the 2.4 GHz
  band. (TARS-983)
- The device trees do not follow Linux community conventions.
- The System Manager does not separate resources properly between cores (for example, LPI2C4 is
  shared).

MR-VMU-Tropic (Board Rev C)

Software
- NuttX has no Ethernet driver for this board revision.

MR-VMU-RT1176

Software
- CAN does not work properly on PX4. (TARS-1195)
- Zenoh runs low on stack under virtualization. (TARS-1209)

MR-MCXN-T1 (+ shield variants)

Software
- MR-MCXN-T1-OFLO: the ROS2 node image can stop with a hard fault after about 10 minutes of
  continuous `zros topic echo optical_flow_raw`. A hard reset is needed to recover. (TARS-1657)
- MR-MCXN-T1-UWB: the shield is not yet calibrated, so the distance, AoA, and FoM values are not
  accurate. (TARS-1385, TARS-1396)

MR-ESC-AM32

Hardware
- ESC reconfiguration requires an additional Pixhawk 6X-RT as pass-through controller. (TARS-398)

### v0.7.0

#### Overview

NXP Robotics SDK v0.7.0 delivers validated software support across four robotics hardware
platforms (MR-NavQ95, MR-VMU-Tropic, MR-MCXN-T1, MR-ESC-AM32), spanning both the
Real-time and Compute domains.

- Quick Start Guides are provided for each supported platform.
- Platform binaries are available for all four supported platforms.
- Test Plan and Test Report are available for this release.

#### Software domains

Real-time domain (PX4, Zephyr, ESC, System Manager)

| Component | Description | Platforms |
| --- | --- | --- |
| PX4 Autopilot (NuttX) | Flight-control stack running on NuttX | MR-NavQ95 (real-time core), MR-VMU-Tropic |
| Zephyr RTOS | Sensor and peripheral firmware, shield-node applications | MR-MCXN-T1 (+ shields), MR-VMU-Tropic |
| Cerebri (CogniPilot) | ZROS integration apps that bridge shield sensors to ROS2 over the T1 link | MR-MCXN-T1 (+ shields) |
| ESC firmware (AM32) | Motor-control firmware; DShot / PWM protocols | MR-ESC-AM32 |
| System Manager | Low-level platform management and resource partitioning | MR-NavQ95 |

Compute domain (Linux / Application Processor)

| Component | Description | Platforms |
| --- | --- | --- |
| Linux BSP | Kernel 6.18.20-2.0.0, device trees, drivers | MR-NavQ95 |
| U-Boot | Bootloader | MR-NavQ95 |
| ROS2 | ROS2 middleware, install scripts, camera / vision nodes | MR-NavQ95 |
| Zenoh transport | Host ↔ board ROS2 connectivity over Zenoh (`rmw_zenoh`), including the ZROS → ROS2 bridge for MR-MCXN-T1 shield nodes over the T1 link | MR-NavQ95, MR-MCXN-T1 |
| Camera / Vision | MIPI-CSI camera pipeline and Vision AI example application | MR-NavQ95 |
| NPU Inference | ARA240 and Neutron NPU inference | MR-NavQ95 |
| Connectivity | SJA1110 Ethernet switch, Wi-Fi / Bluetooth, LTE PCIe modem | MR-NavQ95 |

#### Software components and versions

The following table lists the versions of the main software components integrated in this release.

| Domain | Component | Version | Notes |
| --- | --- | --- | --- |
| — | NXP Robotics SDK | v0.7.0 | Overall release version |
| Compute | Linux kernel / BSP | 6.18.20-2.0.0 | MR-NavQ95 |
| Compute | Host OS | Ubuntu 24.04 LTS | Application-processor user space (MR-NavQ95) |
| Compute | ROS2 | 0.11.0-1noble.20260903.093452 | ROS2 middleware and nodes |
| Compute | U-Boot | 2026.04 | MR-NavQ95 bootloader |
| Real-time | PX4 Autopilot | 1.17.0 (1cc2589cd20ca0c01d1de63d4287ceeeca52bf71 (MR-VMU-Tropic) / d09136b174db99e598095ce9255c52d203e668df (MR-NavQ95)) | Flight-control stack (MR-NavQ95, MR-VMU-Tropic) |
| Real-time | NuttX RTOS | 12.12.0 | Underlying RTOS for PX4 |
| Real-time | Zephyr RTOS | 4.4.0+ | MR-MCXN-T1 (+ shields), MR-VMU-Tropic |
| Real-time | Cerebri (CogniPilot) | ZROS integration apps | MR-MCXN-T1 shield nodes (OFLO, GNSS, IO) |
| Real-time | ESC firmware (AM32) | 2.20 | MR-ESC-AM32 |
| Compute | eIQ Neutron SDK | 3.1.2 | Neutron NPU inference stack (MR-NavQ95) |
| Compute | Ara SDK | 3.0 | ARA240 NPU runtime (rt-sdk-ara2, MR-NavQ95) |

#### Supported platforms and capabilities

MR-NavQ95 (i.MX 95 vehicle computer) — Compute and Real-time
- Compute (Linux): Linux BSP 6.18.20-2.0.0; ROS2; MIPI-CSI camera pipeline and Vision AI example app.
- ROS2 connectivity: host ↔ board ROS2 communication over Zenoh (`rmw_zenoh`).
- Connectivity: SJA1110 Ethernet switch; Wi-Fi and Bluetooth; LTE PCIe modem.
- AI / NPU inference: ARA240 and Neutron NPU validated. In NXP benchmarks on MR-NavQ95, ARA240
  delivers about 5× to 10× the inference rate of Neutron, depending on the model (for example
  YOLOv8n 298 vs 37 inferences per second, YOLOX-s 154 vs 15, YOLOv8x 16 vs 3.3).
- Real-time: PX4 on NuttX running on the real-time control core.

MR-VMU-Tropic (flight controller) — Real-time
- PX4 NuttX flight stack fully validated.
- All Zephyr peripheral tests fully validated.

MR-MCXN-T1 (+ shield variants) (sensor / IO node) — Real-time (Zephyr / Cerebri) with ROS2 sensor bridging
- Three shield variants validated (GNSS, IO, and OFLO).
- Zephyr peripheral applications for board / peripheral validation.
- Cerebri (CogniPilot) integration apps (OFLO, GNSS, IO) that bridge shield sensors to a
  ROS2 system over Zenoh via the T1 Ethernet link (ZROS → ROS2).

MR-ESC-AM32 (electronic speed controller) — Real-time (ESC firmware)
- Boot and PWM validated.
- DShot300 and DShot600 supported.
- DShot150 and BDShot150 are not supported on MR-ESC-AM32 because the AM32 main code does
  not implement DShot150.

Capability matrix

| Capability | MR-NavQ95 | MR-VMU-Tropic | MR-MCXN-T1 | MR-ESC-AM32 |
| --- | :---: | :---: | :---: | :---: |
| Linux BSP (Compute) | Yes | — | — | — |
| ROS2 | Yes | — | Sensor bridge | — |
| ROS2 over Zenoh (`rmw_zenoh`) | Yes | — | Yes (ZROS → ROS2) | — |
| Camera (MIPI-CSI) | Yes | — | — | — |
| NPU inference (ARA240 and Neutron) | Yes | — | — | — |
| Connectivity (SJA1110 / Wi-Fi+BT / LTE) | Yes | — | — | — |
| PX4 (NuttX) | Yes | Yes | — | — |
| Zephyr RTOS | — | Yes | Yes (3 shields) | — |
| Cerebri (CogniPilot) | — | — | Yes (3 shield apps) | — |
| ESC firmware (DShot / PWM) | — | — | — | Yes (DShot300/600) |

Legend: Yes = enabled and validated · — = not applicable.

#### New features

Compute domain (Linux / Application Processor)
- ROS2 support on MR-NavQ95, including ROS2 install-script integration into the platform
  image and a ROS-ready image variant.
- Host ↔ board ROS2 connectivity over Zenoh (`rmw_zenoh`), including the ZROS → ROS2 bridge that
  carries MR-MCXN-T1 shield-sensor data to a ROS2 system over the T1 Ethernet link.
- MIPI-CSI camera pipeline enabled and validated on MR-NavQ95. Four camera sensors are supported:
  - IMX708 (official Raspberry Pi Camera Module 3) — recommended default choice.
  - IMX477 — when image quality and optics matter most (already supported on FRDM).
  - IMX219 — for lowest-cost platforms (already supported on FRDM).
  - NXP EXPI-OS08A20 — OmniVision OS08A20 8-megapixel color CMOS sensor.
- Vision AI example application with runtime model and camera selection. The Vision AI demo is
  validated with the NXP EXPI-OS08A20 camera.
- NPU inference on both ARA240 and Neutron, with object-detection models (YOLOv8 / YOLOX).
- Connectivity stack: SJA1110 Ethernet switch, Wi-Fi / Bluetooth, and LTE PCIe modem support.
- Platform image composition additions, including a MAVLink router and a Remote-ID transmitter.
- U-Boot board configuration for MR-NavQ95.
- Docker-based build support for the SDK.
- Improved Setup / Quick Start documentation: step-by-step flashing guides, hardware photos,
  boot-switch and power-cycle instructions, and software bill-of-materials in the release images.

Real-time domain (PX4, Zephyr, Cerebri, ESC)
- PX4 flight stack (NuttX) validated on MR-NavQ95 and MR-VMU-Tropic.
- Zephyr RTOS applications validated on MR-VMU-Tropic and on the three MR-MCXN-T1 shield variants
  (GNSS, IO, OFLO).
- Cerebri (CogniPilot) integration apps on MR-MCXN-T1 (OFLO, GNSS, IO) that bridge shield
  sensors to a ROS2 system over Zenoh (ZROS → ROS2) across the T1 link.
- ESC firmware (AM32) with DShot300 / DShot600 and PWM support on MR-ESC-AM32.
- PX4 command-line tooling enhancements (GPIO system command).

Cross-platform / validation
- End-to-end validation across all four supported platforms and both software domains, covering
  BSP, ROS2, camera, connectivity, NPU inference, PX4, Zephyr, and ESC.

#### Known limitations

Limitations are grouped per platform, then split into Hardware and Software gaps.

MR-NavQ95

Hardware
- The current design partitions the Ethernet ENETC interfaces between the M7
  (real-time) and A55 (application) cores; achieving functional-safety compliance may require
  software changes, including redesign of selected components and interfaces. (TARS-400)
- Thermal Management: System designers should account for overall thermal management. In particular,
  ARA240 modules require active cooling and include a separate 5V cooling fan with its own connector.
  When an ARA240 DNPU is running inference workloads, it generates heat that, if not adequately
  managed, can raise the temperature of the i.MX95 on the MR-NavQ95 board. The MPU is configured to
  activate thermal protection at approximately 85 °C, allowing the i.MX95 to reduce its clock
  frequency and prevent overheating. This expected behavior may reduce performance during sustained
  inference workloads when cooling is inadequate.
  System designers are responsible for ensuring adequate thermal management for the intended
  deployment. In enclosed or stationary installations with limited airflow, consider cooling fans or
  other active cooling to provide sufficient airflow and keep the board below its throttling
  threshold, thereby maintaining full inference performance. (TARS-476, TARS-490)
- ARA240 cable adapter for NavQ95: The cooling fan on the current ARA2-M2-16G-GT (ARA240 16 GB M.2
  Module) EVK can be powered from any suitable 5V source in the system. For convenience, a cable
  adapter is available from NXP and listed as an accessory on the MR-NavQ95-KIT webpage.
  P/N: MR-NAVQ95-FANCB

Software
- Linux: device trees do not fully adhere to Linux community standards (e.g. wrong DT node ordering,
  redundant / commented-out nodes left in the DTS).
- U-Boot: no dedicated board support — software currently relies on the MX95-19×19-EVK board
  support; users cannot build U-Boot binaries for MR-NavQ95 without Yocto. (TARS-331)
- U-Boot: GCC 13 (Ubuntu PoC) is incompatible with GCC 15 (Yocto); resolution is to upgrade to
  Ubuntu 26.04 (GCC 15) in a future release. (TARS-270)
- Networking: the SJA1110 switch uses a DSA (Distributed Switch Architecture) conduit, so TCP
  checksum offload is not applied across the `end1` → SJA switch → `trx*` forwarding path; plan for
  this when configuring the Ethernet stack. (TARS-505)
- PX4 / M7: PyOCD flashing of the M7 image is unstable and requires multiple runs. (TARS-326)
- PX4 / M7: flashing the PX4 image with pyOCD interferes with the SPI bus while an MR-MCXN-T1
  (T1) node is connected to the SJA1110 switch — the flash halts during the erase step with a
  "core #0 is not halted" error. Disconnect the T1 node(s) from the SJA1110 switch before flashing
  the M7 PX4 image. (TARS-815)
- PX4 / M7: M7 depends on Linux for its filesystem, leading to delayed boot. (TARS-342)
- PX4 / M7: different software configuration (SHA commit) than the other supported PX4
  platforms. (TARS-343)
- PX4 / M7: The PX4 `reboot` command and A55/Linux reboot recovery are currently not supported —
  the M7 and A55 do not properly re-initialize shared resources after a reboot, so a full
  power-cycle of the SoC is required instead. Enablement of software-triggered reboot recovery is
  planned for a future release.
- System Manager: insecure / improper resource partitioning between M33 / M7 / AP-NS — e.g.
  LPI2C4 is accessible from M33, M7 and AP-NS simultaneously.

MR-VMU-Tropic

Hardware
- UART3 is designated at AUX instead of TELEM as it does not support hardware based flow control as per PX4 specifications.
  (TARS-404)

Software
- No Ethernet driver is available in NuttX for this board revision.

MR-MCXN-T1 and Shields

Hardware
- MR-MCXN-T1-GNSS: shield unusable (shorted out) without removal of DNP resistors. (TARS-396)
- MR-MCXN-T1-GNSS: BMM350 magnetometer Z-axis failure without a hardware rework (resistor addition).
  (TARS-397)

Software
- Magnetometer and barometer sensor data are not available as ROS2 nodes, blocked by I3C bus
  driver, and signals being alternatively allocated to LPUART. Optical-flow and GNSS data
  are available to a ROS2 system via the Cerebri ZROS → ROS2 bridge over the T1 link.
  (TARS-391, TARS-392, TARS-397)
- MR-MCXN-T1-UWB: the shield is not yet calibrated so the distance, AoA and FoM values are not accurate.(TARS-1385, TARS-1396).

MR-ESC-AM32

Hardware
- Re-configuration of the ESC (for new motors, protocols, etc.) requires reprogramming/configuring a  Pixhawk
  6X-RT controller as a pass-through interface. (TARS-398)

Software
- The AM32 upstream code does not implement the DShot150 / BDShot150 protocol, so likewise these
  cannot be configured on MR-ESC-AM32. (TARS-340)

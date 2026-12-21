# Resources

The NXP Robotics SDK is developed openly on GitHub under the
[NXP-Robotics](https://github.com/NXP-Robotics) organization. This page provides a
reference to the repositories, documentation, and hardware design resources that make
up the SDK, illustrating how these resources are organized and maintained.

These resources are managed automatically by the SDK and do not normally need to be
accessed, downloaded, or managed individually by users. The links are provided for
reference, transparency, and developers who wish to explore the underlying components.

Repository links typically display the default branch. To inspect resources associated
with a specific SDK release, select the corresponding release tag (for example,
`robotics_0.8.0-rc1`) or release branch.

## SDK and documentation

| Repository | Contents |
| --- | --- |
| [robotics-sdk](https://github.com/NXP-Robotics/robotics-sdk) | SDK integration and release layer: west manifests that pin every component revision, per-platform build definitions, and the `west sdk` commands to download pre-built images or build them from source |
| [robotics-docs](https://github.com/NXP-Robotics/robotics-docs) | Sources of this documentation site |

## Real-time firmware

These repositories are fetched by `west sdk build` for the selected platform and stack.

| Repository | Contents | Platforms |
| --- | --- | --- |
| [robotics-PX4-Autopilot](https://github.com/NXP-Robotics/robotics-PX4-Autopilot) | PX4 flight stack with NXP board support and fixes | MR-NavQ95, MR-VMU-Tropic, MR-VMU-RT1176 |
| [robotics-NuttX](https://github.com/NXP-Robotics/robotics-NuttX) | NuttX RTOS used by PX4 (PX4 submodule) | MR-NavQ95, MR-VMU-Tropic, MR-VMU-RT1176 |
| [robotics-zephyr-rtos](https://github.com/NXP-Robotics/robotics-zephyr-rtos) | Zephyr RTOS with NXP board support, used for the Zephyr samples and applications | MR-NavQ95, MR-VMU-Tropic, MR-VMU-RT1176, MR-MCXN-T1 |
| [robotics-apps](https://github.com/NXP-Robotics/robotics-apps) | Zephyr applications: MR-MCXN-T1 ROS 2 sensor nodes and the ESC pass-through image | MR-MCXN-T1, MR-VMU-RT1176 |
| [robotics-am32](https://github.com/NXP-Robotics/robotics-am32) | AM32 ESC firmware with MCXA support | MR-ESC-AM32 |
| [robotics-am32-bootloader](https://github.com/NXP-Robotics/robotics-am32-bootloader) | AM32 ESC bootloader | MR-ESC-AM32 |
| [robotics-mcuboot](https://github.com/NXP-Robotics/robotics-mcuboot) | MCUboot bootloader for the real-time core, built against the shared Zephyr tree | MR-NavQ95, MR-VMU-Tropic, MR-VMU-RT1176, MR-MCXN-T1 |
| [robotics-betaflight](https://github.com/NXP-Robotics/robotics-betaflight) | Betaflight flight controller firmware with NXP board support | MR-NavQ95 |
| [robotics-betaflight-config](https://github.com/NXP-Robotics/robotics-betaflight-config) | Betaflight board and target configurations (Betaflight submodule) | MR-NavQ95 |

## Linux image (MR-NavQ95)

The MR-NavQ95 Linux image is built with Yocto from these repositories. The
pre-built image is available through `west sdk download`.

| Repository | Contents |
| --- | --- |
| [robotics-linux-manifest](https://github.com/NXP-Robotics/robotics-linux-manifest) | repo manifest that selects the Yocto layers and revisions for the image |
| [meta-nxp-robotics](https://github.com/NXP-Robotics/meta-nxp-robotics) | Yocto layer with the MR-NavQ95 machine, image recipes, and robotics packages |
| [robotics-linux](https://github.com/NXP-Robotics/robotics-linux) | Linux kernel |
| [robotics-uboot](https://github.com/NXP-Robotics/robotics-uboot) | U-Boot bootloader |
| [robotics-sm](https://github.com/NXP-Robotics/robotics-sm) | i.MX 95 System Manager firmware |
| [robotics-visionai-example](https://github.com/NXP-Robotics/robotics-visionai-example) | Vision AI example application |
| [autoivnsw_sja1110_linux](https://github.com/NXP-Robotics/autoivnsw_sja1110_linux) | SJA1110 Ethernet switch Linux driver |
| [rpmsgfs-server](https://github.com/NXP-Robotics/rpmsgfs-server) | RPMsg file-system server that gives the real-time core access to Linux storage |
| [rpmsgexport](https://github.com/NXP-Robotics/rpmsgexport) | Utility that exposes RPMsg endpoints to Linux user space |

## Robotics applications (MR-NavQ95)

These ROS 2 source repositories run on the MR-NavQ95 Linux image. They are fetched
with `west sdk update --platform mr-navq95 --stack <stack>`.

| Repository | Contents | Stack |
| --- | --- | --- |
| [robotics-navigation](https://github.com/NXP-Robotics/robotics-navigation) | Navigation stack: ready-to-install ROS 2 modules for autonomous robots and the manager that installs and launches them | `navigation` |
| [robotics-smart-vision](https://github.com/NXP-Robotics/robotics-smart-vision) | Smart Vision ROS 2 nodes: camera acquisition and AI perception (object detection, depth estimation, semantic segmentation) | `smart-vision` |

## Tools

| Repository | Contents |
| --- | --- |
| [pyOCD](https://github.com/NXP-Robotics/pyOCD) | pyOCD fork with i.MX 95 support, used to flash the MR-NavQ95 real-time core |

## Hardware design files

Schematics, board layout, bill of materials, and hardware references for each
platform.

| Repository | Platform |
| --- | --- |
| [MR-NAVQ95](https://github.com/NXP-Robotics/MR-NAVQ95) | MR-NavQ95 |
| [MR-VMU-TROPIC](https://github.com/NXP-Robotics/MR-VMU-TROPIC) | MR-VMU-Tropic |
| [NXP-FMUMRT](https://github.com/NXP-Robotics/NXP-FMUMRT) | MR-VMU-RT1176 (FMU module and carrier board design files) |
| [X-MR-VMU-RT1176-Mech](https://github.com/NXP-Robotics/X-MR-VMU-RT1176-Mech) | MR-VMU-RT1176 (mechanical design files) |
| [mr_mcxn_t1_hub](https://github.com/NXP-Robotics/mr_mcxn_t1_hub) | MR-MCXN-T1 |
| [MR-ESC-AM32](https://github.com/NXP-Robotics/MR-ESC-AM32) | MR-ESC-AM32 |

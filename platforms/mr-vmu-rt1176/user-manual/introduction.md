# Introduction

The MR-VMU-RT1176 is the real-time vehicle management unit (VMU) reference design of the NXP Mobile Robotics family. It is a compact flight and vehicle controller that follows the Pixhawk FMUv6X-RT open standard and is built around an NXP i.MX RT1176 dual-core crossover MCU. It provides the real-time control, sensing, and networking functions of a drone, rover, or other mobile robot, and is intended as a validated starting point that customers can evaluate, reproduce, and adapt for their own vehicles.

The i.MX RT1176 combines an Arm Cortex-M7 core running at up to 1 GHz with an Arm Cortex-M4 core running at up to 400 MHz and 2 MB of on-chip SRAM. The board runs the PX4 flight stack on the NuttX RTOS, or Zephyr RTOS-based applications such as CogniPilot.

The design is modular: a pluggable flight management unit module (FMUM-RT117x) with the processor, flash, and on-board sensors, a vibration-damped IMU board, and the NXP carrier board (FMUVxX-RT117X-BASE-T1). The carrier board adds 100BASE-T1 automotive Ethernet, a third CAN-FD bus, a second NXP EdgeLock SE051 secure element with an NFC antenna interface, and 12 PWM outputs driven directly by the i.MX RT1176.

This user manual describes the board hardware, how to prepare the firmware images, how to flash the board, and how to run the flight stack. The connectors and on-board devices are documented in [Getting to know the hardware](hardware.md); the hardware architecture is described in the [MR-VMU-RT1176 Hardware Architecture and Reference Design](../application-notes/hardware-overview/index.md).

## NXP Robotics SDK and upstream open-source software

NXP embraces an open-source development model and actively participates in the communities behind the software used by this product. The NXP Robotics SDK provides a curated and validated set of software components, tools, and documentation that have been tested together on this hardware platform.

NXP regularly contributes improvements and fixes back to upstream repositories. Because contributions are made on a scheduled basis, the latest upstream code and the version included in the NXP Robotics SDK may not always be identical. The SDK release is recommended for users seeking a tested and supported configuration, while advanced users may choose to work directly with the upstream project and its latest features.

The MR-VMU-RT1176 is also supported upstream by the PX4 maintenance and test teams as the [NXP MR-VMU-RT1176 flight controller](https://docs.px4.io/v1.17/en/flight_controller/nxp_mr_vmu_rt1176.html), and by Zephyr RTOS as the `vmu_rt1170` board.

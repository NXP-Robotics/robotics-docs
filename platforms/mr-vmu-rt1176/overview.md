# MR-VMU-RT1176 overview

The MR-VMU-RT1176 is the real-time vehicle management unit (VMU) reference design of the NXP
Mobile Robotics family. It is a compact, lightweight flight and vehicle controller that follows the
Pixhawk FMUv6X-RT open standard, built around an NXP i.MX RT1176 dual-core crossover MCU. It
provides the real-time control, sensing, and networking functions of a drone, rover, or other
mobile robot, and is intended as a validated starting point that customers can evaluate, reproduce,
and adapt for their own vehicles.

The i.MX RT1176 is an NXP crossover MCU that combines an Arm Cortex-M7 core running at up to 1 GHz
with an Arm Cortex-M4 core running at up to 400 MHz and 2 MB of on-chip SRAM. On the MR-VMU-RT1176
it executes from 64 MB of external octal SPI NOR flash and runs the PX4 flight stack on the NuttX
RTOS, or Zephyr RTOS-based applications such as CogniPilot.

The design is modular. A pluggable flight management unit module (FMUM-RT117x), carrying the
i.MX RT1176, a vibration-damped IMU board, and on-board sensors, plugs into the NXP carrier board
(FMUVxX-RT117X-BASE-T1) through the Pixhawk Autopilot Bus connectors. Compared with a standard
Pixhawk FMUv6X-RT carrier board, the NXP carrier board adds 100BASE-T1 automotive Ethernet, a third
CAN-FD bus, and a second NXP EdgeLock SE051 secure element with an NFC antenna interface, and
removes the separate I/O processor so that all 12 PWM outputs are driven directly by the
i.MX RT1176.

## Functional block diagram

<figure>
  <img src="resources/mr-vmu-rt1176-block-diagram.png" alt="MR-VMU-RT1176 functional block diagram" width="840">
</figure>

Figure 1. MR-VMU-RT1176 functional block diagram

## Main components

The reference design integrates the following main NXP components and interfaces:

- i.MX RT1176 crossover MCU (Arm Cortex-M7 at 1 GHz and Arm Cortex-M4 at 400 MHz) on the FMUM-RT117x module
- 64 MB octal SPI NOR flash and FRAM for configuration data
- Triple-redundant IMUs and dual barometers on separate, independently powered sensor domains, with a vibration-isolated and temperature-controlled IMU board
- NXP EdgeLock SE051 secure elements on the FMU module and on the carrier board, with NFC antenna interface
- Three CAN-FD buses through NXP TJA1462 CAN signal improvement (CAN SIC) transceivers
- 100BASE-T1 automotive Ethernet through the NXP TJA1103 PHY
- 12 PWM outputs, 8 of them with DShot support, and RC inputs for SBUS, PPM, and DSM receivers
- Three telemetry UARTs with flow control, an additional UART and I2C port, two GPS ports, and an external SPI bus
- Dual redundant power inputs with SMBus battery monitoring, plus USB-C
- SWD and serial console through the Pixhawk Debug Full connector

NXP also provides the complete hardware Bill of Materials and design files, enabling customers to
evaluate, reproduce, and customize the reference platform for their own products.

For overview information, documentation, software, tools, and ordering details, see the
[MR-VMU-RT1176 product page](https://www.nxp.com/design/design-center/development-boards-and-designs/VEHICLE-MANAGEMENT-UNIT)
on the NXP web site.

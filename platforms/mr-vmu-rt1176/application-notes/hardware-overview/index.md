# MR-VMU-RT1176 Hardware Architecture and Reference Design

The MR-VMU-RT1176 is the real-time vehicle management unit (VMU) reference design of the NXP Mobile Robotics family. It follows the Pixhawk FMUv6X-RT open standard and is built around an NXP i.MX RT1176 dual-core crossover MCU, providing the real-time control, sensing, and networking functions of a drone, rover, or other mobile robot. This application note describes the system hardware architecture, the main functional subsystems, and the hardware integration considerations for engineers designing the MR-VMU-RT1176 into a product.

This document is hardware focused. It describes the architecture and the role of each subsystem rather than the pin-level connector detail. For connectors, power ratings, and the debug pinout, see [Getting to know the hardware](../../user-manual/hardware.md). The flight-stack bring-up and configuration are covered in the [MR-VMU-RT1176 flight stack documentation](../../flight-stack/px4/px4-documentation.md) and the NXP Robotics SDK documentation.

<figure>
  <img src="resources/rt1176-drone-system.png" alt="Typical drone system using MR-VMU-RT1176" width="840">
</figure>

Figure 1. Typical drone system using MR-VMU-RT1176

## 1. Introduction

The MR-VMU-RT1176 is NXP's open-source reference design for the Pixhawk FMUv6X-RT standard, designed in collaboration with industry partners, the NXP Mobile Robotics team, and the PX4 team. As a reference and evaluation design, it is intended to be replicated, modified, or integrated in production volume by others; third-party manufacturers provide this or derivative commercial products.

The design takes advantage of several Pixhawk open standards: the [FMUv6X-RT standard (DS-020)](https://github.com/pixhawk/Pixhawk-Standards/blob/master/DS-020%20Pixhawk%20Autopilot%20v6X-RT%20Standard.pdf), the [Pixhawk Autopilot Bus standard (DS-010)](https://github.com/pixhawk/Pixhawk-Standards/blob/master/DS-010%20Pixhawk%20Autopilot%20Bus%20Standard.pdf), and the [Pixhawk Connector standard (DS-009)](https://github.com/pixhawk/Pixhawk-Standards/blob/master/DS-009%20Pixhawk%20Connector%20Standard.pdf). FMUv6X-RT builds on the FMUv6X standard, replacing the MCU with an NXP i.MX RT1176 while keeping the same overall architecture, and uses Pixhawk Autopilot Bus (PAB) v0.7.0, which assigns previously reserved pins to extend functionality beyond FMUv6X.

## 2. System hardware architecture

The functional block diagram below shows how the i.MX RT1176 on the FMU module connects to the sensor suite, memory, secure elements, communication links, and outputs.

<figure>
  <img src="resources/rt1176-block-diagram.png" alt="MR-VMU-RT1176 functional block diagram" width="820">
</figure>

Figure 2. MR-VMU-RT1176 functional block diagram

The design is modular and is partitioned across three boards connected by the 100-pin and 50-pin Pixhawk Autopilot Bus connectors:

- FMUM-RT117x flight management unit module: the i.MX RT1176, the octal SPI NOR flash, the FRAM, the RGB LED, an IMU, a barometer, and an EdgeLock SE051 secure element.
- MR-VMU-IMU board: the vibration-damped IMU set with the redundant inertial sensors, a barometer, the magnetometer, and a calibration EEPROM.
- FMUVxX-RT117X-BASE-T1 carrier board: the connectors, the CAN-FD and 100BASE-T1 transceivers, a second EdgeLock SE051 secure element with NFC, the power inputs, and the PWM and RC interfaces.

At the system level the design is partitioned into:

- Processing core: the i.MX RT1176 crossover MCU and its external memories.
- Power: the redundant power inputs and the independently controlled sensor-domain supplies.
- Sensing: the triple-redundant IMUs, dual barometers, and magnetometer on isolated sensor domains.
- Security: the EdgeLock SE051 secure elements.
- Communication: CAN-FD, 100BASE-T1 automotive Ethernet, UART telemetry, GPS, I2C, and SPI.
- Actuation: the 12 PWM / DShot outputs and the RC inputs.

## 3. Processing core

The processing core is the NXP i.MX RT1176, a crossover MCU combining a 32-bit Arm Cortex-M7 core at up to 1 GHz with a 32-bit Arm Cortex-M4 core at up to 400 MHz and 2 MB of on-chip SRAM. The Cortex-M7 runs the flight or vehicle control software; the Cortex-M4 is available as a secondary core. The design is also compatible with other members of the i.MX RT117x family, such as the i.MX RT1172, for production cost optimization.

The i.MX RT1176 executes in place from 64 MB of external octal SPI NOR flash on FlexSPI1 and stores configuration data in FRAM on FlexSPI2. Programming and debug use the Pixhawk Debug Full connector, which carries SWD and the serial console.

## 4. Power

The autopilot can be powered from up to three sources — POWER1, POWER2, and USB — providing redundant power. The two power inputs accept smart batteries on SMBus, and further batteries can be monitored over DroneCAN. Every sensor set is powered by an independent LDO with independent power control, so a fault in one sensor domain does not affect the others. Power monitoring covers the 5 V rail, the 3.3 V CPU rail, and the 3.3 V rail of each sensor domain.

Input ratings and absolute maximum ratings are listed in [Getting to know the hardware](../../user-manual/hardware.md#power-inputs). Input limits, protection behavior, and regulator ratings must be confirmed against the released schematic for the board revision in use.

## 5. Sensing

The sensing architecture provides three redundancy domains: completely isolated sensor domains with separate buses and separate power control. Redundant sensors on separate buses allow continuous operation even when a complete redundancy domain is lost; when PX4 detects a sensor failure, it switches to another sensor to maintain flight-control reliability.

The FMUv6X-RT sensor set comprises:

- Three IMUs: a Bosch BMI088 and a TDK InvenSense ICM-42688-P or ICM-45686 on the vibration-isolated IMU board, and a TDK InvenSense ICM-42686-P or ICM-45686 on the FMU module
- Two Bosch BMP390 barometers on separate buses
- A Bosch BMM150 or BMM350 magnetometer
- Calibration EEPROM memory on the IMU board

The IMU board uses a vibration isolation system to filter out high-frequency vibration and reduce noise, and its IMUs are temperature-controlled by on-board heating resistors to keep them at an optimal working temperature. The sensor set, bus, address, and power-domain assignments per sensor-set revision are listed in [Getting to know the hardware](../../user-manual/hardware.md#on-board-devices). An external sensor bus with two chip selects and data-ready lines is available for additional sensors and payloads.

## 6. Security

The FMU module carries an NXP EdgeLock SE051 secure element on I2C3 for secure authentication of the vehicle, and the NXP carrier board adds a second SE051 with an NFC antenna interface. The SE051 extends the EdgeLock SE050 Plug & Trust family, supports applet updates in the field, and is certified to CC EAL 6+ with AVA_VAN.5 up to the OS level. It can be used, for example, to securely store an operator ID or certificates. A battery-backed real-time clock supports security applications without GPS coverage.

## 7. Communication interfaces

The MR-VMU-RT1176 provides the communication links a vehicle management unit needs:

- Three CAN-FD buses through NXP TJA1462 CAN SIC transceivers, each with individual silent control.
- 100BASE-T1 automotive Ethernet through the NXP TJA1103 PHY, for high-speed mission-computer integration.
- Three telemetry UARTs with full flow control, one with a separate 1.5 A current limit (TELEM1), and a fourth UART with I2C and a GPIO line for an external NFC reader.
- Two GPS ports: a full GPS and safety-switch port, and a basic GPS port.
- An external I2C port and an external SPI bus.
- USB-C.

The connectors follow the Pixhawk DS-009 connector standard, so the majority of standard drone peripherals attach without adjustment.

### CAN-FD

The CAN-FD interfaces use NXP TJA1462 CAN SIC (signal improvement capability) transceivers. Their active signal-improvement function suppresses reflections and ringing, making the network more tolerant of stubs and non-ideal termination while supporting larger, more flexible topologies. Compared with the standard FMUv6X-RT carrier, the NXP carrier board adds a third CAN bus.

### 100BASE-T1 Ethernet

The MR-VMU-RT1176 provides a 100 Mbit/s 100BASE-T1 Ethernet interface using the NXP TJA1103 automotive Ethernet PHY, connected to the i.MX RT1176 Ethernet MAC. 100BASE-T1 carries bidirectional Ethernet traffic over a single twisted pair and does not require isolation magnetics, reducing size and weight. This makes it well suited for connecting the VMU to a companion computer, such as the MR-NavQ95, or to a T1 Ethernet switch and sensor nodes such as the MR-MCXN-T1 ([TJA1103 data sheet](https://www.nxp.com/docs/en/data-sheet/TJA1103.pdf)).

## 8. Actuation and RC inputs

The NXP carrier board removes the separate I/O processor used on standard FMUv6X carriers. All 12 PWM outputs, including the redundant ones, are generated directly by the i.MX RT1176 FlexPWM peripheral; 8 of them support DShot. RC receivers connect through a dedicated input for PPM and SBUS, a DSM input for Spektrum receivers, and an AUX RC input. A dedicated analog or PWM RSSI input, an SBUS output, and a PWM / capture input are also available.

## 9. Mechanical design

The FMU module measures 38.8 mm × 31.8 mm × 14.6 mm and the standard baseboard 50 mm × 96 mm × 16.7 mm. For mechanical case compatibility across vendors, the FMUv6X-RT standard advises an outer FMU case no larger than 31.8 mm × 38.8 mm and heat sinking of the FMU microprocessor, for example through a metal top case that thermally interfaces to the processor.

The enclosure mechanical design files are published in the [X-MR-VMU-RT1176-Mech](https://github.com/NXP-Robotics/X-MR-VMU-RT1176-Mech) repository. They are the original mechanical design files and are not identical to the MR-VMU-RT1176 Rev0 physical appearance; check whether the larger radius on the FMU module portion is acceptable for the application.

## 10. Hardware integration and bring-up

- Confirm the board part number, module revision, and sensor set.
- Confirm the input supply range against the released schematic before applying power.
- Verify connector orientation and mating; the connector set is listed in [Getting to know the hardware](../../user-manual/hardware.md).
- Bring the board up using a current-limited supply, and verify the expected rails before connecting it to the vehicle.
- On a board built with a blank i.MX RT1176, program the boot configuration fuse as described in [Programming boot configuration fuses on MR-VMU-RT1176](../fuse-programming/index.md).
- Observe electrostatic-discharge precautions and provide mechanical support and strain relief appropriate to the installation.

Flight-stack bring-up and configuration are covered in the [MR-VMU-RT1176 flight stack documentation](../../flight-stack/px4/px4-documentation.md).

## 11. Schematic, board layout, and bill of materials

This application note provides a system-level hardware overview and should be used together with the released design files, available as VMU-RT1176 Design Files and X-MR-VMU-IMU Design Files on the [MR-VMU-RT1176 product page](https://www.nxp.com/design/design-center/development-boards-and-designs/VEHICLE-MANAGEMENT-UNIT). Electrical limits, connector pin assignments, signal direction, power-domain relationships, and assembly options must be confirmed against the released schematic and bill of materials for the applicable board revision.

## 12. Abbreviations

| Acronym | Description |
|---------|-------------|
| CAN FD | Controller Area Network Flexible Data-rate |
| CAN SIC | CAN signal improvement capability |
| DShot | Digital Shot (digital ESC control protocol) |
| DSM | Spektrum digital spectrum modulation RC protocol |
| ESC | Electronic speed controller |
| FMU | Flight management unit |
| FMUM | Flight management unit module |
| FRAM | Ferroelectric random-access memory |
| IMU | Inertial measurement unit |
| LDO | Low-dropout regulator |
| MCU | Microcontroller unit |
| NFC | Near-field communication |
| PAB | Pixhawk Autopilot Bus |
| PHY | Physical-layer transceiver |
| PWM | Pulse-width modulation |
| RC | Radio control |
| SBUS | Serial bus (radio-control receiver protocol) |
| SPI | Serial Peripheral Interface |
| UART | Universal asynchronous receiver-transmitter |
| VMU | Vehicle management unit |

## 13. References

- [MR-VMU-RT1176 Getting to know the hardware](../../user-manual/hardware.md) — connectors, power, and on-board devices
- [MR-VMU-RT1176 flight stack documentation](../../flight-stack/px4/px4-documentation.md) — flight-stack bring-up and configuration
- [MR-VMU-RT1176 product page](https://www.nxp.com/design/design-center/development-boards-and-designs/VEHICLE-MANAGEMENT-UNIT) — schematics, board layout, and bill of materials
- [Pixhawk Autopilot v6X-RT Standard (DS-020)](https://github.com/pixhawk/Pixhawk-Standards/blob/master/DS-020%20Pixhawk%20Autopilot%20v6X-RT%20Standard.pdf)
- [NXP MR-VMU-RT1176 flight controller (PX4 User Guide)](https://docs.px4.io/v1.17/en/flight_controller/nxp_mr_vmu_rt1176.html)
- [NXP TJA1103 data sheet](https://www.nxp.com/docs/en/data-sheet/TJA1103.pdf) — 100BASE-T1 automotive Ethernet PHY
- [X-MR-VMU-RT1176-Mech repository](https://github.com/NXP-Robotics/X-MR-VMU-RT1176-Mech) — enclosure mechanical design files

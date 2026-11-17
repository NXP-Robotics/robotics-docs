# MR-VMU-RT1176 hardware reference

This page describes the connectors, power inputs, indicators, and on-board devices of the MR-VMU-RT1176 production (V1) carrier board with the FMUM-RT117x module. The connector set follows the [Pixhawk Connector Standard (DS-009)](https://github.com/pixhawk/Pixhawk-Standards/blob/master/DS-009%20Pixhawk%20Connector%20Standard.pdf), so wiring is similar to other Pixhawk FMUv6X boards. For the full pin-level detail, refer to the schematics in the VMU-RT1176 Design Files on the [MR-VMU-RT1176 product page](https://www.nxp.com/design/design-center/development-boards-and-designs/VEHICLE-MANAGEMENT-UNIT).

## Board overview

The MR-VMU-RT1176 consists of three boards:

- FMUM-RT117x: the flight management unit module, carrying the i.MX RT1176, the external octal SPI NOR flash, the FRAM, a barometer, an IMU, the EdgeLock SE051 secure element, and the RGB LED
- MR-VMU-IMU: the vibration-damped, temperature-controlled IMU board with the redundant IMUs, barometer, magnetometer, and calibration EEPROM
- FMUVxX-RT117X-BASE-T1: the NXP carrier board, carrying the connectors, the CAN-FD and 100BASE-T1 transceivers, a second SE051 secure element with NFC antenna interface, and the power inputs

<figure>
  <img src="resources/rt1176-top-view.jpg" alt="MR-VMU-RT1176 top view" width="360">
</figure>

Figure 1. MR-VMU-RT1176 top view

Compared with a standard Pixhawk FMUv6X-RT carrier board, the NXP production carrier board:

- removes the separate I/O processor; all PWM outputs, including the redundant ones, come directly from the i.MX RT1176
- provides three CAN-FD ports
- provides a 100BASE-T1 two-wire Ethernet port
- adds an EdgeLock SE051 secure element on the carrier board, in addition to the one on the FMU module, with an NFC antenna interface
- provides DSM and AUX RC ports in addition to RC IN

## Connector index

| Side | Connector | Function |
|------|-----------|----------|
| Rear | PWM 1 to 12 | 12 RC-PWM outputs, 8 with DShot, and SBUS/PPM RC input |
| Rear | POWER1, POWER2 | Redundant power inputs with SMBus battery monitoring |
| Right | AD&IO | Analog inputs and GPIO, including the FMU_CAP1 camera capture pin |
| Right | CAN1, CAN2 | CAN-FD through CAN SIC transceivers |
| Right | I2C | External I2C bus |
| Right | USB | USB-C, and USB on JST-GH pins in parallel |
| Left | CAN3 | Additional CAN-FD through a CAN SIC transceiver |
| Left | T1-ETH | 100BASE-T1 two-wire 100 Mbit/s Ethernet |
| Left | TELEM1, TELEM2, TELEM3 | Telemetry UARTs with hardware flow control |
| Left | UART&I2C | Fourth UART without flow control, I2C, and NFC GPIO |
| Left | DEBUG | Pixhawk Debug Full: SWD and serial console |
| Front | DSM | DSM RC radio input |
| Front | NFC | NFC antenna connection to the carrier board secure element |
| Front | GPS1 | Full GPS connector with safety switch, buzzer, magnetometer, and RGB LED |
| Front | GPS2 | Auxiliary GPS with reduced pinout |
| Front | SPI | External SPI with two chip selects, nSYNC, DRDY1/2, and SPI_nRST |

## Power inputs

<figure>
  <img src="resources/rt1176-power-inputs.jpg" alt="MR-VMU-RT1176 dual redundant power inputs" width="640">
</figure>

Figure 2. Dual redundant power inputs

The MR-VMU-RT1176 can be triple-redundant on the power supply if three power sources are supplied. The three power rails are POWER1, POWER2, and USB. The POWER1 and POWER2 ports use the 6-circuit 2.00 mm pitch Molex CLIK-Mate wire-to-board receptacle.

Under normal operation, the power sources are used in this order:

1. POWER1 and POWER2 inputs (4.9 V to 5.5 V)
2. USB input (4.75 V to 5.25 V)

Absolute maximum ratings, under which the system does not draw power but remains intact:

| Input | Operational range | Undamaged range |
|-------|-------------------|-----------------|
| POWER1 and POWER2 | 4.1 V to 5.7 V | 0 V to 10 V |
| USB | 4.1 V to 5.7 V | 0 V to 6 V |
| Servo rail (VDD_SERVO) | — | 0 V to 42 V |

Digital battery monitoring over I2C (SMBus) is enabled by default. Analog battery monitoring through an ADC is not supported on this carrier board.

The TELEM1 output has a 1.5 A current limiter; all other ports share a combined 1.5 A output current limiter.

## Right side interfaces

<figure>
  <img src="resources/rt1176-right-side.jpg" alt="MR-VMU-RT1176 right side interfaces" width="640">
</figure>

Figure 3. Right side interfaces

- AD&IO: analog inputs and GPIO. Pin 2 is `FMU_CAP1`, the camera capture pin (`PI0`). Pin 7, `ADC1_6V6_AUX`, can be selected to read either `ADC1_6V6` or the servo rail voltage; the ASEL indicator LED shows the selection.
- CAN1 and CAN2: dual CAN-FD interfaces using NXP TJA1462 CAN SIC transceivers.
- I2C: external I2C interface.
- USB: USB-C, and USB on JST-GH pins. The two are parallel connections, not independent ports.

## Left side interfaces

<figure>
  <img src="resources/rt1176-left-side.jpg" alt="MR-VMU-RT1176 left side interfaces" width="640">
</figure>

Figure 4. Left side interfaces

- CAN3: additional CAN-FD interface using an NXP TJA1462 CAN SIC transceiver.
- T1-ETH: 100BASE-T1 two-wire 100 Mbit/s Ethernet through the NXP TJA1103 PHY.
- TELEM1, TELEM2, TELEM3: telemetry ports with hardware flow control.
- UART&I2C: a fourth UART without hardware flow control, plus I2C and an NFC GPIO line for an external NFC reader.
- DEBUG: Pixhawk Debug Full interface with SWD and console access.

## Front side interfaces

<figure>
  <img src="resources/rt1176-front.jpg" alt="MR-VMU-RT1176 front side interfaces" width="560">
</figure>

Figure 5. Front side interfaces

- DSM: DSM RC radio input.
- NFC: NFC antenna connection to the carrier board secure element.
- GPS1: full PX4 GPS connector, including the arming (safety) button, buzzer, magnetometer, and RGB LED.
- GPS2: auxiliary GPS with reduced pinout.
- SPI: external SPI interface with two hardware chip selects, nSYNC, DRDY1/2, and SPI_nRST.

## PWM outputs and RC input

<figure>
  <img src="resources/rt1176-pwm-rc-input.jpg" alt="MR-VMU-RT1176 PWM outputs and SBUS RC input" width="560">
</figure>

Figure 6. PWM outputs and a typical SBUS / IBUS RC receiver connection

The board provides 12 PWM servo outputs, 8 of which support DShot. RC receivers connect to the dedicated RC input for PPM and SBUS, or to the DSM input for Spektrum receivers. A dedicated analog or PWM RSSI input and an SBUS output are also available.

<figure>
  <img src="resources/rt1176-pwm-labelling.jpg" alt="MR-VMU-RT1176 PWM connector labelling" width="480">
</figure>

Figure 7. PWM labelling: the ground pin (brown or black wire) and the signal pin (orange, white, or blue wire)

> Note: The PWM connectors have the ground pin on the top side. Receivers and ESCs may use a different orientation; check the polarity when connecting.

## Debug and console

<figure>
  <img src="resources/rt1176-debug-connection.jpg" alt="MR-VMU-RT1176 debugger and serial console connection" width="560">
</figure>

Figure 8. Debugger and serial console connection through a Pixhawk debug adapter

The PX4 system console and the SWD interface are on the DEBUG port. The connector complies with the Pixhawk Debug Full interface (JST SM10B). Use a Pixhawk debug adapter, such as the DCD-LZ-ADAPT or the CogniPilot Neural probe, to connect a debug probe and a USB serial console.

| Pin | Signal | Voltage |
|-----|--------|---------|
| 1 | Vtref | 3.3 V |
| 2 | Console TX (out) | 3.3 V |
| 3 | Console RX (in) | 3.3 V |
| 4 | SWDIO | 3.3 V |
| 5 | SWCLK | 3.3 V |
| 6 | SWO | 3.3 V |
| 7 | NFC GPIO | 3.3 V |
| 8 | PH11 | 3.3 V |
| 9 | nRST | 3.3 V |
| 10 | GND | GND |

## Indicator LEDs

<figure>
  <img src="resources/rt1176-indicator-leds.jpg" alt="MR-VMU-RT1176 indicator LEDs" width="320">
</figure>

Figure 9. Indicator LEDs

The legend for the LEDs is printed above the four LED holes in the enclosure. The LEDs show Ethernet link and activity, power supply present, and the state of the ASEL analog input selection. The RGB status LED on the FMU module signals the flight-stack status.

## Serial port mapping (PX4)

| UART | Device | Port |
|------|--------|------|
| UART1 | /dev/ttyS0 | Debug |
| UART3 | /dev/ttyS1 | GPS |
| UART4 | /dev/ttyS2 | TELEM1 |
| UART5 | /dev/ttyS3 | GPS2 |
| UART6 | /dev/ttyS4 | PX4IO |
| UART8 | /dev/ttyS5 | TELEM2 |
| UART10 | /dev/ttyS6 | TELEM3 |
| UART11 | /dev/ttyS7 | External |

## On-board devices

The sensor set depends on the module revision. The Pixhawk FMUv6X-RT standard defines the following sensor sets:

| Board | Device | Rev 1 | Rev 2 | Rev 3 | Bus |
|-------|--------|-------|-------|-------|-----|
| FMU | IMU3 | ICM-42686-P | ICM-42686-P | ICM-45686 | SPI1 |
| FMU | Barometer 2 | BMP390 | BMP390 | BMP390 | I2C2 (0x76) |
| FMU | FRAM | FM25V02A | FM25V02A | FM25V02A | FlexSPI2 |
| FMU | Secure element | SE051 | SE051 | SE051 | I2C3 (0x48) |
| IMU | IMU1 | BMI088 | BMI088 | BMI088 | SPI3 |
| IMU | IMU2 | ICM-42688-P | ICM-42688-P | ICM-45686 | SPI2 |
| IMU | Barometer 1 | BMP390 | BMP390 | BMP390 | I2C3 (0x77) |
| IMU | Magnetometer | BMM150 | BMM350 | BMM350 | I2C4 |
| IMU | EEPROM | EEPROM | EEPROM | EEPROM | I2C4 (0x50) |

> Note: Earlier production units list ICM-20649 or BMI088, ICM-42688-P, and ICM-42670-P IMUs, a BMM150 magnetometer, and two BMP388 barometers. Check the sensor set fitted on the board in use; the PX4 and Zephyr software detect the fitted sensors.

## Electrical and mechanical data

| Parameter | Value |
|-----------|-------|
| Max input voltage | 6 V |
| USB power input | 4.75 V to 5.25 V |
| Servo rail input | 0 V to 36 V |
| Operating and storage temperature | −40 °C to 85 °C |
| Flight controller module dimensions | 38.8 mm × 31.8 mm × 14.6 mm |
| Baseboard dimensions | 50 mm × 96 mm × 16.7 mm |
| Flight controller module weight | 23 g |
| Baseboard weight | 51 g |

## Notes

- Boards shipped from March 2024 onward have the boot fuses programmed and the PX4 bootloader installed at the factory.
- The camera capture pin `FMU_CAP1` (`PI0`) is pin 2 of the AD&IO port.
- Only two of the three CAN buses are currently supported by PX4.

## References

- [VMU-RT1176 Design Files](https://www.nxp.com/design/design-center/development-boards-and-designs/VEHICLE-MANAGEMENT-UNIT) — schematics, layout, and bill of materials
- [X-MR-VMU-RT1176-Mech](https://github.com/NXP-Robotics/X-MR-VMU-RT1176-Mech) — enclosure mechanical design files
- [Pixhawk Autopilot v6X-RT Standard (DS-020)](https://github.com/pixhawk/Pixhawk-Standards/blob/master/DS-020%20Pixhawk%20Autopilot%20v6X-RT%20Standard.pdf)

# Betaflight on MR-NavQ95

## What is Betaflight

Betaflight is an open-source flight-controller firmware for multirotor and
fixed-wing aircraft. It is the most widely used firmware in the FPV drone
community, with broad hardware support, an active development community, and a
mature configuration tool (the Betaflight App).

The NXP Robotics SDK includes a port of Betaflight to the MR-NavQ95, running on
the i.MX 95 Cortex-M7 real-time core. This gives the MR-NavQ95 a second
flight-stack option alongside PX4: Betaflight handles the real-time motor
control and stabilization on the Cortex-M7, while Linux on the Cortex-A55 cores
continues to run perception, AI, ROS 2, and connectivity.

### Betaflight vs PX4

| | Betaflight | PX4 |
| --- | --- | --- |
| Primary use case | FPV racing, freestyle, cinematic | Autonomous missions, waypoints, survey |
| Configuration tool | Betaflight App / CLI | QGroundControl |
| RTOS | Bare-metal scheduler | NuttX |
| Typical loop rate | 4 kHz - 8 kHz | 250 Hz - 1 kHz |
| Autonomous modes | Manual / Angle / Horizon | Full autonomy (Loiter, Mission, RTL, ...) |

Both stacks run on the same Cortex-M7 core and use the same MCUboot boot flow.
Only one can be active at a time.

## Port structure

The port is split into a generic MCU target and a board configuration:

| Layer | Name | Content |
| --- | --- | --- |
| MCU target | `MIMX9596` | i.MX 95 Cortex-M7 platform code: clocks, MPU, LPUART, LPSPI, LPI2C, FlexCAN, FlexIO DShot, TPM PWM, USDHC, FlexSPI NOR, linker script, MCUboot signing |
| Board configuration | `MR_NAVQ95` | MR-NavQ95 wiring and defaults: pin assignments, serial port functions, sensors, motors, SD card, battery monitoring |

The board configuration lives in the
[robotics-betaflight-config](https://github.com/NXP-Robotics/robotics-betaflight-config)
repository (`configs/NXPI/MR_NAVQ95/config.h`), included in Betaflight as the
`src/config` submodule.

## Supported hardware

| Function | Device / peripheral | Notes |
| --- | --- | --- |
| Gyro / accelerometer | ICM-45686 on LPSPI1 | Board alignment `CW0_DEG_FLIP` |
| Barometer | BMP581 on I2C1, address `0x46` | |
| Magnetometer | BMM350 on I2C1 | Board alignment `CW90_DEG_FLIP` |
| External magnetometer | I2C6 (GPS connector) | For GPS pucks with a compass |
| Motors | 4 outputs on the PWM header, FlexIO1 | DShot, PWM fallback through TPM3 to TPM5 |
| ESC telemetry | FlexIO1 receive-only UART | |
| Receiver | SBUS on LPUART6 | |
| GPS | LPUART5 | |
| Blackbox | microSD card, USDHC2 4-bit | |
| Battery voltage | ADC channel 0 (VIN) | No current sensing on the board |
| CAN | FlexCAN2, FlexCAN3 | DroneCAN |
| Beeper | PWM header pin 9 | Only while DIP switch S1 is ON |

> Note: The BMI088 IMU on the board is not supported by Betaflight and is not
> used.

## Serial port mapping

| Betaflight port | Hardware | Default function | Physical connector |
| --- | --- | --- | --- |
| UART2 | LPUART2 | Debug console, MSP (Betaflight App) and CLI | [IO J10 CONSOLE](../../user-manual/hardware.md#io-j10-console) USB-C, second serial port; also on [Main J2 CONSOLE](../../user-manual/hardware.md#main-j2-console) |
| UART5 | LPUART5 | GPS | [IO J8 GPS](../../user-manual/hardware.md#io-j8-gps) |
| UART6 | LPUART6 | SBUS receiver input | [IO J9 PWM](../../user-manual/hardware.md#io-j9-pwm), pin 2 (TX) and pin 5 (RX) |
| UART7 | LPUART7 | Telemetry | [IO J6 TELEM](../../user-manual/hardware.md#io-j6-telem) |

## Motor and auxiliary outputs

All motor outputs are on the [IO J9 PWM](../../user-manual/hardware.md#io-j9-pwm)
header:

| J9 pin | Function | Pad |
| --- | --- | --- |
| 2 | SBUS TX (UART6) | GPIO_IO04 |
| 3 | Motor 1 | GPIO_IO20 |
| 4 | Motor 2 | GPIO_IO24 |
| 5 | SBUS RX (UART6) | GPIO_IO05 |
| 6 | Motor 3 | GPIO_IO21 |
| 7 | Motor 4 | GPIO_IO06 |
| 8 | ESC telemetry input | GPIO_IO22 |
| 9 | Beeper (with S1 ON) | GPIO_IO23 |

## Building

### Using the Robotics SDK (recommended)

```bash
west sdk build -p mr-navq95 -s betaflight
```

The build produces the following artifacts in `bin/mr-navq95/realtime/betaflight/`:

<!-- Verify the output sub-directory and the file names after one SDK build. -->

| File | Description |
| --- | --- |
| `betaflight_<version>_MIMX9596.bin` | Signed binary (MCUboot image, ready to flash) |
| `betaflight_<version>_MIMX9596.bin.raw` | Unsigned raw binary |
| `betaflight_MIMX9596.elf` | ELF with debug symbols |

### Standalone build (outside the SDK)

Prerequisites:

- Linux host with `git`, `make` and Python 3
- `imgtool`, used to sign the image for MCUboot:

  ```bash
  pip install imgtool
  ```

Build steps:

```bash
git clone --recurse-submodules https://github.com/NXP-Robotics/robotics-betaflight -b robotics-0.8.0
cd robotics-betaflight

# Install the Arm GNU toolchain (one-time)
make arm_sdk_install

# Build the MR-NavQ95 board configuration
make MR_NAVQ95
```

The output is in `obj/`:

| File | Description |
| --- | --- |
| `obj/betaflight_<version>_MIMX9596_MR_NAVQ95.bin` | Signed binary (MCUboot image, ready to flash) |
| `obj/betaflight_<version>_MIMX9596_MR_NAVQ95.bin.raw` | Unsigned raw binary |
| `obj/main/betaflight_MIMX9596_MR_NAVQ95.elf` | ELF with debug symbols |

> Note: The signed image is the `.bin` file. There is no separate
> `.signed.bin`. If `imgtool` is not on the `PATH`, the build stops with an
> error. Point to a different installation with `make MR_NAVQ95 IMGTOOL=<path>`.

## Flashing

The signed Betaflight binary is flashed to the Cortex-M7 NOR flash using
**pyOCD** over JTAG, with the same tool and procedure used for the PX4 and
Zephyr firmware.

### Prerequisites

- JTAG probe (NXP MCU-Link or J-Link) connected to
  [Main J7 DEBUG](../../user-manual/hardware.md#main-j7-debug).
- Linux booted on the Cortex-A55 before flashing the Cortex-M7.
- The NXP-Robotics pyOCD fork (the i.MX 95 target is not in mainline pyOCD).
  See the
  [MR-NavQ95 Quick Start](../../getting-started/mr-navq95-quick-start.md#flash-the-cortex-m-rtos-firmware-using-pyocd-and-jtag-probe)
  for the installation steps.

### Flash command

```sh
pyocd flash -t mimx95_cm7_mx25um --base-address 0x28020000 \
    betaflight_<version>_MIMX9596_MR_NAVQ95.bin -f 10m
```

Use the signed `.bin` file, not `.bin.raw` or `.elf`. MCUboot checks the image
header on boot and does not start an unsigned image.

> Note: NOR writes are not fully stable in the current release. Retry until
> pyOCD reports 0 pages programmed. Lower the clock to `-f 4m` after repeated
> failures.

After flashing, reboot the board.

## Connecting the Betaflight App

The [Betaflight App](https://downloads.betaflight.com/) is a desktop
application used to configure the flight controller: receiver mapping, PID
tuning, motor outputs, sensor calibration, modes, OSD, and blackbox. It
communicates with the firmware over MSP (MultiWii Serial Protocol).

### Connection setup

1. **Install the Betaflight App:** Download the desktop version for your
   operating system from <https://downloads.betaflight.com/> and install it.

2. **Physical connection:** Connect a USB-C cable from the host to the
   [IO J10 CONSOLE](../../user-manual/hardware.md#io-j10-console) port. The
   on-board CP2105 bridge enumerates two serial ports: the first is the Linux
   console, the second is the Cortex-M7 console used by Betaflight. On Linux
   they typically appear as `/dev/ttyUSB0` and `/dev/ttyUSB1`.

3. **Connect:**
   - Close any terminal program that has the Cortex-M7 console port open.
   - In the Betaflight App, select the second CP2105 serial port.
   - Baud rate: **115200**.
   - Click **Connect**.

4. The app displays the status page of the board.

<!-- Verify on hardware which device name the Betaflight App shows for the CP2105 port. -->

### Alternative: CLI over the serial console

The Betaflight CLI is available on the same Cortex-M7 console port, either
from the **CLI** tab of the Betaflight App or from a terminal program
(115200 8N1):

```sh
picocom -b 115200 /dev/ttyUSB1
```

Type `#` to enter the CLI. You will see:

```
Entering CLI Mode, type 'exit' to return, or 'save' to save and reboot.
#
```

Useful CLI commands:

| Command | Description |
| --- | --- |
| `status` | Show firmware version, sensors, battery, CPU load |
| `diff` | Show all settings that differ from defaults |
| `dump` | Dump the full configuration |
| `get <name>` | Read a single setting (for example `get serialrx_provider`) |
| `set <name> = <value>` | Change a setting |
| `save` | Save configuration to flash and reboot |
| `serial` | Show serial port assignments |
| `resource` | Show pin/resource assignments |
| `tasks` | Show running tasks and CPU usage |
| `exit` | Return to normal operation without saving |

## Default configuration

The firmware ships with the following defaults, defined by the `MR_NAVQ95`
board configuration:

| Setting | Default value | Meaning |
| --- | --- | --- |
| Receiver protocol | `SBUS` | Standard SBUS receiver |
| Receiver port | UART6 | LPUART6 on J9 pins 2 and 5 |
| Motor protocol | `DSHOT600` | DShot generated by FlexIO1 |
| Motor count | 4 | J9 pins 3, 4, 6 and 7 |
| ESC telemetry | Enabled | FlexIO1 receive-only UART on J9 pin 8 |
| MSP / CLI port | UART2 | Cortex-M7 console (J10 second port) |
| GPS port | UART5 | J8 GPS connector |
| Blackbox device | SD card | Logs to the microSD card |
| Battery voltage | ADC, scale 193, divider 3 | Matches the VIN divider of the board |
| Current sensor | None | The board has no current sensing |

### Changing the receiver protocol

To switch from SBUS to CRSF (for example for an ELRS receiver), use the CLI:

```
set serialrx_provider = CRSF
set serialrx_inverted = OFF
save
```

Or change it in the Betaflight App on the **Receiver** tab.

### Changing the motor protocol

DShot is the default. To use standard PWM ESCs instead, use the CLI:

```
set motor_pwm_protocol = PWM
save
```

Or change it in the Betaflight App on the **Motors** tab.

## Memory layout

The Betaflight image runs in place (XIP) from the FlexSPI1 octal NOR flash, in
MCUboot slot 0:

| Region | Origin | Length | Usage |
| --- | --- | --- | --- |
| MCUboot header | `0x28020000` | 2 KB | MCUboot image header |
| Application | `0x28020800` | ~7 MB | Vector table and code (XIP from NOR) |
| Configuration | `0x28E20000` | 8 KB | Betaflight settings |
| ITCM | `0x00000000` | 256 KB | Time-critical code |
| DTCM | `0x20000000` | 256 KB | Data, BSS, stack, DMA buffers |
| OCRAM | `0x20480000` | 256 KB | NOR-write routines, slow data, persistent data |

The MCUboot slot size is 7 MB (`0x700000`).

## References

- [Betaflight documentation](https://betaflight.com/docs/wiki)
- [Betaflight App downloads](https://downloads.betaflight.com/)
- [Betaflight CLI reference](https://betaflight.com/docs/wiki/configurator/cli-tab)
- [Betaflight upstream repository](https://github.com/betaflight/betaflight)
- [NXP Robotics Betaflight port](https://github.com/NXP-Robotics/robotics-betaflight)
- [NXP Robotics Betaflight board configurations](https://github.com/NXP-Robotics/robotics-betaflight-config)
- [NXP Robotics SDK](https://github.com/nxp-robotics/robotics-sdk)
- [MR-NavQ95 Quick Start](../../getting-started/mr-navq95-quick-start.md)
- [MR-NavQ95 Hardware Overview](../../user-manual/hardware.md)
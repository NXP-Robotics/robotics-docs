# Betaflight on MR-NavQ95

## What is Betaflight

Betaflight is an open-source flight-controller firmware for multirotor and
fixed-wing aircraft. It is the most widely used firmware in the FPV drone
community, with broad hardware support, an active development community, and a
mature configuration tool (the Betaflight App).

The NXP Robotics SDK includes a port of Betaflight to the MR-NavQ95, running on
the i.MX 95 Cortex-M7 real-time core. This gives the NavQ95 a second
flight-stack option alongside PX4: Betaflight handles the real-time motor
control and stabilization on the M7, while Linux on the Cortex-A55 cores
continues to run perception, AI, ROS 2, and connectivity.

### Betaflight vs PX4

| | Betaflight | PX4 |
| --- | --- | --- |
| Primary use case | FPV racing, freestyle, cinematic | Autonomous missions, waypoints, survey |
| Configuration tool | Betaflight App (web) / CLI | QGroundControl |
| RTOS | Bare-metal scheduler | NuttX |
| Typical loop rate | 4 kHz - 8 kHz | 250 Hz - 1 kHz |
| Autonomous modes | Manual / Angle / Horizon | Full autonomy (Loiter, Mission, RTL, ...) |

Both stacks run on the same M7 core and use the same MCUboot boot flow. Only
one can be active at a time.

## Port status

The NavQ95 Betaflight port (`NAVQ95` target, board identifier `N095`) is under
active development. The following table summarizes the current peripheral
support.

| Peripheral | Status | Notes |
| --- | --- | --- |
| IMU (ICM-45686) | Working | SPI1, gyro + accelerometer |
| Barometer (BMP581) | Working | I2C1, address 0x46 |
| Magnetometer | Working | I2C1, address 0x14 |
| Motor outputs (PWM) | Working | Default motor protocol |
| Motor outputs (DShot) | Not yet supported | `DEFAULT_MOTOR_PROTOCOL = MOTOR_PROTOCOL_PWM` |
| RC receiver (SBUS) | Working | UART5, default configuration |
| RC receiver (CRSF / ELRS) | In progress | UART5 or UART7 |
| GPS | In progress | — |
| Blackbox (SD card) | Working | SDIO 4-bit |
| Configuration storage | Working | FlexSPI1 NOR, 8 KB (two 4 KB sectors) |
| Console / CLI | Working | LPUART2 (VCP) |
| MSP (Configurator) | Working | UART7 |

## Serial port mapping

The NavQ95 Betaflight port uses three serial ports. Understanding which is which
is essential for wiring and configuration.

| Betaflight port | Hardware | Default function | Physical connector |
| --- | --- | --- | --- |
| VCP (Virtual COM Port) | LPUART2 | CLI console | M7 debug UART (directly accessible via the board serial console) |
| UART5 | LPUART5 | SBUS receiver input | IO expansion board — see the [Hardware Overview](../../user-manual/hardware.md) for the exact connector and pinout |
| UART7 | LPUART7 | MSP (Betaflight Configurator) | IO expansion board — directly accessible header pins |

> Note: UART5 pads are muxed through the System Manager over SCMI. UART7 pads
> are directly muxed via IOMUXC. Both are configured automatically by the
> firmware at startup.

## Building

### Using the Robotics SDK (recommended)

```bash
west sdk build -p mr-navq95 -s betaflight
```

The build produces the following artifacts in `bin/mr-navq95/realtime/`:

| File | Description |
| --- | --- |
| `betaflight_<version>_NAVQ95.bin` | Signed binary (MCUboot-wrapped, ready to flash) |
| `betaflight_<version>_NAVQ95.bin.raw` | Unsigned raw binary |
| `betaflight_NAVQ95.elf` | ELF with debug symbols |

### Standalone build (outside the SDK)

Clone the Betaflight repository and build the `NAVQ95` target:

```bash
# Install the toolchain (one-time, downloads Arm GNU 13.3.1)
make arm_sdk_install

# Build
make NAVQ95
```

The output is in `obj/`:
- `obj/betaflight_<version>_NAVQ95.bin` — signed binary
- `obj/main/betaflight_NAVQ95.elf` — ELF

#### Build prerequisites

- Arm GNU Toolchain 13.3.1 (installed automatically by `make arm_sdk_install`)

> Note: The build signs the image automatically using `imgtool` with
> `--header-size 0x800 --pad-header --slot-size 0x800000 --align 2`. If
> `imgtool` is not found, the build fails with an explicit error message.

## Flashing

The signed Betaflight binary is flashed to the Cortex-M7 NOR flash using
**pyOCD** over JTAG — the same tool and procedure used for PX4 and Zephyr
firmware.

### Prerequisites

- JTAG probe (NXP MCU-Link or J-Link) connected to J7.
- Linux must be booted on the Cortex-A55 before flashing the M7.
- The NXP-Robotics pyOCD fork (the i.MX 95 target is not in mainline pyOCD):

  ```sh
  git clone https://github.com/NXP-Robotics/pyOCD -b pr-imx95 && cd pyOCD
  python3 -m venv .venv && source .venv/bin/activate
  python3 -m pip install .
  ```

### Flash command

```sh
pyocd flash -t mimx95_cm7_mx25um --base-address 0x28020000 \
    betaflight_<version>_NAVQ95.bin -f 10m
```

Use the **signed `.bin`** (not `.bin.raw` or `.elf`). MCUboot verifies the
image header on boot.

> Note: NOR writes are not fully stable in the current release — retry until
> pyOCD reports 0 pages programmed. Drop the clock to `-f 4m` after repeated
> failures.

After flashing, reboot the board. The Betaflight CLI is reachable on the M7
debug console (LPUART2) at 115200 8N1.

For the full pyOCD installation options and flashing details, see the
[MR-NavQ95 Quick Start](../../getting-started/mr-navq95-quick-start.md#flash-the-cortex-m-rtos-firmware-pyocd).

## Connecting the Betaflight App (Configurator)

The [Betaflight App](https://app.betaflight.com) is a web-based tool used to
configure all aspects of the flight controller: receiver mapping, PID tuning,
motor outputs, sensor calibration, modes, OSD, and blackbox. It communicates
with the firmware over the MSP (MultiWii Serial Protocol).

### Connection setup

1. **Physical connection:** Connect a USB-to-UART adapter to the **UART7** pins
   on the IO expansion board (TX, RX, GND). UART7 is the MSP port.

2. **Open the Betaflight App:** Navigate to
   [https://app.betaflight.com](https://app.betaflight.com) in a Chromium-based
   browser (Chrome, Edge). The app requires the Web Serial API.

3. **Connect:**
   - Select the serial port corresponding to your USB-to-UART adapter.
   - Baud rate: **115200** (MSP default).
   - Click **Connect**.

4. The app should detect the board as `N095` and display the status page.

> Note: The Betaflight App is a progressive web app — it always runs the latest
> version from the browser, no installation required.

### Alternative: CLI over the serial console

The Betaflight CLI is also available on the **LPUART2** console (the M7 debug
UART). This is the same serial port used for NuttX `nsh>` when running PX4. To
enter the CLI, type:

```
#
```

at the console prompt. You will see:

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
| `get <name>` | Read a single setting (e.g. `get serialrx_provider`) |
| `set <name> = <value>` | Change a setting |
| `save` | Save configuration to flash and reboot |
| `serial` | Show serial port assignments |
| `resource` | Show pin/resource assignments |
| `tasks` | Show running tasks and CPU usage |
| `exit` | Return to normal operation without saving |

## Default configuration

The firmware ships with the following defaults (defined in `config_navq95.c`):

| Setting | Default value | Meaning |
| --- | --- | --- |
| Receiver protocol | `SERIALRX_SBUS` | Standard SBUS receiver on UART5 |
| Receiver UART | `SERIAL_PORT_UART5` | LPUART5 |
| Serial RX inversion | Off (hardware-inverted) | The LPUART handles SBUS signal inversion in hardware |
| Motor protocol | `MOTOR_PROTOCOL_PWM` | Standard PWM output |
| Blackbox device | SD card (SDIO) | Logs to microSD |
| MSP port | UART7 | For Betaflight App connection |

### Changing the receiver protocol

To switch from SBUS to CRSF (e.g. for an ELRS receiver), use the CLI:

```
set serialrx_provider = CRSF
set serialrx_inverted = 0
save
```

Or change it in the Betaflight App under the **Receiver** tab.

## Memory layout

The Betaflight image runs in place (XIP) from the FlexSPI1 NOR flash. The
memory layout is defined in the linker script `navq95_flexspi.ld`:

| Region | Origin | Length | Usage |
| --- | --- | --- | --- |
| `m_header` | `0x02020000` | 2 KB | MCUboot image header |
| `m_vectors` | `0x02020800` | 2 KB | Interrupt vector table |
| `m_flash` | `0x02021000` | ~8 MB | Application code (XIP from NOR) |
| `m_itcm` | `0x00000000` | 256 KB | Tightly-coupled instruction memory |
| `m_sram` | `0x20008000` | 224 KB | Data, BSS, heap, stack (DTCM) |
| `m_ocram` | `0x20480000` | 256 KB | NOR-write routines, DMA buffers |

Configuration is stored in the FlexSPI NOR at offset `0xE00000` from the image
base (two 4 KB sectors, 8 KB total).

## Known limitations

- **DShot is not supported.** Motor output is PWM only. DShot support is under
  investigation (see TARS-1170, TARS-1171).
- **GPS is not yet enabled** (TARS-1175).
- **ELRS / CRSF receiver support is in progress** (TARS-1174).
- **Angle and Horizon modes** may exhibit instability (TARS-1181).
- **RPMsg coexistence with Linux** is being evaluated; the current image runs
  standalone on the M7 without RPMsg (TARS-1169).

## References

- [Betaflight documentation](https://betaflight.com/docs/wiki)
- [Betaflight App (Configurator)](https://app.betaflight.com)
- [Betaflight CLI reference](https://betaflight.com/docs/wiki/configurator/cli-tab)
- [Betaflight upstream repository](https://github.com/betaflight/betaflight)
- [NXP Robotics SDK](https://github.com/nxp-robotics/robotics-sdk)
- [MR-NavQ95 Quick Start](../../getting-started/mr-navq95-quick-start.md)
- [MR-NavQ95 Hardware Overview](../../user-manual/hardware.md)
# MR-MCXN-T1 — Deploy and Run Quick Start

Including the MR-MCXN-T1-OFLO, MR-MCXN-T1-GNSS, MR-MCXN-T1-IO and MR-MCXN-T1-UWB shield variants.

## Overview
This guide explains how to obtain MR-MCXN-T1 firmware, either prebuilt or built from source with the NXP Robotics SDK, and how to flash it using NXP LinkServer. It applies to both Zephyr and MCXN-T1-ROS2 nodes (CogniPilot) stacks.

Two application stacks are available, both built via `west sdk build --stack`:

| Stack | `--stack` | What it is | Typical use |
|-------|-----------|------------|-------------|
| Zephyr | `zephyr` (default) | Stock Zephyr samples for this board | Peripheral bring-up and validation |
| MCXN-T1-ROS2 nodes (CogniPilot) | `mcxn-t1-ros2-nodes` | CogniPilot ROS 2 / zenoh sensor-node apps | Running the board as a robotics sensor node |

Each build produces two images — the MCUboot bootloader and the signed
application — which must be flashed to different addresses. To build both with
a private key, see <a href="../../../sdk/index.html#mcuboot-image-signing">MCUboot image signing</a>.

## Download or build the artifacts

Every platform assumes the images are already available — either downloaded or built with the SDK.

- Docker required. Downloading and building are done inside a Docker container built from the SDK's `Dockerfile` — see the [robotics-sdk README](https://github.com/nxp-robotics/robotics-sdk/blob/robotics-0.8.0/README.md) for how to set it up. All `west` commands are assumed to run inside that container.
- The SDK builds/downloads images but does not flash them — deployment is done with each platform's native tool.
- Where do the artifacts land? `<west topdir>` is the west workspace root — the directory containing `.west/`, created by `west init`. The `bin/` directory is created next to the `robotics-sdk/` clone, not inside it:
   ```
   <west topdir>/
   ├── .west/
   ├── robotics-sdk/     <- the SDK clone (west init -l)
   ├── build/                <- west sdk build intermediates
   └── bin/mr-mcxn-t1/       <- final artifacts land here
   ```

```sh
# prebuilt (fastest)
west sdk download --platform mr-mcxn-t1      # lands in <west topdir>/bin/mr-mcxn-t1/

# or build from source
west sdk build --platform mr-mcxn-t1  # lands in <west topdir>/{build,bin}/...
```

### MCXN-T1-ROS2 nodes (CogniPilot) application
Besides the stock Zephyr samples, the MR-MCXN-T1 can run MCXN-T1-ROS2 sensor-node apps built on the CogniPilot middleware (ZROS, zros_drivers, zenoh-pico), built with the MCXN-T1-ROS2 nodes stack. Each app maps to a specific shield, and the SDK injects the matching shield overlay automatically — so `--shield` is not passed:

| App | Implied shield | Usage guide |
|-----|----------------|-------------|
| `optical_flow` | `oflo` (optical-flow shield) | [Optical flow node](../application-notes/zenoh/applications/oflo/index.md) |
| `gnss` | `f9p` (u-blox F9P GNSS shield) | [GNSS node](../application-notes/zenoh/applications/gnss/index.md) |
| `io_exp` | `io` (I/O expander) | [IO GNSS node](../application-notes/zenoh/applications/io_exp/index.md) |
| `uwb_ranging_controller` | `uwb` (NXP SR250 UWB shield) | [UWB ranging node](../application-notes/zenoh/applications/uwb_ranging/index.md) |

Build (or download) a MCXN-T1-ROS2 node app:

```sh
# prebuilt
west sdk download --platform mr-mcxn-t1

# or build a specific MCXN-T1-ROS2 node app from source
west sdk build --platform mr-mcxn-t1 --stack mcxn-t1-ros2-nodes optical_flow
west sdk build --platform mr-mcxn-t1 --stack mcxn-t1-ros2-nodes  # all MCXN-T1-ROS2 node apps
```

For MR-MCXN-T1 the platform is `mr-mcxn-t1`. Run `west sdk list` for the authoritative list.

### Zephyr samples

The Zephyr stack builds stock Zephyr samples that check one part of the board
each. Select the shield with `--shield` and the sample by name, for example
`west sdk build --platform mr-mcxn-t1 --shield oflo sensor_shell`. Only one
shield can be fitted and selected at a time, because the shields share the
stacking-header pins.

| `--shield` | Sample | What it checks |
|---|---|---|
| `t1` (no shield) | `hello_world` | MCUboot chainloading and the LPUART1 console |
| `t1` | `dhcpv4_client` | 100BASE-T1 Ethernet through the TJA1103 PHY, DHCP |
| `t1` | `accel_polling` | On-board ICM-45686 IMU on LPSPI8 |
| `t1` | `can_counter` | FlexCAN0 and the TJA1462 transceiver |
| `t1` | `led_strip` | APA102 RGB LED driven through FlexIO SPI |
| `t1` | `cdc_acm` | USB device, CDC-ACM |
| `t1` | `watchdog`, `rtc` | Windowed watchdog (WWDT0) and real-time clock |
| `t1` | `zms` | Key-value storage in the 32 KB storage partition at offset `0x1F8000` |
| `t1` | `gptp_grandmaster`, `gptp_time_receiver` | gPTP (IEEE 802.1AS) time synchronization over 100BASE-T1 (see below) |
| `io` | `uart_pass` | UART pass-through between the console and an IO-shield UART |
| `io` | `qdec` | Quadrature decoder input |
| `io` | `pwm_shell` | PWM outputs, driven from the shell with the `pwm` commands |
| `oflo` | `sensor_shell` | All OFLO shield sensors (PAA3905, AFBR-S50, ICM-42688-P, ICM-45686), with `sensor info` and `sensor get` |
| `oflo` | `6dof_motion_drdy` | ICM-45686 IMU of the shield, data-ready interrupt |
| `f9p` | `gnss` | u-blox NEO-F9P fix, position, time, and satellites (needs an antenna with sky view) |
| `uwb` | `ranging_controller`, `ranging_controlee` | NXP SR250 UWB ranging between two boards |

### gPTP time synchronization

The `gptp_grandmaster` and `gptp_time_receiver` samples build the Zephyr
gPTP sample for two IEEE 802.1AS roles:

- `gptp_grandmaster`: the standard gPTP sample, which takes part in the best
  master clock selection.
- `gptp_time_receiver`: the same sample with a static time-receiver
  configuration (`CONFIG_NET_GPTP_STATIC_TIME_RECEIVER`). Announce handling and
  the best master clock selection are bypassed, the port is fixed in the
  time-receiver role, and the clock follows the received Sync and Follow_Up
  messages. Use it on networks that follow the IEEE 802.1AS automotive
  profile, whose bridges do not send Announce messages.

An MR-MCXN-T1 time receiver can also follow the MR-NavQ95, which runs a gPTP
boundary clock across the SJA1110 switch ports. See
[gPTP time synchronization](../../mr-navq95/application-notes/ethernet/index.md#4-gptp-ieee-8021as-time-synchronization)
in the MR-NavQ95 Ethernet application note.

More details on how to build the examples can be found in the [robotics-sdk README](https://github.com/nxp-robotics/robotics-sdk/blob/robotics-0.8.0/README.md).
## What to flash

Every MR-MCXN-T1 example is a sysbuild build producing two images. The bootloader is typically programmed once, and during normal development, only the application image needs to be updated.

| Image | Build path (sysbuild domain) | Collected as | Absolute flash address |
|-------|------------------------------|--------------|------------------------|
| MCUboot bootloader | `build/mr-mcxn-t1/<stack>/<shield>/<example>/mcuboot/zephyr/zephyr.bin` | `mcuboot.bin` | `0x10000000` (flash base = `boot_partition`, 112 KB) |
| Signed application | `build/mr-mcxn-t1/<stack>/<shield>/<example>/<domain>/zephyr/zephyr.signed.bin` | `zephyr.signed.bin` | `0x1001C000` (flash base + `slot0_partition` offset `0x1C000`) |


Collected copies also appear under `<west topdir>/bin/mr-mcxn-t1/<stack>/<shield>/<example>/` as `mcuboot.bin` and `zephyr.signed.bin`. 

Example:
```
<west topdir>/bin/mr-mcxn-t1/mcxn-t1-ros2-nodes/oflo/optical_flow/{mcuboot.bin, zephyr.signed.bin}
<west topdir>/bin/mr-mcxn-t1/mcxn-t1-ros2-nodes/f9p/gnss/{mcuboot.bin, zephyr.signed.bin}
<west topdir>/bin/mr-mcxn-t1/mcxn-t1-ros2-nodes/io/io_exp/{mcuboot.bin, zephyr.signed.bin}
<west topdir>/bin/mr-mcxn-t1/mcxn-t1-ros2-nodes/uwb/uwb_ranging_controller/{mcuboot.bin, zephyr.signed.bin}
```

> - Flash the signed application (`zephyr.signed.bin`) at the slot0 address `0x1001C000`, not the raw `zephyr.bin` at flash base. MCUboot lives at flash base and chainloads the signed app in slot0. Writing an unsigned image at `0x10000000` will not boot.\
> - The SDK images carry an MCUboot hash but no signature, and the SDK MCUboot checks only the hash. See <a href="../../../sdk/index.html#mcuboot-image-signing">MCUboot image signing</a> before using them in a product.
> - The MCUboot bootloader is identical in layout across stacks; on a board that already has the bootloader only `zephyr.signed.bin` needs re-flashing at `0x1001C000` when switching between a Zephyr sample and a MCXN-T1-ROS2 node app (as long as both were signed with the same key set).

## Required hardware and connection setup

- MR-MCXN-T1 base board and USB cable into the board's native USB-C connector, for power supply.
- MR-MCXN-T1 shield variant (OFLO, GNSS, IO, or UWB) mounted on the MR-MCXN-T1 board.
- MCU-Link-MR (see [MCU-Link-MR Debug Probe](https://github.com/NXP-Robotics/robotics-docs/blob/robotics-0.8.0/platforms/common/mcu-link-mr.md)) used for flash / debug and USB cable for power supply. This connection can be used for serial console output as well. It enumerates as `/dev/ttyACM0` (Linux/macOS) or `MCU-Link VCom Port (COM*)` (Windows) for the CDC-ACM console.
- 10-Pin SH Debug cable to connect the MCU-Link-MR (Pixhawk Debug Full 10 port) to the MR-MCXN-T1 base board (DEBUG port).

<img src="resources/hardware-setup.png" alt="hardware-setup" width="50%">


## Flashing and booting 

### First time boot: Flash MCUboot with LinkServer

Use these instruction for the **initial board bring-up**, to program the MCUboot bootloader (needed only once, on a blank board).

The LinkServer can be installed from [here](https://www.nxp.com/design/design-center/software/development-software/mcuxpresso-software-and-tools-/linkserver-for-microcontrollers:LINKSERVER). Make sure it is installed correctly and visible by running `LinkServer -v` on a terminal.
It is possible to update the firmware of the MCU-Link-MR debugger before flashing, in order to detect the connection properly. To do so, follow the steps from the official documentation.

Open a terminal and type:

   ```sh
   LinkServer flash MCXN947 load --addr 0x10000000 mcuboot.bin
   ```


### Flash the Zephyr application

After the very first image upload and boot, there are 2 ways to update the M33 application image in flash memory: 
* On the USB port, using a [MCUmgr](https://docs.zephyrproject.org/latest/services/device_mgmt/mcumgr.html) client (**recommended**)
* On the Debug port using MCU Link debugger and the Linkserver app

#### Flash the application using an MCUmgr client

This method assumes the MCUboot binary has already been loaded in flash (see [First time boot: Flash MCUboot with LinkServer](#first-time-boot-flash-mcuboot-with-linkserver)).
In this setup the M33 core 0 starts executing MCUboot immediately upon power-on or reset. MCUboot is configured to enter serial recovery mode (DFU) over the serial port: it waits up to 5 seconds 
(BOOT_SERIAL_WAIT_FOR_DFU_TIMEOUT) for a client connection before booting the existing flash image (if that exists). The output on the serial console should look like this:
<p align="left">
  <img src="../../common/resources/mcuboot_dfu_console.png" alt="MCUboot DFU console" width="600">
</p>

During this interval the user can connect from the host PC using one of the clients available in the open-source community.
Current deployment has been tested with [mcumgr-client](https://github.com/vouch-opensource/mcumgr-client) and [smpmgr](https://pypi.org/project/smpmgr/).

**Flashing with mcumgr-client**

1. Download and install the mcumgr-client on your Linux host using [these instructions](https://github.com/vouch-opensource/mcumgr-client#download)
2. Run the client from the command line:

	```sh
	sudo <your-path-to>/mcumgr-client -d <your-serial-port> -b 115200 upload /<your-path-to-M33-image>/zephyr.signed.bin
	```

3. Reboot. MCUboot boots, validates the slot0 image, and chainloads it; application output appears on the CDC-ACM console.

**Flashing with smpmgr**

1. Install the client on Windows or Linux using pip:
	
	```sh
	pip install smpmgr
	```

2. Run the client from the command line:

	```sh
	smpmgr --port <your-serial-port> --baudrate 115200 image upload /<your-path-to-M33-image>/zephyr.signed.bin
	```

> ℹ️ <your-serial-port> would be COM<n> on Windows, or /dev/ttyACM<n> on Linux
> ℹ️ On Linux you might need to run the command with sudo -E env PATH="$PATH" 

3. Reboot. MCUboot boots, validates the slot0 image, and chainloads it; application output appears on the CDC-ACM console.

#### Flashing with Linkserver

1. Connect the debug probe and load the signed app into slot0 with LinkServer command:

   ```sh
   LinkServer flash MCXN947 load --addr 0x1001C000 zephyr.signed.bin
   ```

> ⚠ Use the **absolute** address (flash base + slot offset), not the bare partition offset. On Windows the LinkServer path is e.g. `C:\NXP\LinkServer_26.6.137\LinkServer`.

2. Reboot. Watch the MCU-Link-MR console for serial output

   ```sh
   screen /dev/ttyACM0 115200      # or: minicom / tio / picocom
   ```

   MCUboot boots, validates the slot0 image, and chainloads it; sample output appears on the CDC-ACM console.

> **Notes:**
> - The J-Link connector does not fit some MR-MCXN-T1 units. Use the MCU-Link-MR with LinkServer instead.
> - `LinkServer flash` cannot program a board over the network. Run it on the host that is physically connected to the board. Only the LinkServer gdbserver can be reached over the network.


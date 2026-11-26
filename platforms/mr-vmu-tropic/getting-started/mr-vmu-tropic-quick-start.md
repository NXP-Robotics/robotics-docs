# MR-VMU-Tropic — Deploy and Run Quick Start

MR-VMU-Tropic is a PX4/NuttX flight controller on an i.MXRT1064. Flash the bootloader and the application to external QSPI flash with LinkServer (MCU-Link). The two images go to fixed offsets in the RT1064 flash region.

## Get the artifacts first

Every platform assumes the images are already available — either downloaded or built with the SDK:

```sh
# prebuilt (fastest)
west sdk download --platform mr-vmu-tropic      # lands in <west topdir>/bin/mr-vmu-tropic/

# or build from source
west sdk build    --platform mr-vmu-tropic  # lands in <west topdir>/{build,bin}/...
```

- Docker required. Downloading and building are done inside a Docker container built from the SDK's `Dockerfile` — see the [robotics-sdk README](https://github.com/nxp-robotics/robotics-sdk/blob/robotics-0.8.0/README.md) for how to set it up. All `west` commands are assumed to run inside that container.
- The SDK builds/downloads images but does not flash them — deployment is done with each platform's native tool.
- Where do the artifacts land? `<west topdir>` is the west workspace root — the directory containing `.west/`, created by `west init`. The `bin/` directory is created next to the `robotics-sdk/` clone, not inside it:

```
<west topdir>/
├── .west/
├── robotics-sdk/         <- the SDK clone (west init -l)
├── build/                <- west sdk build intermediates
└── bin/mr-vmu-tropic/       <- final artifacts land here
```

For MR-VMU-Tropic the platform is `mr-vmu-tropic`. Run `west sdk list` for the authoritative list.

## Artifacts

- `<west topdir>/bin/mr-vmu-tropic/nxp_mr-tropic_bootloader.bin` — bootloader (@ `0x70000000`)
- `<west topdir>/bin/mr-vmu-tropic/nxp_mr-tropic_default.bin` — application firmware (@ `0x70020000`)
- `<west topdir>/bin/mr-vmu-tropic/nxp_mr-tropic_default.px4` — PX4 firmware container (for QGroundControl / PX4 uploader)

## Booting with PX4:

### First time boot: Flash with LinkServer

Use this route for the initial bring-up — it programs the PX4 bootloader (needed only once, on a blank board) and, optionally, a first application image directly to QSPI. Once the bootloader is present, prefer the [PX4 firmware upload](#flash-the-px4-application-recommended) route below for routine application updates.

The debug probe is described in [MCU-Link-MR Debug Probe](https://github.com/NXP-Robotics/robotics-docs/blob/robotics-0.8.0/platforms/common/mcu-link-mr.md). The LinkServer can be installed from [here](https://www.nxp.com/design/design-center/software/development-software/mcuxpresso-software-and-tools-/linkserver-for-microcontrollers:LINKSERVER). Make sure it is installed correctly and visible by running `LinkServer -v` on a terminal. On Windows the LinkServer path is e.g. `C:\NXP\LinkServer_<ver>\LinkServer.exe`.

1. Flash the bootloader (first time / blank board)

   ```sh
   LinkServer flash MIMXRT1064xxxxA:EVK-MIMXRT1064 load \
       --addr 0x70000000 nxp_mr-tropic_bootloader.bin
   ```

2. Flash the application

   ```sh
   LinkServer flash MIMXRT1064xxxxA:EVK-MIMXRT1064 load \
       --addr 0x70020000 nxp_mr-tropic_default.bin
   ```

3. Reset & run

   Reset the board; the bootloader chainloads the app at `0x70020000`.

#### Alternative: flash with a SEGGER J-Link

Connect the probe to J3 DEBUG (Pixhawk Debug Full, JST-SH 10-pin). An adapter
from the J-Link 20-pin or 10-pin header to Pixhawk Debug Full is required. In
J-Link Commander, connect to device `MIMXRT1064` over SWD, then run:

```text
loadbin nxp_mr-tropic_bootloader.bin 0x70000000
loadbin nxp_mr-tropic_default.bin 0x70020000
```

The second command is optional. Reset the board after flashing.

### Flash the PX4 application (recommended)

Once the PX4 bootloader is on the board, PX4 firmware is delivered as a `.px4` container (`nxp_mr-tropic_default.px4`) and uploaded over USB — no debug probe needed. The board's PX4 bootloader accepts the upload when the board is (re)connected; the uploader waits for it and resets automatically.

- With QGroundControl (easiest):
  1. Open QGroundControl → Vehicle Setup → Firmware. Use a QGroundControl daily build; older releases do not detect the MR-VMU-Tropic bootloader.
  2. Disconnect all power (USB and battery), then plug the board back in over USB when prompted. Connect it directly to the PC, not through a USB hub.
  3. Choose Advanced settings → Custom firmware file, select `nxp_mr-tropic_default.px4`, and let QGroundControl flash and reboot the board.

  > Note: Selecting "PX4 Pro Stable Release" instead of a custom file installs the upstream PX4 build. That build does not contain the fixes delivered with this SDK release, so use the SDK `.px4` file.

- With the PX4 command-line uploader (from a PX4-Autopilot source tree, useful for CI/scripting):

  ```sh
  python3 src/drivers/bootloaders/scripts/px_uploader.py \
      --port /dev/ttyACM0 nxp_mr-tropic_default.px4
  ```

  Replace `/dev/ttyACM0` with the board's serial port (`COMx` on Windows). Unplug/replug the board when the uploader reports it is waiting for the bootloader.

> ℹ️ The `.px4` container carries the same signed application as `nxp_mr-tropic_default.bin`; use the `.px4` upload path for day-to-day PX4 updates and the LinkServer `.bin` path only when it is necessary to (re)install the bootloader or recover a bricked board.


## Booting with Zephyr:

The MR-VMU-Tropic platform also publishes Zephyr sample images for board bring-up and peripheral checks:

```
<west topdir>/bin/mr-vmu-tropic/zephyr/<sample>/zephyr.signed.bin
```

Each sample checks one part of the board:

| `<sample>` | Zephyr sample | Peripheral checked |
|---|---|---|
| `hello_world` | `samples/hello_world` | Console on LPUART6 (J3 DEBUG), 115200 8N1 |
| `gpio` | `samples/basic/button` | Arming button (`gpio-keys`) |
| `pwmLED` | `samples/basic/fade_led` | RGB LED driven by FlexPWM |
| `bmi08x` | `samples/sensor/accel_polling` | BMI088 accelerometer and gyroscope on LPSPI4 |
| `icm45686` | `samples/sensor/6dof_motion_drdy` | ICM-45686 IMU on LPSPI3, data-ready interrupt |
| `bmm350` | `samples/sensor/magn_polling` | BMM350 magnetometer on LPI2C4, address `0x14` |
| `bmp390` | `samples/sensor/pressure_polling` | BMP390 barometer on LPI2C4, address `0x76` (the same driver also supports the BMP388 fitted on some boards) |
| `can` | `samples/drivers/can/counter` | FlexCAN3 and the TJA1462 transceiver (J5) |
| `sdcard` | `samples/subsys/fs/fs_sample` | microSD card on USDHC1 (FAT file system) |
| `dhcpv4_client` | `samples/net/dhcpv4_client` | 100BASE-T1 Ethernet through the TJA1103 PHY (P1) |
| `usb` | `samples/subsys/usb/cdc_acm` | USB device (J1), CDC-ACM |
| `watchdog` | `samples/drivers/watchdog` | Watchdog timer (WDOG0) |
| `rtc` | `samples/drivers/rtc` | Real-time clock |

The Zephyr board definition is `mr_vmu_tropic` (`boards/nxp/mr_vmu_tropic` in the
[NXP Robotics Zephyr tree](https://github.com/nxp-robotics/robotics-zephyr-rtos)).
It divides the 4 MB QSPI flash into an MCUboot partition (128 KB at
`0x70000000`) and two 1984 KB image slots (slot 0 at `0x70020000`, slot 1 at
`0x70210000`). The SDK Zephyr images carry an MCUboot hash but no signature;
see <a href="../../../sdk/index.html#mcuboot-image-signing">MCUboot image signing</a>
before using them in a product.

### First time boot: Flash MCUBoot with LinkServer

Use this route for the **initial bring-up**: it programs the McuBoot bootloader (needed only once, on a blank board).

   ```sh
   LinkServer flash MIMXRT1064xxxxA:EVK-MIMXRT1064 load --addr 0x70000000 nxp_mr_tropic_mcuboot.bin
   ```

### Flash the Zephyr application

After the very first image upload and boot, there are 2 ways to update the M7 application image in flash memory: 
* On the J1 USB port, using a [Mcumgr](https://docs.zephyrproject.org/latest/services/device_mgmt/mcumgr.html) client (**recommended**)
* On the J3 Debug port using MCU Link debugger and the Linkserver app

#### Flash the application using an Mcumgr client

This method assumes the MCUboot binary has already been loaded in flash (see [First time boot: Flash MCUBoot with LinkServer](#first-time-boot-flash-mcuboot-with-linkserver)).
In this setup the M7 core starts executing MCUboot immediately upon power-on or reset. MCUboot is configured to enter serial recovery mode (DFU) over the serial port: it waits up to 5 seconds 
(BOOT_SERIAL_WAIT_FOR_DFU_TIMEOUT) for a client connection before booting the existing flash image (if that exists). The output on the serial console should look like this:
<p align="left">
  <img src="../../common/resources/mcuboot_dfu_console.png" alt="MCUboot DFU console" width="600">
</p>

During this interval the user can connect from the host PC using one of the clients available in the open-source community.
Current deployment has been tested with [mcumgr-client](https://github.com/vouch-opensource/mcumgr-client) and [smpmgr](https://pypi.org/project/smpmgr/).

**Flashing with mcumgr-client**

1. Download and install the mcumgr-client on your Linux host using [these instructions] (https://github.com/vouch-opensource/mcumgr-client#download)
2. Run the client from the command line:

	```sh
	sudo <your-path-to>/mcumgr-client -d <your-serial-port> -b 115200 upload /<your-path-to-M7-image>/zephyr.signed.bin
	```

3. Reboot. 

**Flashing with smpmgr**

1. Install the client on Windows or Linux using pip:
	
	```sh
	pip install smpmgr
	```

2. Run the client from the command line:

	```sh
	smpmgr --port <your-serial-port> --baudrate 115200 image upload /<your-path-to-M7-image>/zephyr.signed.bin
	```

> ℹ️ <your-serial-port> would be COM<n> on Windows, or /dev/ttyACM<n> on Linux
> ℹ️ On Linux you might need to run the command with sudo -E env PATH="$PATH" 

3. Reboot.

#### Flashing with Linkserver

Connect the debug probe on the J3 port and load the image with LinkServer command:

```sh
LinkServer flash MIMXRT1064xxxxA:EVK-MIMXRT1064 load --addr 0x70020000 zephyr.signed.bin
```

## Erase all flash (recovery)

Use this to wipe the QSPI flash before a clean re-flash.

```sh
LinkServer flash MIMXRT1064xxxxA:EVK-MIMXRT1064 erase
```

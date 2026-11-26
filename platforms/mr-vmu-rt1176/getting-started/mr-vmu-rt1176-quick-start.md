# MR-VMU-RT1176 — Deploy and Run Quick Start

MR-VMU-RT1176 is a Pixhawk FMUv6X-RT compliant vehicle management unit based on the i.MX RT1176. It runs either the PX4 flight stack on NuttX or Zephyr RTOS applications. All images execute in place from the 64 MB external octal SPI NOR flash, which is mapped at `0x30000000`.

This page takes the board from the box to running firmware in four steps:

1. [Choose the firmware](#get-the-artifacts-first) to run on the board.
2. [Get the images](#artifacts) for that firmware.
3. [Connect the board](#connect) to the host PC.
4. Flash and boot the firmware: [PX4](#booting-with-px4), [Zephyr](#booting-with-zephyr), or the [ESC passthrough image](#esc-passthrough).

Only one firmware runs on the board at a time. Flashing Zephyr or the ESC passthrough image replaces PX4; [Return to PX4](#return-to-px4) explains how to switch back.

## Get the artifacts first

Three kinds of firmware run on the MR-VMU-RT1176. Each one comes from a different place:

| Artifact | What | Where to find |
|----------|------|---------------|
| [PX4 and PX4 bootloader](#px4-and-px4-bootloader) | Open-source Flight stack | px4.io: [NXP MR-VMU-RT1176 Flight Controller](https://docs.px4.io/v1.17/en/flight_controller/nxp_mr_vmu_rt1176), or [Booting with PX4](#booting-with-px4) |
| [Zephyr](#zephyr-sample-images) | RTOS | NXP Robotics SDK, see [Booting with Zephyr](#booting-with-zephyr) |
| [ESC Passthrough image (Zephyr based)](#esc-passthrough-image) | For programming AM32 ESCs | NXP Robotics SDK, see [ESC passthrough](#esc-passthrough) |

Which one to choose:

- To fly or drive a vehicle, use PX4. Boards shipped from March 2024 onward already have the PX4 bootloader, so PX4 is the default choice.
- To bring up the board or check a peripheral (sensors, CAN, Ethernet, SD card) with a minimal application, use a Zephyr sample image.
- To program or configure MR-ESC-AM32 ESCs from a PC, use the ESC passthrough image temporarily, then return to PX4.

## Artifacts

### PX4 and PX4 bootloader

The PX4 firmware for this board is the upstream PX4 `px4_fmu-v6xrt` target. It is not published by the NXP Robotics SDK for this platform:

- For routine use, no file is needed: QGroundControl downloads the matching PX4 release and installs it, as described in [Booting with PX4](#booting-with-px4).
- To use a specific version or a custom build, build the images from a [PX4-Autopilot](https://github.com/PX4/PX4-Autopilot) source tree:

  ```sh
  make px4_fmu-v6xrt_default        # PX4 application
  make px4_fmu-v6xrt_bootloader     # PX4 bootloader
  ```

The build produces:

| File | Purpose | Flashed with |
|------|---------|--------------|
| `build/px4_fmu-v6xrt_default/px4_fmu-v6xrt_default.px4` | PX4 application | QGroundControl, over USB |
| `build/px4_fmu-v6xrt_default/px4_fmu-v6xrt_default.bin` | PX4 application, raw binary | Debug probe, at `0x30020000` |
| `build/px4_fmu-v6xrt_bootloader/px4_fmu-v6xrt_bootloader.bin` | PX4 bootloader | Debug probe or USB ISP, at `0x30000000` |

Board details are on the [NXP MR-VMU-RT1176 Flight Controller](https://docs.px4.io/v1.17/en/flight_controller/nxp_mr_vmu_rt1176) page of the PX4 Guide.

### Zephyr sample images

Zephyr RTOS sample applications for board bring-up and peripheral checks, published by the NXP Robotics SDK as signed MCUboot images. Get them with the SDK as described in [Download or build the SDK images](#download-or-build-the-sdk-images). Each sample lands in its own folder:

```
<west topdir>/bin/mr-vmu-rt1176/zephyr/<sample>/zephyr.signed.bin
```

| Sample | What it checks |
|--------|----------------|
| `hello_world` | Boot and console output |
| `sensor_shell` | Interactive access to all on-board sensors |
| `bmi08x`, `icm45686` | IMU readings |
| `bmm350` | Magnetometer readings |
| `bmp390` | Barometer readings |
| `gnss` | GNSS receiver on the GPS port |
| `can` | CAN-FD bus |
| `dhcpv4_client` | 100BASE-T1 Ethernet, address from a DHCP server |
| `sdcard` | microSD card file system |
| `rtc` | Real-time clock |
| `pwm_shell` | PWM outputs from a shell |
| `watchdog` | Watchdog timer |
| `usb_console` | Console over USB-C |

### ESC passthrough image

A Zephyr-based image that turns the MR-VMU-RT1176 into a USB-to-ESC bridge, so that the AM32 configurator on the PC can program and configure MR-ESC-AM32 ESCs connected to the PWM outputs. It is built on this platform by the NXP Robotics SDK and collected under the ESC tree:

```
<west topdir>/bin/mr-esc-am32-mcxa133/passthrough/mr-vmu-rt1176/esc_mr_vmu_rt1176_passthrough.bin
```

Get it with the SDK as described in [Download or build the SDK images](#download-or-build-the-sdk-images).

### Download or build the SDK images

The Zephyr sample images and the ESC passthrough image come from the NXP Robotics SDK. Download the prebuilt images, or build them from source:

```sh
# prebuilt (fastest)
west sdk download --platform mr-vmu-rt1176

# or build from source
west sdk build    --platform mr-vmu-rt1176
```

- Docker is required. Downloading and building are done inside a Docker container built from the SDK's `Dockerfile`; see the [robotics-sdk README](https://github.com/nxp-robotics/robotics-sdk/blob/robotics-0.8.0/README.md) for how to set it up. All `west` commands run inside that container.
- The SDK downloads and builds images but does not flash them. Flashing is covered in the next sections.
- `<west topdir>` is the west workspace root, the directory containing `.west/` that `west init` created. The `bin/` directory is next to the `robotics-sdk/` clone, not inside it:

```
<west topdir>/
├── .west/
├── robotics-sdk/          <- the SDK clone (west init -l)
├── build/                 <- west sdk build intermediates
└── bin/
    ├── mr-vmu-rt1176/     <- Zephyr sample images
    └── mr-esc-am32-mcxa133/passthrough/mr-vmu-rt1176/  <- ESC passthrough image
```

Run `west sdk list` for the authoritative list of platforms.

## Connect

| Connection | Needed for | How |
|------------|-----------|-----|
| USB-C | Power on the bench, PX4 upload with QGroundControl, USB ISP | USB-C cable from the board to the PC |
| Debug and console | Flashing with a debug probe, console output | 10-pin Pixhawk Debug Full connector (JST SM10B), through a Pixhawk debug adapter to a SEGGER J-Link or an [MCU-Link-MR](https://github.com/NXP-Robotics/robotics-docs/blob/robotics-0.8.0/platforms/common/mcu-link-mr.md). The adapter's USB-C serial port is the console (115200 8N1) |
| POWER1 / POWER2 | Power in the vehicle | Pixhawk-standard power module, 4.9 V to 5.5 V |

The J-Link steps on this page start the J-Link Commander connected to the board:

```sh
JLinkExe -device MIMXRT1176XXXA_M7 -if SWD -speed 4000 -autoconnect 1
```

All the commands that follow are typed at the J-Link prompt.

## Booting with PX4

PX4 needs two images in flash: the PX4 bootloader at `0x30000000` and the PX4 application at `0x30020000`. The bootloader is installed once; the application is then updated over USB as often as needed.

### Step 1: Install the PX4 bootloader (only if missing)

Skip this step on boards shipped from March 2024 onward, which come with the PX4 bootloader installed. Perform it on a board without a bootloader, after running Zephyr or the ESC passthrough image, or to recover a board that no longer boots. Use one of two methods.

With a debug probe (J-Link):

1. Connect the debug probe and power the board, as described in [Connect](#connect).
2. At the J-Link prompt, enter:

   ```
   erase
   loadbin px4_fmu-v6xrt_bootloader.bin 0x30000000
   reset
   go
   ```

Over USB, without a debug probe, using the i.MX RT1176 boot ROM serial download (ISP) mode and the MCUXpresso Secure Provisioning Tool:

1. Put the board in ISP mode: from the QGroundControl MAVLink console type `reboot -i`, or, if the board does not boot, open the FMU module and hold the BOOT button while powering the board.
2. In the MCUXpresso Secure Provisioning Tool, create a workspace for `MIMXRT1176`, select FlexSPI NOR - simplified with device type Macronix Octal DDR, then open Tools → Flash Programmer.
3. Select Erase All, load `px4_fmu-v6xrt_bootloader.bin`, and select Write.
4. Power-cycle the board.

The step-by-step screenshots are in the [PX4 Bootloader Update Pixhawk V6X-RT via USB](https://docs.px4.io/v1.17/en/advanced_config/bootloader_update_v6xrt.html) guide.

### Step 2: Install the PX4 application

With the PX4 bootloader present, upload the PX4 application over USB with QGroundControl; no debug probe is needed:

1. Open QGroundControl → Vehicle Setup → Firmware.
2. Unplug the board, then plug it back in over USB when prompted.
3. Select the PX4 Pro stable release, or, for a custom build, select Advanced settings → Custom firmware file and choose `px4_fmu-v6xrt_default.px4`.
4. Wait while QGroundControl flashes and reboots the board.

Alternatively, with a debug probe, program the raw application binary at the J-Link prompt:

```
loadbin px4_fmu-v6xrt_default.bin 0x30020000
reset
go
```

### Step 3: Check that PX4 is running

QGroundControl connects to the board and shows the vehicle setup pages. The PX4 shell (`nsh>`) is also available on the debug console. Continue with airframe selection and sensor calibration in QGroundControl.

## Booting with Zephyr

Zephyr sample images are signed MCUboot images. MCUboot sits at the start of flash (`0x30000000`) and boots the signed application from its primary slot at `0x30020000`. MCUboot replaces the PX4 bootloader; see [Return to PX4](#return-to-px4) to switch back.

The SDK sample images carry an MCUboot hash but no signature. To build MCUboot and an application with a private key, see <a href="../../../sdk/index.html#mcuboot-image-signing">MCUboot image signing</a>.

### Step 1: Install MCUboot (once)

MCUboot is needed only once; after that, any Zephyr sample can be flashed directly with Step 2. At the J-Link prompt, enter:

```
erase
loadbin mcuboot.bin 0x30000000
```

> Note: The NXP Robotics SDK does not yet publish an MCUboot image for this platform. Build MCUboot for the `vmu_rt1170/mimxrt1176/cm7` board with Zephyr sysbuild, or flash a sample that includes MCUboot.

### Step 2: Flash a Zephyr sample

Choose a sample from the [Zephyr sample images](#zephyr-sample-images) table, then program its `zephyr.signed.bin` into the MCUboot primary slot at the J-Link prompt:

```
loadbin zephyr.signed.bin 0x30020000
reset
go
```

### Step 3: Check the console output

Open a serial terminal on the debug adapter's console port (115200 8N1). MCUboot starts the sample, which prints its output; for example, `hello_world` prints `Hello World!` followed by the board name. Samples with a shell, such as `sensor_shell` and `pwm_shell`, accept commands on the same console.

## ESC passthrough

The ESC passthrough image is used temporarily, to configure MR-ESC-AM32 ESCs from the AM32 configurator. The flow is:

1. Flash the ESC passthrough image, `esc_mr_vmu_rt1176_passthrough.bin`. It replaces the PX4 software on the board.
2. Connect the ESCs to the PWM outputs and the board to the PC over USB-C.
3. Program and configure the ESCs from the AM32 configurator.
4. [Return to PX4](#return-to-px4).

The flasher scripts, the wiring, and the configuration steps are described in the [MR-ESC-AM32 user manual](../../mr-esc-am32-mcxa133/user-manual/configuring-the-hardware.md).

## Return to PX4

Zephyr images and the ESC passthrough image replace the PX4 bootloader. To go back to PX4, perform [Step 1: Install the PX4 bootloader](#step-1-install-the-px4-bootloader-only-if-missing) and then [Step 2: Install the PX4 application](#step-2-install-the-px4-application).

## Erase all flash (recovery)

To wipe the flash before a clean re-flash, enter the following at the J-Link prompt:

```
erase
```

After erasing, the board has no firmware; install the firmware again as described in [Booting with PX4](#booting-with-px4) or [Booting with Zephyr](#booting-with-zephyr).

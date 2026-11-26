# Installing and configuring software tools


1. Download the latest firmware from the [AM32 downloads page](https://am32.ca/downloads):
   - Bootloader: `AM32_A153_BOOTLOADER_PB2_Vxx.hex`
   - Main application: `AM32_FRDM_A153_x.xx.hex`
2. Connect the JST 6-pin debug connector to a debugger (J-Link, [MCU-Link-MR](https://github.com/NXP-Robotics/robotics-docs/blob/robotics-0.8.0/platforms/common/mcu-link-mr.md), etc.).
3. Power up the board, either via battery or PSU (2S–6S).
4. Flash both HEX files to the MR-ESC-AM32 board.

> Note: MR-ESC-AM32 boards ship with the AM32 firmware, the bootloader, and a default configuration already flashed. Flash new images only when an update is required. The AM32 bootloader is needed to store the configuration parameters, but in this release it should not be used to load a new main application; flash the application with a debug probe.

## Building the firmware from source

The NXP Robotics SDK builds both images:

```sh
west sdk build --platform mr-esc-am32-mcxa133
```

The images can also be built from the upstream AM32 repositories:

```sh
git clone https://github.com/am32-firmware/AM32
cd AM32
make arm_sdk_install     # one time: downloads the Arm toolchain into tools/
make FRDM_A153
```

The bootloader is built the same way from
[AM32-bootloader](https://github.com/am32-firmware/AM32-bootloader) with the target
`AM32_A153_BOOTLOADER_PB2`.

If the network blocks the toolchain download started by `make arm_sdk_install`,
download the tools manually from the
[ArduPilot AM32 tools page](https://firmware.ardupilot.org/Tools/AM32-tools/) and
extract them into the AM32 directory. The tools need to be installed only once.


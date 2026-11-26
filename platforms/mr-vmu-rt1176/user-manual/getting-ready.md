# Getting ready

Before flashing and running the MR-VMU-RT1176, check the kit contents and prepare the firmware images and the tools used to deploy them.

## Kit contents

The MR-VMU-RT1176 kit contains:

- MR-FMUM-RT117x flight management unit module
- MR-FMUM-VxX-RT117X-BASE-T1 carrier board
- MR-VMU-IMU inertial measurement unit board
- Power module
- Accessory cabling set

## Additional hardware

- A debug probe for SWD programming: a SEGGER J-Link or an NXP [MCU-Link-MR](https://github.com/NXP-Robotics/robotics-docs/blob/robotics-0.8.0/platforms/common/mcu-link-mr.md), connected through a Pixhawk debug adapter to the Pixhawk Debug Full connector
- A USB-C cable for the console, power during bench work, and PX4 firmware uploads
- Optional: a 100BASE-T1 to 100BASE-TX adapter, such as the RDDRONE-T1ADAPT, to connect the T1 Ethernet port to a PC

## Firmware images

The firmware for the MR-VMU-RT1176 is provided through two routes:

- The PX4 flight stack uses the upstream PX4 `px4_fmu-v6xrt` target. Boards shipped from March 2024 onward come with the PX4 bootloader installed, and QGroundControl installs the PX4 firmware automatically.
- The NXP Robotics SDK, which builds and downloads the images inside a Docker container, publishes a set of Zephyr sample images for board bring-up and peripheral checks, and the ESC passthrough image used with the MR-ESC-AM32.

Obtaining or building the images is covered in the [Deploy and Run Quick Start](../getting-started/mr-vmu-rt1176-quick-start.md).

## Tools

- QGroundControl, for PX4 firmware upload, vehicle setup, and calibration
- SEGGER J-Link software or LinkServer, for programming the flash over SWD
- MCUXpresso Secure Provisioning Tool, for programming the bootloader over USB without a debug probe and for fuse programming on blank devices
- A serial terminal (115200 8N1) for the console

The Debug connector and USB-C port locations are shown in [Getting to know the hardware](hardware.md#debug-and-console).

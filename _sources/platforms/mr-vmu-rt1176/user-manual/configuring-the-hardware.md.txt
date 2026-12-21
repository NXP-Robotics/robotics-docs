# Configuring the hardware

The MR-VMU-RT1176 executes from the external octal SPI NOR flash mapped at `0x30000000`. With PX4, the PX4 bootloader occupies the start of flash and chainloads the PX4 application at `0x30020000`; the application is updated over USB without a debug probe. Zephyr sample images are signed MCUboot images (`zephyr.signed.bin`) programmed to the MCUboot primary slot at `0x30020000`.

## Chip fuse programming

This step is not required for boards shipped from March 2024 onward, as their fuses are programmed at the factory.

A newly manufactured board, or any board containing a new unprogrammed i.MX RT1176, requires the boot configuration fuse to be programmed so that the device boots from the external flash. Fuse configuration and the associated programming procedure are covered in the [Programming boot configuration fuses on MR-VMU-RT1176](../application-notes/fuse-programming/index.md) application note.

## Programming the PX4 bootloader (first time)

Boards shipped from March 2024 onward have the PX4 bootloader installed. On a board without a bootloader, or to recover a bricked board, program the bootloader in one of two ways:

- With a debug probe (SEGGER J-Link or [MCU-Link-MR](https://github.com/NXP-Robotics/robotics-docs/blob/robotics-0.8.0/platforms/common/mcu-link-mr.md)) on the Pixhawk Debug Full connector, through a Pixhawk debug adapter.
- Over USB, without a debug probe, using the i.MX RT1176 boot ROM serial download (ISP) mode and the MCUXpresso Secure Provisioning Tool. The board enters ISP mode with the `reboot -i` command from the MAVLink console, or by holding the BOOT button on the FMU module while powering the board.

## Updating the PX4 application (routine)

Once the bootloader is present, the PX4 firmware is uploaded over USB with QGroundControl, which detects the board and installs the matching `px4_fmu-v6xrt` firmware automatically. A custom-built `.px4` file can be selected in QGroundControl instead. This is the day-to-day update path.

## Running Zephyr applications

Zephyr sample images from the NXP Robotics SDK, and the ESC passthrough image used to configure MR-ESC-AM32 ESCs, are programmed with a debug probe. They replace the PX4 bootloader and application; reinstall the PX4 bootloader to return to PX4.

## Recovery

The flash can be fully erased with the debug probe before a clean re-flash.

The exact commands, flash offsets, PX4 upload steps, and the Zephyr sample images are listed in the [Deploy and Run Quick Start](../getting-started/mr-vmu-rt1176-quick-start.md).

## Running the flight stack

The MR-VMU-RT1176 runs the PX4 flight stack on the NuttX RTOS. Once the board is flashed, PX4 is configured and operated through QGroundControl in the same way as any other Pixhawk FMUv6X-RT flight controller: airframe selection, sensor calibration, radio and flight-mode setup, and parameter tuning.

The board's communication and actuation interfaces used by the flight stack — telemetry, GPS and safety, RC inputs, CAN-FD / DroneCAN, 100BASE-T1 Ethernet, and the PWM / DShot outputs — are described in [Getting to know the hardware](hardware.md) and the [MR-VMU-RT1176 Hardware Architecture and Reference Design](../application-notes/hardware-overview/index.md).

For the PX4 build, boot, and usage details, see the [PX4 documentation reference](../flight-stack/px4/px4-documentation.md).

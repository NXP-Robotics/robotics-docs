# PX4 Documentation Reference

PX4 is the open-source software stack that implements the autopilot functionality running
on the MR-VMU-RT1176. It runs on the i.MX RT1176 Cortex-M7 core on the NuttX RTOS and provides
the flight stack, vehicle setup, sensor calibration, parameter configuration, and communication
interfaces (uORB, MAVLink, and more) that the robotics use cases build on.

The MR-VMU-RT1176 is supported upstream by the PX4 maintenance and test teams under the
Pixhawk FMUv6X-RT target. The board-specific page covers the connectors, serial port mapping,
voltage ratings, debug port, and firmware build target:

- [NXP MR-VMU-RT1176 flight controller](https://docs.px4.io/v1.17/en/flight_controller/nxp_mr_vmu_rt1176.html)
- [Bootloader Update Pixhawk V6X-RT via USB](https://docs.px4.io/v1.17/en/advanced_config/bootloader_update_v6xrt.html)
- [Pixhawk 6X Wiring Quick Start](https://docs.px4.io/v1.17/en/assembly/quick_start_pixhawk6x.html)

The PX4 build targets for this board are:

```sh
make px4_fmu-v6xrt_default
make px4_fmu-v6xrt_bootloader
```

For detailed, version-specific guidance, refer to the official PX4 User Guide for
version 1.17, which covers hardware setup, configuration, flight modes, development, and
troubleshooting:

- [PX4 User Guide (v1.17)](https://docs.px4.io/v1.17/en/)

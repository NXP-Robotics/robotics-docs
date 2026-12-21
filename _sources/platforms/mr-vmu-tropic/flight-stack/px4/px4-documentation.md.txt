# PX4 Documentation Reference

PX4 is the open-source software stack that implements the autopilot functionality running
on supported NXP Robotic platforms. It runs on the real-time cores of the supported boards
and provides the flight stack, vehicle setup, sensor calibration, parameter configuration,
and communication interfaces (uORB, MAVLink, and more) that our robotics use cases build on.

For detailed, version-specific guidance, refer to the official PX4 User Guide for
version 1.17, which covers hardware setup, configuration, flight modes, development, and
troubleshooting:

- [PX4 User Guide (v1.17)](https://docs.px4.io/v1.17/en/)

## Analyzing flight logs with PX4 Flight Review

PX4 records a log of every flight in ULog format (`.ulg`). PX4 Flight Review
is a free, open-source web tool that plots these logs.

1. In QGroundControl, open Analyze Tools > Log Download and download the
   `.ulg` file of the flight.
2. Upload the file at [PX4 Flight Review](https://logs.px4.io).
3. Open the generated page to review the flight modes, attitude and rate
   tracking, vibration levels, and the GPS track.
4. Share the page link when asking for help in the PX4 forums or in an issue
   report.

Public logs from MR-VMU-Tropic flights can be found on Flight Review by
searching for the board name `NXP_MR_TROPIC`.

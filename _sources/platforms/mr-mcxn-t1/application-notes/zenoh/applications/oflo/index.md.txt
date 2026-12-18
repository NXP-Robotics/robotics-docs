# MR-MCXN-T1 Optical Flow Node (`optical_flow`)

## Overview
One MR-MCXN-T1 board with the **MR-MCXN-T1-OFLO** shield runs the `optical_flow` app. It publishes its sensor samples on ZROS topics inside the MCU. The `zenoh_px4` bridge converts them to `px4_msgs` and sends them over zenoh to PX4 (for EKF2 fusion) or to ROS 2.

| Sensor | ZROS topic | PX4 topic (`/fmu/in/...`) | Max publish rate |
|---|---|---|---|
| PixArt PAA3905 optical flow | `optical_flow_raw` | `sensor_optical_flow` | 50 Hz |
| Broadcom AFBR-S50 ToF distance | `argus` | `distance_sensor` | 50 Hz |
| TDK ICM-45686 IMU (MR-MCXN-T1 base board) | `imu0` | `sensor_combined` | 100 Hz |

## Data path
```
PAA3905 / AFBR-S50 / ICM-45686 -> ZROS topics -> zenoh_px4 -> zenoh -> PX4 uORB / ROS 2
```

## Prerequisites
- MR-MCXN-T1 base board + MR-MCXN-T1-OFLO shield.
- The node on the T1 Ethernet network with PX4 or a zenoh router.

## Step 1 — Build (or download)
Use the SDK as described in the [Quick Start, Download or build](../../../../getting-started/mr-mcxn-t1-quick-start.md#download-or-build-the-artifacts):
```sh
west sdk build --platform mr-mcxn-t1 --stack mcxn-t1-ros2-nodes optical_flow
```
Output: `bin/mr-mcxn-t1/mcxn-t1-ros2-nodes/oflo/optical_flow/{mcuboot.bin, zephyr.signed.bin}`

## Step 2 — Flash
Follow the [Quick Start, Flash with LinkServer](../../../../getting-started/mr-mcxn-t1-quick-start.md#flash-with-linkserver) from the output directory above.

## Step 3 — Check the data on the node
Open the console and run:
```bash
zros topic list
zros topic echo optical_flow_raw     # flow deltas + surface quality
zros topic echo argus                # distance
zros topic echo imu0                 # IMU
zros topic info optical_flow_raw
```

## Step 4 — Send the data to PX4 / ROS 2
Choose one of the connection scenarios described in the [Overview — Connection scenarios](../../overview/index.md#connection-scenarios) chapter:

#### [Scenario 1: Client - Zenoh Router (ROS 2)](../../overview/index.md#scenario-1-client---zenoh-router-ros-2)

Check the topic data on ROS 2:

```bash
ros2 topic echo /fmu/in/sensor_optical_flow
ros2 topic echo /fmu/in/distance_sensor
ros2 topic echo /fmu/in/sensor_combined
```

#### [Scenario 2: Peer - PX4 (no router)](../../overview/index.md#scenario-2-peer---px4-no-router), then [Configure PX4 and check the data](../../overview/index.md#configure-px4-and-check-the-data)

Add subscriber on PX4:
```bash
zenoh config add subscriber /fmu/in/distance_sensor distance_sensor
zenoh config add subscriber /fmu/in/sensor_optical_flow sensor_optical_flow
zenoh config add subscriber /fmu/in/sensor_combined sensor_combined
```

Configure PX4 in peer mode:
```bash
zenoh config net peer tcp/10.58.0.12:7447#iface=eth0
```

Check the topic data on PX4:
```bash
listener sensor_optical_flow
listener distance_sensor
listener sensor_combined
```

## Known issues and limitations

## References
- App source: [robotics-apps `mcxn-t1-ros2-nodes/app/optical_flow`](https://github.com/NXP-Robotics/robotics-apps/tree/robotics-0.8.0/mcxn-t1-ros2-nodes/app/optical_flow)
- Shield: [MR-MCXN-T1-OFLO](../../../hardware-overview/index.md#6-mr-mcxn-t1-ofl-hardware)
- Messages: [PX4 `SensorOpticalFlow.msg`](https://github.com/nxp-robotics/robotics-PX4-Autopilot/blob/robotics-0.8.0/msg/SensorOpticalFlow.msg), [PX4 `DistanceSensor.msg`](https://github.com/nxp-robotics/robotics-PX4-Autopilot/blob/robotics-0.8.0/msg/DistanceSensor.msg), [PX4 `SensorCombined.msg`](https://github.com/nxp-robotics/robotics-PX4-Autopilot/blob/robotics-0.8.0/msg/SensorCombined.msg)

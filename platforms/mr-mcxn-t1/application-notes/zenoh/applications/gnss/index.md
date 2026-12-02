# MR-MCXN-T1 GNSS Node (`gnss`)

## Overview
One MR-MCXN-T1 board with the **MR-MCXN-T1-GNSS** shield (u-blox NEO-F9P) runs the `gnss` app. Each GNSS fix is published on the ZROS topic `nav_sat_fix` inside the MCU. The `zenoh_px4` bridge converts it to `px4_msgs/SensorGnss` and sends it over zenoh to PX4 uORB `sensor_gnss` (`/fmu/in/sensor_gnss`, 1 Hz) or to ROS 2.

RTK is supported. PX4 publishes RTCM3 corrections on `/fmu/out/rtcm_corrections` (`px4_msgs/RtcmData`), and the node forwards them to the F9P.

```
F9P -> ZROS "nav_sat_fix" -> zenoh_px4 -> zenoh -> PX4 sensor_gnss / ROS 2
PX4 rtcm_corrections (RTCM3) -> zenoh -> zenoh_px4 -> F9P      (optional, RTK)
```

## Prerequisites
- MR-MCXN-T1 base board + MR-MCXN-T1-GNSS shield.
- A GNSS antenna connected to the shield.
- The node on the T1 Ethernet network with PX4 or a zenoh router.
- For RTK: a source of RTCM3 corrections on PX4, e.g. QGroundControl with an NTRIP client connected to an NTRIP caster (such as: rtk2go.com)

## Step 1 — Build (or download)
Use the SDK as described in the [Quick Start, Download or build](../../../../getting-started/mr-mcxn-t1-quick-start.md#download-or-build-the-artifacts):
```sh
west sdk build --platform mr-mcxn-t1 --stack mcxn-t1-ros2-nodes gnss
```
Output: `bin/mr-mcxn-t1/mcxn-t1-ros2-nodes/f9p/gnss/{mcuboot.bin, zephyr.signed.bin}`

## Step 2 — Flash
Follow the [Quick Start, Flash with LinkServer](../../../../getting-started/mr-mcxn-t1-quick-start.md#flash-with-linkserver) from the output directory above.

## Step 3 — Check the data on the node
Open the console ([Quick Start, Flash with LinkServer, step 3](../../../../getting-started/mr-mcxn-t1-quick-start.md#flash-with-linkserver)) and run:
```bash
zros topic echo nav_sat_fix     # lat / lon / alt, fix type, satellites
zros topic info nav_sat_fix
```
A first fix can take some minutes after starting the node.

## Step 4 — Send the data to PX4 / ROS 2
Choose one of the connection scenarios described in the [Overview — Connection scenarios](../../overview/index.md#connection-scenarios) chapter:

#### [Scenario 1: Client - Zenoh Router (ROS 2)](../../overview/index.md#scenario-1-client---zenoh-router-ros-2)

Check the topic data on ROS 2:

```bash
ros2 topic echo /fmu/in/sensor_gnss
```

#### [Scenario 2: Peer - PX4 (no router)](../../overview/index.md#scenario-2-peer---px4-no-router), then [Configure PX4 and check the data](../../overview/index.md#configure-px4-and-check-the-data)

Add subscriber on PX4 (be aware of [Known issues and limitations](../../overview/index.md#known-issues-and-limitations))
```bash
zenoh config add subscriber /fmu/in/sensor_gnss sensor_gnss
```

Configure PX4 in peer mode:
```bash
zenoh config net peer tcp/10.58.0.13:7447#iface=eth0
```

Check the topic data on PX4:
```bash
listener sensor_gnss
```

Check the correction data received by PX4 from the caster:
```bash
listener rtcm_corrections
```

## Step 5 — RTK corrections
1. On PX4, publish the corrections to the node:
   ```bash
   zenoh config add publisher /fmu/out/rtcm_corrections rtcm_corrections
   ```
2. Feed RTCM3 into PX4 (e.g. QGC NTRIP / RTK base, MAVLink `GPS_RTCM_DATA`).
3. On the node, check that frames reach the receiver:
   ```bash
   zenoh_px4 status      # correction counters
   zenoh_px4 rtcm3       # counters + last forwarded frames (type, length, age)
   ```
   - `crc_bad` / `resync_bytes`: bytes that did not form a valid frame (e.g. after a reconnect).
   - `dropped`: frames lost because the receiver UART could not keep up.
4. On PX4, `listener sensor_gnss` shows `fix_type` going from 3D → RTCM_DGNSS → RTK_FLOAT → RTK_FIXED. Without corrections, the receiver keeps a normal 3D fix.

## Known issues and limitations

## References
- App source and details: [robotics-apps](https://github.com/NXP-Robotics/robotics-apps/tree/robotics-0.8.0/mcxn-t1-ros2-nodes/app/gnss)
- Shield: [MR-MCXN-T1-GNSS](../../../hardware-overview/index.md#5-mr-mcxn-t1-f9p-hardware)
- Messages: [PX4 `SensorGnss.msg`](https://github.com/nxp-robotics/robotics-PX4-Autopilot/blob/robotics-0.8.0/msg/SensorGnss.msg), [PX4 `RtcmData.msg`](https://github.com/nxp-robotics/robotics-PX4-Autopilot/blob/robotics-0.8.0/msg/RtcmData.msg)

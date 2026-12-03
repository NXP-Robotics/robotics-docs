# MR-MCXN-T1 UWB Ranging Node (`uwb_ranging_controller`)

## Overview
Two MR-MCXN-T1 boards, each with an **MR-MCXN-T1-UWB** shield (NXP SR250), run a FiRa DS-TWR unicast ranging session:

| Board | Role | Firmware | Stack / example |
|---|---|---|---|
| **A** | Controller / initiator. Publishes the results |MCXN-T1-ROS2 node `uwb_ranging_controller` | `mcxn-t1-ros2-nodes` / `uwb_ranging_controller` |
| **B** | Controlee / responder | Zephyr `ranging_controlee` sample | `zephyr` / `uwb` / `ranging_controlee` |

Board A publishes each measurement (distance, AoA azimuth/elevation, FoM) on the ZROS topic `uwb` inside the MCU. The `zenoh_px4` bridge converts it to `px4_msgs/SensorUwb` and sends it over zenoh to PX4 uORB `sensor_uwb` (`/fmu/in/sensor_uwb`) or to ROS 2.

```
Board B (controlee) ~~~ UWB ~~~ Board A (controller): SR250 -> Zephyr UWB -> ZROS "uwb" -> zenoh_px4 -> zenoh -> PX4 sensor_uwb / ROS 2
```

## Prerequisites
- 2× MR-MCXN-T1 base board + 2× MR-MCXN-T1-UWB shield.
- Board A on the T1 Ethernet network with PX4 or a zenoh router. Board B only needs power.

## Step 1 — Build (or download) both images
Use the SDK as described in the [Quick Start, Download or build](../../../../getting-started/mr-mcxn-t1-quick-start.md#download-or-build-the-artifacts):

```sh
# Board A — controller node app
west sdk build --platform mr-mcxn-t1 --stack mcxn-t1-ros2-nodes uwb_ranging_controller

# Board B — Zephyr controlee sample
west sdk build --platform mr-mcxn-t1 --shield uwb ranging_controlee
```
`west sdk download --platform mr-mcxn-t1` also gives you both images prebuilt.

Output:
```
bin/mr-mcxn-t1/mcxn-t1-ros2-nodes/uwb/uwb_ranging_controller/{mcuboot.bin, zephyr.signed.bin}   # Board A
bin/mr-mcxn-t1/zephyr/uwb/ranging_controlee/{mcuboot.bin, zephyr.signed.bin}                    # Board B
```

## Step 2 — Flash both boards
Flash each board from its own output directory, following the [Quick Start, Flash with LinkServer](../../../../getting-started/mr-mcxn-t1-quick-start.md#flash-with-linkserver).

## Step 3 — Start the controlee (Board B)
Power Board B and open its console ([Quick Start, Flash with LinkServer, step 3](../../../../getting-started/mr-mcxn-t1-quick-start.md#flash-with-linkserver)).

## Step 4 — Start the controller (Board A)
Power Board A, open its console, and run:
```bash
uwb status                 # session state, counters, last measurement
zros topic echo uwb        # live samples: distance, AoA azimuth/elevation, FoM
zros topic hz uwb          # about 5 Hz (200 ms ranging interval)
```

## Step 5 — Send the data to PX4 / ROS 2
Choose one of the connection scenarios described in the [Overview — Connection scenarios](../../overview/index.md#connection-scenarios) chapter:
#### [Scenario 1: Client - Zenoh Router (ROS 2)](../../overview/index.md#scenario-1-client---zenoh-router-ros-2)

Check the topic data on ROS 2:

```bash
ros2 topic echo /fmu/in/sensor_uwb
```

#### [Scenario 2: Peer - PX4 (no router)](../../overview/index.md#scenario-2-peer---px4-no-router), then [Configure PX4 and check the data](../../overview/index.md#configure-px4-and-check-the-data)

Add subscriber on PX4(no PX4 rebuild needed):
```bash
zenoh config add subscriber /fmu/in/sensor_uwb sensor_uwb
```

Configure PX4 in peer mode: 
  ```bash
  zenoh config net peer tcp/10.58.0.15:7447#iface=eth0
  ```

Check the topic data on PX4:
  ```bash
  listener sensor_uwb
  ```

## Known issues and limitations
- The UWB shield is not yet calibrated so the distance, AoA and FoM values are not accurate. Ticket: [TARS-1385](https://jira.sw.nxp.com/browse/TARS-1385).

## References
- App source: [robotics-apps](https://github.com/NXP-Robotics/robotics-apps/tree/robotics-0.8.0/mcxn-t1-ros2-nodes/app/uwb_ranging_controller)
- Shield: [MR-MCXN-T1-UWB](../../../hardware-overview/index.md#7-mr-mcxn-t1-uwb-hardware)
- Controlee sample: Zephyr `samples/uwb/ranging_controlee`
- Message: [PX4 `SensorUwb.msg`](https://github.com/nxp-robotics/robotics-PX4-Autopilot/blob/robotics-0.8.0/msg/SensorUwb.msg)

# MR-MCXN-T1 IO GNSS Node (`io_exp`)

## Overview
One MR-MCXN-T1 board with the **MR-MCXN-T1-IO** shield runs the `io_exp` app. An external u-blox F9P receiver (e.g. Holybro DroneCAN H-RTK F9P Helical) is cabled to the IO shield **UART1** connector.

The app is the same as the [GNSS node](../gnss/index.md). The only difference is the UART the receiver is wired to (FlexComm2 instead of the F9P shield's FlexComm7). Each fix is published on the ZROS topic `nav_sat_fix` inside the MCU. The `zenoh_px4` bridge converts it to `px4_msgs/SensorGps` and sends it over zenoh to PX4 uORB `sensor_gps` (`/fmu/in/sensor_gps`) or to ROS 2. RTK corrections from PX4 (`/fmu/out/gps_inject_data`, `px4_msgs/GpsInjectData`) are supported.

```
F9P --UART1 (FlexComm2, 38400)--> ZROS "nav_sat_fix" -> zenoh_px4 -> zenoh -> PX4 sensor_gps / ROS 2
```

## Prerequisites
- MR-MCXN-T1 base board + MR-MCXN-T1-IO shield.
- **Holybro H-RTK F9P Helical: do the one-time UART setup first.** See [Known issues and limitations](#known-issues-and-limitations).
- The node on the T1 Ethernet network with PX4 or a zenoh router.

## Step 1 — Build (or download)
Use the SDK as described in the [Quick Start, Download or build](../../../../getting-started/mr-mcxn-t1-quick-start.md#download-or-build-the-artifacts):
```sh
west sdk build --platform mr-mcxn-t1 --stack mcxn-t1-ros2-nodes io_exp
```
Output: `bin/mr-mcxn-t1/mcxn-t1-ros2-nodes/io/io_exp/{mcuboot.bin, zephyr.signed.bin}`

## Step 2 — Flash
Follow the [Quick Start, Flash with LinkServer](../../../../getting-started/mr-mcxn-t1-quick-start.md#flash-with-linkserver) from the output directory above.

## Step 3 — Check the data on the node
Open the console ([Quick Start, Flash with LinkServer, step 3](../../../../getting-started/mr-mcxn-t1-quick-start.md#flash-with-linkserver)) and run:
```bash
zros topic echo nav_sat_fix     # lat / lon / alt, fix type, satellites
```

## Step 4 — Send the data to PX4 / ROS 2
Same as the [GNSS node, Step 4](../gnss/index.md#step-4--send-the-data-to-px4--ros-2) (subscriber `sensor_gps` under `subscriptions_multi:`), with one change:

Configure PX4 in peer mode: 
```bash
zenoh config net peer tcp/10.58.0.14:7447#iface=eth0
```

RTK corrections work the same as in the [GNSS node, Step 5](../gnss/index.md#step-5-optional--rtk-corrections).

## Known issues and limitations

### The Holybro DroneCAN H-RTK F9P Helical UART is silent by default
The node reads the receiver through its UART port, which sends nothing out of the box. You have to configure the receiver once. Do it over the module's USB port: it connects straight to the u-blox NEO-F9P and shows up as a COM port. Save the settings to flash so they survive a power cycle.

1. Connect the F9P USB port to the host and open u-center (classic, 22.07 or newer — not u-center 2, which targets M10/X20 receivers).
2. `Receiver -> Port ->` select the F9P COM port. The baud rate does not matter over USB CDC. Check that the green data-flow indicator (bottom right) is on.
3. Open `View -> Generation 9 Configuration View` (the CFG-VALSET editor).
4. Set the keys below. For each one, tick RAM, BBR and Flash, then press Load into Configuration / Set.

   | Configuration key | Value | Notes |
   |---|---|---|
   | `CFG-MSGOUT-UBX_NAV_PVT_UART2` | `1` | Required. This is the only message the node uses |
   | `CFG-UART2-ENABLED` | `1` | Check; usually already set |
   | `CFG-UART2-BAUDRATE` | `38400` | Check; must match the node's `current-speed` |
   | `CFG-UART2INPROT-UBX` | `1` | Check; needed for the node to query the receiver |
   | `CFG-UART2OUTPROT-UBX` | `1` | Check; needed for the receiver to answer |
   | `CFG-UART2OUTPROT-NMEA` | `0` | Optional; keeps the port free of NMEA the node does not parse |

## References
- App source and details: [robotics-apps](https://github.com/NXP-Robotics/robotics-apps/tree/robotics-0.8.0/mcxn-t1-ros2-nodes/app/io_exp)
- Shield: [MR-MCXN-T1-IO](../../../hardware-overview/index.md#4-mr-mcxn-t1-io-hardware)
- Messages: [PX4 `SensorGps.msg`](https://github.com/nxp-robotics/robotics-PX4-Autopilot/blob/robotics-0.8.0/msg/SensorGps.msg), [PX4 `GpsInjectData.msg`](https://github.com/nxp-robotics/robotics-PX4-Autopilot/blob/robotics-0.8.0/msg/GpsInjectData.msg)

# Zenoh_PX4 Communication on the MR-MCXN-T1 using ZROS

## Overview
Each application in the `mcxn-t1-ros2-nodes` stack turns an MR-MCXN-T1 board into a sensor node. The data path is the same for every application:

```
sensor driver -> ZROS topic (inside the MCU) -> zenoh_px4 bridge -> CDR px4_msgs -> zenoh-pico (Ethernet) -> PX4 uORB / ROS 2
```

- **ZROS** is the publish/subscribe layer inside the MCU. See the [ZROS application note](../../zros/index.md).
- The **`zenoh_px4`** bridge reads the ZROS topics, encodes them as CDR `px4_msgs` and publishes them over **zenoh** on `<domain>/fmu/in/<topic>/...`.

The MR-MCXN-T1 node supports two link
topologies (the CDR wire payload is
byte-identical in both):

- client/server — the MR-MCXN-T1 node is a zenoh client that connects to an
  zenoh router (the server), typically on a Linux host / NavQ95 A55 core running Linux. The samples
  then appear as native ROS 2 topics to any `rmw_zenoh` application.
- peer-to-peer — a direct, router-free link to PX4. Here the MR-MCXN-T1 node is the
  listener and PX4 connects to it; the samples are fused into PX4's uORB.
  There is no ROS 2 graph discovery; only the CDR payload matters.
## Topology
![mr-mcxn-t1-topology](resources/mr-mcxn-t1-topology.svg)

This page covers the steps that are **the same for every application**: node defaults, link mode, and PX4 setup. Each application page explains how to build, flash and check the data:

| Application | Shield | Application page |
|---|---|---|
| `optical_flow` | MR-MCXN-T1-OFLO | [Optical flow node](../applications/oflo/index.md) |
| `gnss` | MR-MCXN-T1-GNSS (F9P) | [GNSS node](../applications/gnss/index.md) |
| `io_exp` | MR-MCXN-T1-IO + external F9P | [IO GNSS node](../applications/io_exp/index.md) |
| `uwb_ranging_controller` | MR-MCXN-T1-UWB | [UWB ranging node](../applications/uwb_ranging/index.md) |

## Prerequisites
- The application is built and flashed, and the serial console is open. See the application page and the [MR-MCXN-T1 Quick Start](../../../getting-started/mr-mcxn-t1-quick-start.md).
- The device on the other end:
  - **Client mode:** a zenoh router (`rmw_zenohd`) on a Linux host or on the NavQ95 A55 core. For NavQ95, follow the [ROS 2 multinode setup](../../../../mr-navq95/middleware/ros2/ros2-multinode.md).
  - **Peer mode:** a PX4 target (RT1176, Tropic, NavQ95 M7) running the zenoh module.
- The node and the other device must be on the same IP subnet (`10.58.0.0/16` by default).

## Node default configuration

| Application | Node IP | Power-on mode / locator | ZROS topic(s) → PX4 topic(s) (`/fmu/in/...`) |
|---|---|---|---|
| `optical_flow` | `10.58.0.12/16` | client, `tcp/10.58.0.1:7447` | `optical_flow_raw` → `sensor_optical_flow`, `argus` → `distance_sensor`, `imu0` → `sensor_combined` |
| `gnss` | `10.58.0.13/16` | client, `tcp/10.58.0.1:7447` | `nav_sat_fix` → `sensor_gps` |
| `io_exp` | `10.58.0.14/16` | client, `tcp/10.58.0.1:7447` | `nav_sat_fix` → `sensor_gps` |
| `uwb_ranging_controller` | `10.58.0.15/16` | client, `tcp/10.58.0.1:7447` | `uwb` → `sensor_uwb` |

Mode and locator are runtime settings that you can change from the shell.

The node IP address can also be changed at runtime from the node console, for
example to move the node to another subnet:

```bash
net iface                                      # show the current address
net ipv4 del 1 10.58.0.12                      # remove the default address
net ipv4 add 1 192.168.10.120 255.255.255.0    # add the new address
net iface                                      # check the new configuration
```

The address change is not persistent and is lost at the next reset.

## General MR-MCXN-T1 shell command reference

| Command | What to check |
|---|---|
| `net iface` | `oper=UP, carrier=ON`, `100 Mbits full-duplex`, expected IP |
| `net stats` | RX/TX counters increase |
| `net conn` | an `ESTABLISHED` entry on port `7447` once the zenoh link is up |
| `zros node list` | `zenoh_px4` is present |
| `zros topic list` | the application's ZROS topics |
| `zros topic echo <topic>` / `zros topic info <topic>` | live samples / topic info |
| `zenoh_px4 status` | bridge running, session open |
| `zenoh_px4 config show` | `mode`, `locator`, `running: 1` |

## Connection scenarios
As mentioned before, the MR-MCXN-T1 node can be connected in two ways. Choose the one that matches your setup:

| Scenario | Node role | Other end | Use when |
|---|---|---|---|
| [Scenario 1](#scenario-1-client---zenoh-router-ros-2) | zenoh client | zenoh router (`rmw_zenohd`) on Linux / NavQ95 A55 | You want the data as ROS 2 topics |
| [Scenario 2](#scenario-2-peer---px4-no-router) | zenoh peer (listener) | PX4 (RT1176, Tropic, NavQ95 M7) | You want the data directly in PX4 uORB, without a router |

## Scenario 1: Client - Zenoh Router (ROS 2)
The node is a zenoh client, and `<locator>` is the **remote router** address. The node shows up in the ROS 2 graph, and any `rmw_zenoh` consumer (including PX4 through the router) can see its topics.

```bash
zenoh_px4 config net client tcp/10.58.0.1:7447
zenoh_px4 restart
```

Optional, to persist the configuration across reboots:
```bash
zenoh_px4 config save
```

On the router host, start `rmw_zenohd` and check:
```bash
ros2 topic list | grep /fmu/in
ros2 topic echo /fmu/in/<px4_topic>     # needs px4_msgs in the ROS 2 workspace
```

## Scenario 2: Peer - PX4 (no router)
PX4's zenoh module can only *connect* in peer mode: it sets `MODE`/`CONNECT` but never `LISTEN`. So the **node listens and PX4 connects**. In this mode, `<locator>` is the node's **local listen address**, not a remote target:

```bash
zenoh_px4 config net peer tcp/0.0.0.0:7447      # all interfaces (or tcp/<node IP>:7447)
zenoh_px4 restart
```

Optional, to persist the configuration across reboots:
```bash
zenoh_px4 config save
```

There is no ROS 2 discovery in this mode. Only the CDR payload, which is identical in both modes, reaches PX4 uORB.

### Configure PX4 and check the data

Run on the PX4 NSH shell. The application page tells you which `<px4_topic>` to use.

1. Map only the topics you need. PX4's zenoh link does not work with the full default publisher/subscriber set. See [Known issues and limitations](#known-issues-and-limitations).
   ```bash
   zenoh stop
   cd /fs/microsd/zenoh
   echo -n "" > pub.csv
   echo -n "" > sub.csv
   zenoh config add subscriber /fmu/in/<px4_topic> <px4_topic>     # once per topic
   ```
2. Put PX4 on the node subnet:
   ```bash
   ifconfig                                   # check
   ifconfig eth0 10.58.0.10 netmask 255.255.0.0
   ```
3. Connect, either to the node directly (Mode B) or to the router (Mode A):
   ```bash
   zenoh config net peer tcp/<node IP>:7447#iface=eth0      # e.g. tcp/10.58.0.12:7447#iface=eth0
   zenoh start
   ```
4. Check the data:
   ```bash
   uorb top <px4_topic> [<px4_topic> ...]
   listener <px4_topic>
   ```

## Known issues and limitations
1. There is a known limitation on PX4: the Zenoh communication is not working with the standard publishers/subscribers default configuration. It needs to be trimmed.

   Run these commands on PX4 NSH shell:
   ```bash
   zenoh stop
   cd /fs/microsd/zenoh
   echo -n "" > pub.csv
   echo -n "" > sub.csv

   (for oflo)
   zenoh config add subscriber /fmu/in/distance_sensor distance_sensor
   zenoh config add subscriber /fmu/in/sensor_optical_flow sensor_optical_flow
   zenoh config add subscriber /fmu/in/sensor_combined sensor_combined
   
   (for gnss and io_exp)
   zenoh config add subscriber /fmu/in/sensor_gps sensor_gps
   zenoh config add publisher /fmu/out/gps_inject_data gps_inject_data
   
   (for uwb)
   zenoh config add subscriber /fmu/in/sensor_uwb sensor_uwb
   ```
2. If you save the zenoh configuration (`zenoh_px4 config save`) on MR-MCXN-T1 node, you need to power-cycle the board because, while the configuration is being written into memory, the DMA sensor data flow is interrupted and it doesn't recover properly after that.


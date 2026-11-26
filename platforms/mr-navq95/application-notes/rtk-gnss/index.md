# RTK GNSS on MR-NavQ95

This application note describes how to connect an RTK-capable GNSS receiver to the
MR-NavQ95 and feed it RTK corrections, so that PX4 running on the Cortex-M7 reaches an
RTK fixed position.

## Connection scenarios

| Scenario | Receiver connection | Position data path | Use when |
|---|---|---|---|
| [Scenario 1](#scenario-1-receiver-connected-directly-to-px4-on-the-m7) | Receiver cabled directly to the MR-NavQ95 IO board (UART) | Receiver -> PX4 `gps` driver on the M7 | The receiver is mounted on the vehicle next to the MR-NavQ95 |
| Scenario 2 | Receiver on an MR-MCXN-T1 node (GNSS shield or IO shield) | MR-MCXN-T1 -> Zenoh over T1 Ethernet -> PX4 | The receiver sits on a remote sensor node. See the [MR-MCXN-T1 GNSS node](../../../mr-mcxn-t1/application-notes/zenoh/applications/gnss/index.md) and the [IO GNSS node](../../../mr-mcxn-t1/application-notes/zenoh/applications/io_exp/index.md) |

---

## Scenario 1: Receiver connected directly to PX4 on the M7

This scenario sets up the Holybro H-RTK F9P GNSS module on the MR-NavQ95 (PX4 on the
Cortex-M7) and feeds it RTK corrections from an NTRIP caster. **Only configuration is
required: no code change and no image rebuild.**

### 1. Overview

| Item | Value |
|---|---|
| Flight controller | MR-NavQ95, PX4 on the Cortex-M7 (nsh via `/dev/ttynsh`) |
| GNSS module | Holybro H-RTK F9P (u-blox ZED-F9P), UART connection (6-pin cable = F9P **UART1**) |
| MR-NavQ95 connector | **IO J8 GPS** on the IO expansion board (UART5) |
| PX4 port | **GPS1 = `/dev/ttyS4`** |
| Baud rate | **38400** (UBX in/out) |
| RTCM source | Any NTRIP client that forwards RTCM3 corrections to PX4 as MAVLink `GPS_RTCM_DATA` |

```mermaid
flowchart LR
  N[NTRIP caster] -->|RTCM3| C[NTRIP client]
  C -->|"MAVLink GPS_RTCM_DATA"| M[PX4 M7<br/>gps_inject_data]
  M --> G[PX4 gps driver]
  G -->|"/dev/ttyS4 @38400"| F[ZED-F9P UART1]
  F -->|UBX position| G --> S[sensor_gps]
```

#### Prerequisites

- MR-NavQ95 with the Linux image and the PX4 M7 firmware flashed. See the
  [MR-NavQ95 Quick Start](../../getting-started/mr-navq95-quick-start.md).
- Holybro H-RTK F9P module and its GPS cable.
- Access to an NTRIP caster and a mountpoint (base station) near the vehicle.
- An NTRIP client that can reach PX4 over MAVLink, running on the MR-NavQ95 A55 or on
  another host on the network.

### 2. Hardware connection

<img alt="Holybro H-RTK F9P GNSS module" src="resources/img/holybro-h-rtk-f9p.jpg" width="480">

*Figure 1. Holybro H-RTK F9P GNSS module.*

1. Connect the module's GPS cable to the **J8 GPS** connector on the MR-NavQ95 IO expansion
   board (UART5, PX4 GPS1 port). The connector position is shown in the
   [Board overview](../../user-manual/hardware.md#board-overview) and its pinout in
   [IO J8 GPS](../../user-manual/hardware.md#io-j8-gps).
2. Cable pinout (module side, from the power pin): **PWR, RX, TX, nc, nc, GND**.
3. When powered, the green **PWR** LED on the module is on.
4. For a position fix the antenna needs a **clear view of the sky** (no fix indoors).

### 3. GNSS setup on PX4 (nsh on the M7)

#### 3.1 Parameters (once, persistent)

```
param set GPS_1_CONFIG 201
param set SER_GPS1_BAUD 38400
param set GPS_UBX_MODE 0
param save
```

| Parameter | Value | Purpose |
|---|---|---|
| `GPS_1_CONFIG` | `201` | Main GPS driver on the GPS1 port (`/dev/ttyS4`) |
| `SER_GPS1_BAUD` | `38400` | Fixed baud rate. With auto-baud (`0`) the module may not be detected at boot (TARS-1189) |
| `GPS_UBX_MODE` | `0` | Normal mode; RTCM injection enabled |

#### 3.2 Start / restart the GPS driver

If the module is not detected after boot, or to restart the driver with a clean state:

```
gps stop
gps start -d /dev/ttyS4 -b 38400
```

#### 3.3 Verify the receiver

```
gps status
```

Expected output:

```
INFO  [gps] protocol: UBX
INFO  [gps] status: OK, port: /dev/ttyS4, baudrate: 38400
INFO  [gps] rate reading:                 ~2700 B/s
INFO  [gps] rate position:                5.00 Hz
```

```
listener sensor_gps
```

### 4. RTK corrections

#### 4.1 How corrections reach the receiver

To reach an RTK fix, the receiver needs RTCM3 corrections from a base station near the
vehicle. In this setup they travel as follows:

1. An **NTRIP client** connects to an NTRIP caster, selects a mountpoint and receives the
   RTCM3 stream.
2. The client sends each RTCM3 frame to PX4 as MAVLink **`GPS_RTCM_DATA`** messages. Frames
   longer than 180 B are split into fragments; PX4 reassembles them.
3. The PX4 `mavlink` module publishes the data on `gps_inject_data`.
4. The PX4 `gps` driver writes the frames to the receiver over `/dev/ttyS4`.

Any NTRIP client that produces MAVLink `GPS_RTCM_DATA` can be used, for example a ground
control station with NTRIP support or a client running on the MR-NavQ95 A55. Follow the
client's own documentation for the caster, mountpoint and credential settings.

> Keep NTRIP credentials out of shell history and shared scripts, for example by passing
> them through environment variables or a protected configuration file.

#### 4.2 M7: provide a MAVLink link for the client (after every boot)

PX4 needs a MAVLink instance that the NTRIP client can reach. On the M7, set an IP address
on `eth0` and start a UDP MAVLink instance that points to the host running the client:

```
ifconfig eth0 <M7_IP> netmask <NETMASK> dr <GATEWAY_IP>
mavlink start -u <LOCAL_PORT> -o <REMOTE_PORT> -t <CLIENT_IP> -r 200000
```

| Option | Meaning |
|---|---|
| `-u <LOCAL_PORT>` | local UDP port on the M7 |
| `-o <REMOTE_PORT>` | UDP port the NTRIP client listens on (**must match** the client's MAVLink connection setting) |
| `-t <CLIENT_IP>` | IP address of the host running the NTRIP client |
| `-r 200000` | max MAVLink data rate (B/s); leaves enough bandwidth for the correction stream |

> If the client runs on the A55, M7 to A55 traffic goes through the SJA1110 CPU-port hairpin
> and needs at least one `trx` port to be linked. See
> [Ethernet, Section 3](../ethernet/index.md#3-interface-partitioning-a55m7).

#### 4.3 Check the correction source

Before using a new base, check that its RTCM3 frames are **<= 255 B** (see
[section 5](#5-rtcm-message-size-restriction)). Look at the message types the base
announces in the caster source table, or record a sample of the stream and check the
largest frame size. Bases that send MSM4 observations are normally compatible.

#### 4.4 M7: verify the injection

With the NTRIP client sending corrections, reset the counters, wait about 60 s, then check:

```
perf reset
gps status
perf
listener sensor_gps
```

| Check | OK | Not OK |
|---|---|---|
| `gps status` -> `rate RTCM injection` | about the number of RTCM messages/s of the base (for example ~6 Hz) | `0.00 Hz` |
| `perf` -> `gps: rtcm buf full` | **0** | increasing (corrections are dropped) |
| `perf` -> `gps: tx buf full` | slowly increasing (normal) | increasing while injection is 0 Hz |
| `sensor_gps` -> `rtcm_crc_failed` | `False` | `True` |
| `sensor_gps` -> `fix_type` (outdoors) | 3 (3D) -> 5 (RTK float) -> **6 (RTK fixed)** | stays 3 with satellites visible |

### 5. RTCM message size restriction

#### 5.1 Rule

> **Every RTCM3 message (frame) sent to the module must be <= 255 bytes.**
>
> A single larger frame blocks the RTCM injection **permanently** until the GPS driver is
> restarted (`gps stop` / `gps start -d /dev/ttyS4 -b 38400`).

#### 5.2 Reason

The PX4 GPS driver writes only **complete** RTCM frames to the UART, and only when the whole
frame fits into the free space of the UART transmit buffer. On `/dev/ttyS4` this buffer is
**256 B** (max. 255 B free). A frame larger than 255 B never fits: it stays at the head of the
queue and all following corrections are blocked behind it.

This limit is fixed in the firmware image and **cannot be changed by parameters or nsh
commands**. The only setup-level action is to choose a correction source whose frames are
small enough.

| Stage | Max size |
|---|---|
| RTCM3 frame (protocol) | 1029 B |
| MAVLink `GPS_RTCM_DATA` (fragmented and reassembled by PX4) | 4 x 180 B = 720 B |
| PX4 `gps_inject_data` | 300 B chunks (reassembled by the driver) |
| **UART TX buffer `/dev/ttyS4`** | **255 B** <- limiting stage |

### 6. Quick reference

**M7 (nsh), once**

```
param set GPS_1_CONFIG 201
param set SER_GPS1_BAUD 38400
param set GPS_UBX_MODE 0
param save
```

**M7 (nsh), after every boot**

```
gps stop
gps start -d /dev/ttyS4 -b 38400
ifconfig eth0 <M7_IP> netmask <NETMASK> dr <GATEWAY_IP>
mavlink start -u <LOCAL_PORT> -o <REMOTE_PORT> -t <CLIENT_IP> -r 200000
gps status
```

**M7 (nsh), during injection**

```
perf reset
gps status
perf
listener sensor_gps
```

---

## References

- Connector pinout: [MR-NavQ95 Hardware Overview, IO J8 GPS](../../user-manual/hardware.md#io-j8-gps)
- M7 to A55 networking: [Ethernet application note](../ethernet/index.md)
- Remote-node alternative: [MR-MCXN-T1 GNSS node](../../../mr-mcxn-t1/application-notes/zenoh/applications/gnss/index.md)

## Revision history

| Version | Description |
|---------|-------------|
| v0 | Initial release: Scenario 1, Holybro H-RTK F9P on UART to PX4 on the M7, RTK corrections from an NTRIP client over MAVLink |

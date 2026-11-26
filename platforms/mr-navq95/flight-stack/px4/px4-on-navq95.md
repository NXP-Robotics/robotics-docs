# PX4 on the MR-NavQ95 Cortex-M7

On the MR-NavQ95, PX4 runs on NuttX on the Cortex-M7 real-time core of the
i.MX 95. Linux runs on the Cortex-A55 cores and provides storage, networking,
and the companion-computer stack. The two domains communicate over RPMsg
(OpenAMP over shared memory). This page describes how PX4 depends on Linux and
how to connect a ground station.

For flashing the PX4 image, see the
[MR-NavQ95 Quick Start](../../getting-started/mr-navq95-quick-start.md).
For PX4 configuration, flight modes, and tuning, see the
[PX4 User Guide (v1.17)](https://docs.px4.io/v1.17/en/).

## Architecture

| Core | Software | Role |
|---|---|---|
| 6x Cortex-A55 | Linux (Ubuntu 24.04 PoC), ROS 2 | Companion compute, networking, storage for PX4, mavlink-router |
| Cortex-M7 | PX4 on NuttX, started by MCUboot | Flight control, sensors, actuator outputs |
| Cortex-M33 | NXP System Manager | Boot, clocks, power, and resets |

The Cortex-M7 is isolated from Linux: its code runs from TCM and the octal NOR
flash, so Linux workloads do not affect the real-time control loop.

## RPMsg links between PX4 and Linux

PX4 has no local storage and no direct network interface on this board. It
uses RPMsg devices that Linux exposes:

| Linux device or path | PX4 side | Purpose |
|---|---|---|
| `/dev/ttynsh` | NSH console | PX4 shell (`picocom /dev/ttynsh`) |
| `/dev/ttyproxy` | `mavlink ... -m onboard` at 921600 baud | Main MAVLink link, routed by mavlink-router |
| `/dev/ttymavmin` | `mavlink ... -m minimal` at 115200 baud | Second, low-rate MAVLink link |
| `/dev/ttyros` | Not used | Reserved for uXRCE-DDS |
| `/fs/rpmsg` | rpmsgfs | Parameters (`/fs/rpmsg/params`), dataman, and flight logs |

> Note: The PX4 parameters are stored on the Linux file system. They can be
> read and written only after Linux has booted and the `rpmsgfs-server`
> service is running.

## Connecting QGroundControl

`mavlink-router` runs on Linux and forwards MAVLink between `/dev/ttyproxy`
and network endpoints. QGroundControl, MAVSDK, ROS 2 nodes, or mission
applications can be connected at the same time.

The default configuration is `/etc/mavlink-router/main.conf`:

- UART endpoint `/dev/ttyproxy`, 921600 baud, flow control enabled
- UDP server endpoint on `0.0.0.0`, port `10000`
- TCP server on port `5760` (mavlink-router default)

To connect QGroundControl, add a UDP or TCP comm link to the MR-NavQ95 IP
address and one of these ports. To send MAVLink to a fixed ground-station
address instead, add a `[UdpEndpoint]` section with `Mode = Normal` and the
ground-station address, then restart the service.

## Troubleshooting

If QGroundControl does not find the vehicle, check the Linux side before
debugging PX4:

```sh
ls -l /dev/ttyproxy /dev/ttynsh           # RPMsg links are present
systemctl status mavlink-router           # router is running
systemctl status rpmsgfs-server           # PX4 storage is served
```

If `/dev/ttyproxy` is missing, the Cortex-M7 image is not running or has not
created its RPMsg endpoints. Open `/dev/ttynsh` to check the PX4 console.

# MR-NavQ95 Ethernet Guide

## Introduction

This application note describes the Ethernet networking subsystem of the
MR-NavQ95 vehicle computer (based on the NXP i.MX&nbsp;95 applications
processor) and shows how to bring up and use its wired network interfaces on the
Linux (Cortex-A55) side, including the T1 Switch (SJA1110) expansion
board.

It covers the available Ethernet ports and their mapping to Linux interfaces, the
T1 Switch expansion board and T1 adapter, detecting the SJA1110 switch, the
default VLAN/bridge configuration that is applied automatically by a systemd
service, gPTP (IEEE&nbsp;802.1AS) time synchronization across the switch ports,
interface partitioning between the Cortex-A55 (Linux) and Cortex-M7 (PX4/NuttX)
domains, an advanced/power-user path for manual configuration and the known
issues and limitations.

It is intended for engineers integrating MR-NavQ95 into a networked robotics
application, whether the board is connected over standard Ethernet or over the
automotive 100BASE-T1 / 1000BASE-T1 ports provided by the SJA1110 switch.

## 1. Ethernet subsystem architecture

The MR-NavQ95 board exposes the following Ethernet ports:

- Standard Ethernet 1&nbsp;Gbps - RJ45 connector.
- XGMII-based networking expansion boards:
  - MR-NAVQ95E-T1S: T1 Switch utilizing the NXP SJA1110 - 6×100BASE-T1 +
    2×1000BASE-T1 (1000BASE-T1 ports not currently usable).

### 1.1 Ports mapping to Linux interfaces

- 1&nbsp;Gbps RJ45 port mapped to `end0`.
- 6×100BASE-T1 ports mapped to `trx1`..`trx6`.
- `end1` is the SJA1110 DSA (Distributed Switch Architecture) conduit (CPU)
  interface. It is the interface involved in the SJA1110 VLAN configuration and
  carries traffic between the Linux host and the switch ports. `end0` and `end1`
  are distinct interfaces: `end0` is the standalone 1&nbsp;Gbps RJ45 port, while
  `end1` is the link to the SJA1110 switch.

<p align="left">
  <img src="resources/navq95board.png" alt="MR-NavQ95 board with expansion cards" width="600">
</p>

### 1.2 T1 adapter

The T1 adapter is used to connect a 100BASE-T1 port to standard RJ45 equipment:

- T1 connector (JST-2 wire) - to be connected to `trx1`..`trx6`.
- Power connector (JST-3 wire) - not used.
- Micro-USB connector - used for power.

<p align="left">
  <img src="resources/t1adapter.png" alt="T1 adapter" width="600">
</p>

The T1 adapter is connected to a T1 port and exposes an RJ45 connector to plug
into other devices.

## 2. Using Ethernet via the SJA1110 interfaces

### 2.1 Detecting the SJA1110 switch

When the T1S (SJA1110 switch) expansion card is installed, the following output
can be observed during Linux boot:

```
root@imx95-navq:/home/user# dmesg | grep -i sja
[   14.944635] sja1105 spi0.1: Probed switch chip: SJA1110A
[   15.467874] sja1105 spi0.1: configuring for fixed/2500base-x link mode
[   15.521648] sja1105 spi0.1: Link is Up - 2.5Gbps/Full - flow control off
[   15.534243] sja1105 spi0.1 trx1 (uninitialized): PHY [spi0.1-base-t1:01] driver [NXP C45 TJA1103] (irq=POLL)
[   15.546102] sja1105 spi0.1 trx2 (uninitialized): PHY [spi0.1-base-t1:02] driver [NXP C45 TJA1103] (irq=POLL)
[   15.559029] sja1105 spi0.1 trx3 (uninitialized): PHY [spi0.1-base-t1:03] driver [NXP C45 TJA1103] (irq=POLL)
[   15.573131] sja1105 spi0.1 trx4 (uninitialized): PHY [spi0.1-base-t1:04] driver [NXP C45 TJA1103] (irq=POLL)
[   15.586113] sja1105 spi0.1 trx5 (uninitialized): PHY [spi0.1-base-t1:05] driver [NXP C45 TJA1103] (irq=POLL)
[   15.601885] sja1105 spi0.1 trx6 (uninitialized): PHY [spi0.1-base-t1:06] driver [NXP C45 TJA1103] (irq=POLL)
```

Using a T1 adapter is required for connecting to other equipment, in the absence
of a T1-compatible device.

### 2.2 Preventing NetworkManager from managing the T1 interfaces

NetworkManager should be disabled and/or the interfaces associated with the
SJA1110 should not be managed by NetworkManager, which could cause IP settings
to be overridden. This is achieved by creating
`/etc/NetworkManager/conf.d/99-trx-unmanaged.conf` with the following content:

```
[device-trx-unmanaged]
match-device=interface-name:trx1;interface-name:trx2;interface-name:trx3;interface-name:trx4;interface-name:trx5;interface-name:trx6;interface-name:end1;interface-name:br0
managed=0
```

Then restart NetworkManager:

```bash
sudo systemctl restart NetworkManager
```

### 2.3 Default networking configuration (automatic service)

On the MR-NavQ95 image, the SJA1110 VLAN/bridge layout and gPTP time
synchronization are configured automatically by the `sja1110-config` package.
This package installs and auto-enables three systemd services, so no manual
setup is required out of the box:

| Service | Type | Purpose |
| --- | --- | --- |
| `sja1110-vlan.service` | oneshot | Builds the VLAN-filtering bridge over the switch ports (`/usr/sbin/sja1110-vlan-setup.sh`). |
| `gptp-bridge.service` | ptp4l | gPTP (802.1AS) boundary clock relaying time across the switch ports. |
| `phc2sys-gptp.service` | phc2sys | Disciplines the Linux system clock to gPTP time. |

The VLAN setup service (`sja1110-vlan.service`) applies the following default
layout:

- A VLAN-filtering bridge `br0` over the DSA user ports `trx1`..`trx6`.
- VLAN&nbsp;10: `trx1`, `trx2`, `trx3` (untagged access ports).
- VLAN&nbsp;20: `trx4`, `trx5`, `trx6` (untagged access ports).
- VLAN upper interfaces `br0.10` and `br0.20` on the bridge.
- The Cortex-M7 Ethernet interface (`end1` VF&nbsp;1) assigned to VLAN&nbsp;20.
- TCP checksum offload disabled on `end1` (see Section&nbsp;6).

The setup script is idempotent and non-destructive: it creates `br0` and the
VLAN uppers only if they are missing and re-asserts the configuration, so it is
safe to re-run and to retry on a failed boot. It never deletes `br0` or the VLAN
uppers at runtime.

Check that the services are active:

```bash
systemctl status sja1110-vlan gptp-bridge phc2sys-gptp
```

Verify the resulting VLAN membership:

```
root@imx95-navq:/home/user# bridge vlan show
port              vlan-id
trx1              10 PVID Egress Untagged
trx2              10 PVID Egress Untagged
trx3              10 PVID Egress Untagged
trx4              20 PVID Egress Untagged
trx5              20 PVID Egress Untagged
trx6              20 PVID Egress Untagged
br0               10
                  20
```

Devices connected to ports in VLAN&nbsp;10 can communicate with each other and
devices connected to ports in VLAN&nbsp;20 can communicate with each other.
Traffic between VLAN&nbsp;10 and VLAN&nbsp;20 is isolated.

To change the port-to-VLAN mapping, edit the `VLAN10_PORTS` / `VLAN20_PORTS`
lists (and `M7_VF_VLAN`) at the top of `/usr/sbin/sja1110-vlan-setup.sh` and
restart the service:

```bash
sudo systemctl restart sja1110-vlan
```

If you prefer to configure the switch entirely by hand, see
Section&nbsp;5 (Advanced / power-user manual configuration), which explains how
to disable these services first.

### 2.4 Assigning IP addresses from Linux (br0.10 / br0.20)

The `sja1110-vlan.service` creates the VLAN upper interfaces `br0.10` and
`br0.20` on the bridge, but it does not assign them IP addresses. These two
interfaces are the Linux host's L3 presence on VLAN&nbsp;10 and VLAN&nbsp;20
respectively: assigning an IP address to `br0.10` lets Linux communicate with
devices on the VLAN&nbsp;10 ports (`trx1`..`trx3`) and assigning an IP address
to `br0.20` lets Linux communicate with devices on the VLAN&nbsp;20 ports
(`trx4`..`trx6`, which also includes the Cortex-M7 interface by default).

Assign an address to each VLAN interface from Linux, for example:

```bash
sudo ip addr add 192.168.10.1/24 dev br0.10
sudo ip addr add 192.168.20.1/24 dev br0.20
```

Confirm the addresses and that the interfaces are up:

```bash
ip addr show br0.10
ip addr show br0.20
```

With `br0.20` set to `192.168.20.1/24`, the Linux host can, for example, ping a
device at `192.168.20.100` connected to `trx6`. Use `br0.10` in the same way for
VLAN&nbsp;10 devices.

> **Note:** The Linux host (A55) cannot communicate with the Cortex-M7 over
> these interfaces. Traffic between the M7 and the A55 is not currently
> possible; this is a known limitation (see Section&nbsp;6). The A55 (via
> `br0.10`/`br0.20`) and the M7 can each reach external devices connected over
> the T1 ports, but not each other.

> **Note:** To make the addresses persistent across reboots, configure them
> through your preferred network management method (for example a systemd-
> networkd `.network` file) rather than running `ip addr add` by hand, since the
> manual command does not survive a reboot.

## 3. gPTP (IEEE 802.1AS) time synchronization

The MR-NavQ95 can act as an IEEE&nbsp;802.1AS (gPTP) time-aware bridge
(boundary clock) across the SJA1110 switch ports. A grandmaster connected on one
switch port and time receivers connected on the other switch ports stay
synchronized through the NavQ95, which relays gPTP between the ports.

This is provided by two of the auto-enabled services described in
Section&nbsp;2.3: `gptp-bridge.service` (the ptp4l boundary clock) and
`phc2sys-gptp.service` (host-clock discipline).

### 3.1 Role and topology

- The NavQ95 runs as a boundary clock / time-aware bridge - not a grandmaster
  and not a plain slave.
- `trx1` is the grandmaster-facing port; `trx2`..`trx6` face the downstream
  time receivers.
- The NavQ95 never becomes grandmaster: `gmCapable` is disabled and
  `priority1`/`priority2` are set to the lowest usable value (254), so the BMCA
  (Best Master Clock Algorithm) always selects the real grandmaster reachable
  via `trx1`.

### 3.2 Configuration summary

The ptp4l boundary clock is configured by
`/etc/linuxptp/gptp-bridge.conf`. The important settings are:

- `delay_mechanism P2P` and `network_transport L2` with
  `transportSpecific 0x1` - the peer-delay mechanism over raw L2 required by
  gPTP.
- `follow_up_info 1` and `path_trace_enabled 1` - emit the 802.1AS Follow_Up
  information TLV and the Announce Path Trace TLV. Without these, a strict
  802.1AS receiver (for example Zephyr `net_gptp`) rejects the plain
  IEEE-1588-sized messages.
- `logAnnounceInterval 0` (one Announce per second) and `logSyncInterval -3`
  (8 Sync per second) - the gPTP defaults.
- `neighborPropDelayThresh 1000000` (ns) - a 1&nbsp;ms peer-delay budget so a
  normal T1 link stays `asCapable`.
- `time_stamping hardware` - hardware timestamping via the SJA1105/SJA1110 DSA
  PTP clock.
- A `[trx1]`..`[trx6]` section per port, so all switch ports participate in the
  boundary clock.

The host system clock is disciplined by `phc2sys` in **one-way** mode:

```
/usr/sbin/phc2sys -s trx1 -c CLOCK_REALTIME -O 0 -w -m
```

This copies the SJA1110 PHC (resolved from the `trx1` port) into
`CLOCK_REALTIME`. One-way mode is used deliberately: in a boundary clock, ptp4l
already owns and disciplines the switch PHC. Automatic mode (`-a -r`) would let
phc2sys also steer that PHC, so the two servos would fight, the PHC would
jitter and downstream receivers would never converge. The explicit
source/sink form only ever writes the Linux system clock and never touches the
PHC.

### 3.3 Verifying synchronization

Check that both services are running:

```bash
systemctl status gptp-bridge phc2sys-gptp
```

Follow the ptp4l log to confirm the boundary clock has locked to the
grandmaster (look for the servo reaching a steady state with small offsets and
ports reaching the expected PTP states):

```bash
journalctl -u gptp-bridge -f
```

Follow the phc2sys log to confirm the system clock is being disciplined:

```bash
journalctl -u phc2sys-gptp -f
```

### 3.4 Restart ordering note

`gptp-bridge.service` is tied to `sja1110-vlan.service` via `PartOf=`, so when
the VLAN/bridge setup is stopped or restarted, ptp4l is stopped/restarted too.
This releases ptp4l's references to the switch ports before the bridge is
touched, which avoids a `unregister_netdevice: waiting for br0 to become free`
condition. If you stop or restart the networking manually, stop the gPTP
services first (see Section&nbsp;5).

## 4. Interface partitioning (A55/M7)

The default configuration already assigns the Cortex-M7 Ethernet interface
(`end1` VF&nbsp;1) to VLAN&nbsp;20 (see Section&nbsp;2.3). This section shows how
to use Ethernet from the M7 (PX4/NuttX) and how to move the M7 to a different
VLAN.

### 4.1 Using Ethernet from the M7 (PX4/NuttX)

Using Ethernet from the M7 running PX4/NuttX requires accessing the NSH console
of PX4 and setting an IP address for the `eth0` interface.

```
root@imx95-navq:/home/user# picocom /dev/ttynsh
nsh>
nsh> ifconfig eth0 192.168.20.200 netmask 255.255.255.0
nsh> ifconfig
...
eth0    Link encap:Ethernet HWaddr 02:04:9f:00:11:00 at RUNNING mtu 576
        inet addr:192.168.20.200 DRaddr:192.168.20.1 Mask:255.255.255.0

nsh>
nsh> ping 192.168.20.100
PING 192.168.20.100 56 bytes of data
56 bytes from 192.168.20.100: icmp_seq=0 time=2.0 ms
56 bytes from 192.168.20.100: icmp_seq=1 time=1.0 ms
...
56 bytes from 192.168.20.100: icmp_seq=9 time=2.0 ms
10 packets transmitted, 10 received, 0% packet loss, time 10010 ms
rtt min/avg/max/mdev = 1.000/1.300/2.000/0.458 ms
nsh>
```

With the M7 on VLAN&nbsp;20 (the default), it can reach devices connected to the
VLAN&nbsp;20 switch ports (`trx4`..`trx6`).

### 4.2 Moving the M7 to another VLAN

To place the M7 on VLAN&nbsp;10 instead (so it can reach devices on
`trx1`..`trx3`), change `M7_VF_VLAN` to `10` in
`/usr/sbin/sja1110-vlan-setup.sh` and restart the service, or set it directly:

```bash
ip link set dev end1 vf 0 trust on
ip link set dev end1 vf 1 trust on
ip link set end1 vf 1 vlan 10
```

Then set new IP settings in NSH, e.g.:

```
nsh> ifconfig eth0 192.168.10.200 netmask 255.255.255.0
```

## 5. Advanced / power-user manual configuration

> **Warning:** The steps in this section are for advanced users who want to
> configure the SJA1110 switch by hand instead of using the default services.
> The manual commands will conflict with the automatic `sja1110-vlan.service`.
> Disable the services first (next step), otherwise the service and your manual
> configuration will fight each other.

### 5.1 Disable the automatic services

```bash
sudo systemctl disable --now sja1110-vlan gptp-bridge phc2sys-gptp
```

This stops the services immediately and prevents them from starting on the next
boot.

### 5.2 Create VLANs and assign ports manually

The example bash script below (must be executed as `root`) creates VLANs 10
and 20, assigning `trx1`, `trx2`, `trx3` to VLAN 10 and `trx4`, `trx5`, `trx6` to
VLAN 20:

```bash
#!/bin/bash

# 1. Create bridge with VLAN filtering
ip link add name br0 type bridge
ip link set br0 type bridge vlan_filtering 1
ip link set br0 up

# 2. Attach all ports to the bridge
for i in trx1 trx2 trx3 trx4 trx5 trx6; do
    ip link set $i master br0
    ip link set $i up
done

# 3. Remove default VLAN 1 from all ports and br0
bridge vlan del dev br0 vid 1 self

for i in trx1 trx2 trx3 trx4 trx5 trx6; do
    bridge vlan del dev $i vid 1
done

# 4. Assign trx1, trx2, trx3 to VLAN 10 (untagged access ports)
for i in trx1 trx2 trx3; do
    bridge vlan add dev $i vid 10 pvid untagged
done

# 5. Assign trx4, trx5, trx6 to VLAN 20 (untagged access ports)
for i in trx4 trx5 trx6; do
    bridge vlan add dev $i vid 20 pvid untagged
done

# 6. Add both VLANs to the bridge (CPU port)
bridge vlan add dev br0 vid 10 self
bridge vlan add dev br0 vid 20 self
```

Verify the result:

```
root@imx95-navq:/home/user# bridge vlan show
port              vlan-id
trx1              10 PVID Egress Untagged
trx2              10 PVID Egress Untagged
trx3              10 PVID Egress Untagged
trx4              20 PVID Egress Untagged
trx5              20 PVID Egress Untagged
trx6              20 PVID Egress Untagged
br0               10
                  20
```

### 5.3 Assign IP addresses and the M7 virtual interface

To perform basic traffic tests involving Linux, bridge interfaces for VLANs 10
and 20 must be created and IP addresses assigned. The script below must be
executed as `root`:

```bash
#!/bin/bash

# Step 1 - Create VLAN interfaces on the bridge
ip link add link br0 name br0.10 type vlan id 10
ip link add link br0 name br0.20 type vlan id 20
ip link set br0.10 up
ip link set br0.20 up

# Step 2 - Add IP addresses to interfaces
ip addr add 192.168.10.1/24 dev br0.10
ip addr add 192.168.20.1/24 dev br0.20

# Step 3 - Assign M7 virtual ethernet to a VLAN (20)
ip link set dev end1 vf 0 trust on
ip link set dev end1 vf 1 trust on
ip link set end1 vf 1 vlan 20
```

### 5.4 Basic connectivity test

To test basic connectivity/traffic, connect devices to ports assigned to VLAN 10
and VLAN 20, assign IP addresses and run a ping test.

Assuming the following connected devices:

- Device connected to `trx1` (VLAN 10) with IP address 192.168.10.100.
- Device connected to `trx6` (VLAN 20) with IP address 192.168.20.100.

From the Linux host, devices from both VLANs are accessible as long as the
corresponding `br0.X` interfaces are UP and the configured IP settings are
correct.

### 5.5 Safe teardown ordering

When tearing the configuration down manually, delete the VLAN upper interfaces
and unenslave the ports **before** deleting `br0` and stop anything holding a
socket on those interfaces (ptp4l / phc2sys) first. Deleting `br0` while a bound
socket or an upper still references it can hang with
`unregister_netdevice: waiting for br0 to become free`.

```bash
# 1. stop socket holders first
sudo systemctl stop phc2sys-gptp gptp-bridge

# 2. delete the VLAN uppers
sudo ip link del br0.10
sudo ip link del br0.20

# 3. unenslave ports
for p in trx1 trx2 trx3 trx4 trx5 trx6; do sudo ip link set "$p" nomaster; done

# 4. delete the bridge
sudo ip link del br0
```

## 6. Known issues and limitations

- Traffic from M7 (PX4) to A55 (Linux) is not currently possible; however, both
  the M7 and the A55 can communicate (ping) an external device connected over T1
  Ethernet.
- Low throughput when using a Windows PC connected to the MR-NavQ95 board.
  Disable the Energy Efficient Ethernet (EEE) feature for the NIC (Windows
  PowerShell command):

  ```
  Set-NetAdapterAdvancedProperty -Name "Ethernet" -DisplayName "Energy Efficient Ethernet" -DisplayValue "Off"
  ```

- The SJA1110 `end1` interface is impacted by the DSA (Distributed Switch
  Architecture) conduit and TCP checksum offload is not applied across the
  `end1 -> SJA switch -> trx*` forwarding path. As a result, frames leave with an
  unfinished checksum, arrive corrupted at the external device and
  eventually get dropped. The default `sja1110-vlan.service` already disables
  checksum offload on `end1`. If you configure the switch manually (Section 5),
  force software checksumming:

  ```
  sudo ethtool -K end1 tx off tso off gso off gro off
  ```

## References

- NXP SJA1110 automotive Ethernet switch - <https://www.nxp.com/products/SJA1110>

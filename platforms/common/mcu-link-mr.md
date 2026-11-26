# MCU-Link-MR Debug Probe

MCU-Link-MR is a low-cost debug probe for the NXP mobile robotics boards. It
was developed jointly by NXP and Hochschule Luzern and works with the
MCUXpresso tools and LinkServer. The probe firmware is updated with LinkServer.

Product page: [MCU-LINK-MR](https://www.nxp.com/MCU-LINK-MR)

## Connectors

| Connector | Type | Signals | Used on |
|---|---|---|---|
| Arm JTAG/SWD | 10-pin, 1.27 mm pitch | SWD, reset | Boards with a standard Arm debug header, for example MR-NavQ95 J7 |
| Pixhawk Debug Full | 10-pin JST-SH | SWD, UART console, nRST, SWO, GPIO | MR-VMU-Tropic J3, MR-MCXN-T1 DEBUG |
| Pixhawk Debug Mini | 6-pin JST-SH | SWD, UART console | MR-ESC-AM32 J13 (see the note below) |
| DCD-LZ Debug | 7-pin JST-GH | SWD, UART console, nRST | DCD-LZ compatible boards |
| Dronecode UART | 6-pin JST-GH | UART with RTS/CTS flow control | TELEM-style serial ports |
| Logic analyzer | 3-pin, 2.54 mm Pixhawk header | Logic analyzer input | Signal capture |

Version 0.5 of the probe adds level-shifted RTS/CTS flow control on the UART,
the 3-pin logic analyzer header, and a lower-cost 0402 component BOM.

> Note: The MR-ESC-AM32 uses pin 3 of its Debug Mini connector as a console
> output. Use the modified cable supplied with the ESC, which has pin 3 left
> unconnected on the debugger side. A standard cable can drive or load that
> signal.

## Using the probe

- MR-VMU-Tropic and MR-MCXN-T1: flash with LinkServer as described in the
  [MR-VMU-Tropic Quick Start](../mr-vmu-tropic/getting-started/mr-vmu-tropic-quick-start.md)
  and the [MR-MCXN-T1 Quick Start](../mr-mcxn-t1/getting-started/mr-mcxn-t1-quick-start.md).
- MR-ESC-AM32: flash with LinkServer or the LinkFlash GUI as described in the
  [MR-ESC-AM32 Quick Start](../mr-esc-am32-mcxa133/getting-started/mr-esc-am32-mcxa133-quick-start.md).
- MR-NavQ95: the Cortex-M7 is flashed with pyOCD through the Arm 10-pin
  connector. The probe must support a 1.8 V target reference. See the
  [MR-NavQ95 Quick Start](../mr-navq95/getting-started/mr-navq95-quick-start.md).

Install LinkServer from the
[LinkServer product page](https://www.nxp.com/design/design-center/software/development-software/mcuxpresso-software-and-tools-/linkserver-for-microcontrollers:LINKSERVER)
and check it with `LinkServer -v`.

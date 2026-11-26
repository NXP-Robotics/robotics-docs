# MR-ESC-AM32 Input Protocols and Telemetry

This application note describes the throttle input protocols and the telemetry
outputs of the AM32 firmware running on the MR-ESC-AM32. It explains how the
ESC detects the protocol, how DShot and bidirectional DShot frames are built,
how the ESC arms, and how telemetry is returned to the flight controller.

For the electrical interface (signal pad, TX pad, and debug connector), see the
[MR-ESC-AM32 Hardware Architecture and Reference Design](../hardware-overview/index.md).
For configuring the ESC, see the
[User Manual](../../user-manual/configuring-the-hardware.md).

## Protocol detection

The ESC has a single signal input (pad S). The MCU measures the leading and
trailing edges of the incoming signal and uses the measured timing to identify
the protocol:

| Protocol | Signal | Notes |
|---|---|---|
| RC-PWM (servo PWM) | Pulse width 1000 µs to 2000 µs, repeated at 50 Hz, 100 Hz, 200 Hz, or 400 Hz | Standard RC receiver or flight-controller output |
| DShot300 | Digital frame at 300 kbit/s | Packet based, with checksum |
| DShot600 | Digital frame at 600 kbit/s | Packet based, with checksum |
| Bidirectional DShot | DShot frame with inverted polarity, followed by a reply from the ESC | Returns eRPM telemetry on the same wire |

> Note: DShot150 and bidirectional DShot150 are not supported, because the
> AM32 firmware does not implement DShot150.

## DShot frame format

A DShot frame has 16 bits, sent most significant bit first:

| Bits | Field | Description |
|---|---|---|
| 1 to 11 | Value | 0 to 2047. Values 1 to 47 are commands; 48 to 2047 set the throttle |
| 12 | Telemetry request | Set to 1 to request a telemetry reply |
| 13 to 16 | Checksum | Computed over the first 12 bits |

The checksum is calculated over the 12-bit field made of the value and the
telemetry bit:

```c
packet   = (value << 1) | telemetry;
checksum = (packet ^ (packet >> 4) ^ (packet >> 8)) & 0x0F;
frame    = (packet << 4) | checksum;
```

For example, a throttle value of 1046 with the telemetry bit cleared gives the
12-bit field `100000101100`, the checksum `0110`, and the frame
`1000001011000110`.

Each bit is a fixed-length pulse whose high time encodes the bit value:

| Protocol | Bit rate | Bit time | High time for 1 (T1H) | High time for 0 (T0H) | Frame time (16 bits) |
|---|---|---|---|---|---|
| DShot300 | 300 kbit/s | 3.33 µs | 2.50 µs | 1.25 µs | 53.33 µs |
| DShot600 | 600 kbit/s | 1.67 µs | 1.25 µs | 0.625 µs | 26.67 µs |

The ESC accepts a frame only when the checksum is correct.

## Arming

The ESC accepts throttle commands only after it is armed:

- DShot: the ESC arms after it receives value 0 (the zero command). Any other
  value prevents arming. Value 0 is a command; zero throttle is value 48.
- RC-PWM: the ESC arms when it receives the minimum throttle pulse.

When the ESC arms, the motor beeps and the RGB LED turns solid green. If the
ESC fails to arm, the RGB LED blinks red. Flight controllers send the arming
sequence automatically.

## Bidirectional DShot telemetry

Bidirectional DShot lets the ESC return telemetry on the throttle signal wire,
so no extra wire is needed.

- The flight controller sends DShot frames with inverted polarity. The bit
  timing is the same as normal DShot.
- The checksum of a bidirectional frame is the bitwise inverse of the normal
  DShot checksum.
- After each frame, the flight controller switches its pin from output to
  input, and the ESC switches its pin from input to output to send the reply.
  The ESC replies after every frame, whatever the value of the telemetry bit.

### eRPM reply

The reply carries the electrical RPM as a period, in 16 bits:

| Bits | Field |
|---|---|
| 3 | Shift: number of bits to shift the period base left to get the period in microseconds |
| 9 | Period base |
| 4 | Checksum |

The reply is GCR encoded before transmission, so that the signal has frequent
edges and the receiver can recover the timing without a clock:

1. Each 4-bit nibble of the 16-bit value is mapped to a 5-bit code, giving
   20 bits.
2. The 20 bits are sent as a 21-bit sequence in which the line level toggles
   for each 1 and holds for each 0.

### Extended DShot telemetry (EDT)

When extended telemetry is enabled with a DShot command, the ESC periodically
replaces an eRPM reply with an EDT frame:

| EDT frame type | Content |
|---|---|
| `0x02` | Temperature, in °C |
| `0x04` | Voltage, 0.25 V per step |
| `0x06` | Current, in A |
| `0x08` | Debug value 1 |
| `0x0A` | Debug value 2 |
| `0x0C` | Debug value 3 |
| `0x0E` | State or event |

The electrical RPM reported by the ESC is converted to mechanical RPM by
dividing it by the number of motor pole pairs.

## KISS serial telemetry

KISS telemetry is a one-way serial stream on the TX pad of the signal group
(S, G, TX):

- MCU UART: LPUART1
- Format: 115200 baud, 8N1, 3.3 V logic
- Content: supply voltage, motor current, ESC temperature, RPM, and consumed
  charge (mAh)

A telemetry frame is sent:

- when the flight controller sets the telemetry bit in a DShot frame,
- every 30 ms when the AM32 "30 ms telemetry" option is enabled, or
- in RC-PWM mode, when the flight controller pulls the signal line low for
  about 30 µs.

AM32 can also send KISS telemetry on the signal wire in single-wire mode.

## Abbreviations

| Acronym | Description |
|---|---|
| BLDC | Brushless DC |
| DShot | Digital shot, a digital ESC throttle protocol |
| EDT | Extended DShot telemetry |
| eRPM | Electrical revolutions per minute |
| ESC | Electronic speed controller |
| GCR | Group coded recording |
| KISS | KISS ESC telemetry protocol |
| RC-PWM | Radio-control pulse-width modulation |

## References

- [AM32 project wiki](https://wiki.am32.ca/)
- [AM32 firmware source code](https://github.com/am32-firmware/AM32)
- [Betaflight DShot and bidirectional DShot documentation](https://betaflight.com/docs/wiki/guides/current/DSHOT-RPM-Filtering)

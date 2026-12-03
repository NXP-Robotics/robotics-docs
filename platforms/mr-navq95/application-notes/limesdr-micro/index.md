# LimeSDR-Micro SDR Application Note

## Introduction

This application note describes the **LimeSDR-Micro** software-defined radio
(SDR) module on the **MR-NavQ95** vehicle computer (based on the NXP
i.MX&nbsp;95 applications processor), and shows how to bring the radio up and use
it from the Cortex-A55 Linux side. It covers the SDR data path, how the module is
integrated into the MR-NavQ95 Linux image, bring-up and verification with the
LimeSuiteNG CLI tools (`limeConfig --initialize`, `frontendDelayTest`), and
examples for capturing and plotting raw IQ data with the bundled `iq_capture`
SoapySDR example.

It is intended for engineers integrating an SDR into a robotics application on
MR-NavQ95, whether the radio is used for spectrum capture, signal analysis, or as
an input to a SoapySDR / GNU Radio processing graph.

## SDR subsystem architecture

LimeSDR-Micro is a member of Lime Microsystems' LimeSDR family of low-cost,
open-source software-defined radios. Like its siblings it is built around the
Lime Microsystems **LMS7002M** field-programmable RF transceiver, which provides
a fully configurable RF front end plus data converters, so the same hardware can
be retuned in software across a wide frequency range for receive and transmit.

On MR-NavQ95 the LimeSDR-Micro subsystem connects to i.MX 95 host over PCIe through
the on-board LA9310. RF samples flow from the LMS7002M front end, across the PCIe
link via the `la9310-limesdr` driver, into the LimeSuiteNG library, and are then
exposed to applications either through the LimeSuiteNG API/CLI or through its
SoapySDR driver module (driver key `limesuiteng`). From SoapySDR the radio is usable
by any SoapySDR-based application (`SoapySDRUtil`, the `iq_capture` example,
custom C/C++/Python).

Key characteristics (see the vendor page at <https://limemicro.com/> and the
LimeSuiteNG project at <https://github.com/myriadrf/LimeSuiteNG> for
authoritative specs):

| Property | Value |
|---|---|
| Transceiver | Lime Microsystems LMS7002M RFIC (full-duplex TX/RX) |
| Tuning range | ~10&nbsp;MHz - 3.5&nbsp;GHz (LMS7002M nominal) |
| RX front-end ports | `LNAH` (high band), `LNAL` (low band) |
| Host interface | PCIe via on-board LA9310, `la9310-limesdr` driver |
| Software stack | LimeSuiteNG (library + CLI + SoapySDR module `limesuiteng`) |

*Note: Always confirm the exact tuning limits, connector pinout and RF
specifications for your specific LimeSDR-Micro revision against the vendor
documentation. The numbers above are indicative of the LMS7002M-based family.*

## Software integration on MR-NavQ95

The MR-NavQ95 Cortex-A Linux image ships everything needed to use the
LimeSDR-Micro out of the box:

- **`la9310-limesdr`** - the LA9310 host-side driver that binds the
  LimeSDR-Micro over PCIe.
- **LimeSuiteNG library + CLI tools** - `limeDevice`, `limeConfig`, `limeSPI`,
  `limeTRX`, plus the helper utilities `frontendDelayTest`, all on `PATH`.
  Device firmware and udev rules are installed too.
- **SoapySDR driver module** - the LimeSuiteNG SoapySDR support module (driver
  key `limesuiteng`) plus SoapySDR itself, so the radio is usable from any
  SoapySDR application (`SoapySDRUtil`, GNU Radio, the `iq_capture` example).
- **Development packages + examples** - headers, CMake and the `iq_capture` SDR
  example (prebuilt binary on `PATH`, with its sources under
  `/usr/share/sdr-examples/soapysdr-iq-capture/`) for building SDR apps natively
  on the target.

*Note: Only the LimeSuiteNG command-line tools and library are installed. The
LimeSuiteNG GUI is intentionally not built or shipped on this image, so the radio
is configured and used entirely from the command line and from SoapySDR
applications.*

## Setup

### Verify that LimeSDR-Micro is detected

After boot, check the PCIe device and that the `la9310-limesdr` module is loaded:

```sh
lspci | grep -i lime        # or the LA9310/Lime bridge entry
lsmod  | grep -i lime
dmesg  | grep -i -e lime -e la9310
```

### Enumerate with LimeSuiteNG

```sh
limeDevice            # list detected LimeSDR devices
```

### Verify the SoapySDR driver is visible

```sh
SoapySDRUtil --find
SoapySDRUtil --probe="driver=limesuiteng"
```

The `--probe` output lists the RX/TX channels, available antenna ports, gain
ranges and sample-rate limits for the connected radio - useful for picking the
correct `--antenna` value in the capture example below.

## Usage

### Initialize the radio (`limeConfig --initialize`)

`limeConfig` is the LimeSuiteNG CLI tool that applies a configuration to the
radio. The `--initialize` action brings the board to a known-good default state
(loads the default chip configuration / initializes the LMS7002M front end). Run
it once after boot (or whenever you want to reset the radio to defaults) before
streaming.

```sh
# Initialize the first detected LimeSDR to its default configuration
limeConfig --initialize
```

If more than one device is present, or you want to target a specific one, select
it with a device argument (use the handle reported by `limeDevice` /
`SoapySDRUtil --find`), for example:

```sh
limeConfig --device=<handle> --initialize
```

Expected result: the command returns success and `dmesg` shows the radio being
initialized. Run `limeConfig --help` on the target for the exact set of flags
supported by your installed LimeSuiteNG version, as option names can vary
slightly between releases.

*Note: The tool is `limeConfig` (LimeSuiteNG), not "lineConfig". If a command is
not found, confirm the `limesuiteng` package is installed (`which limeConfig`).*

#### Full RX/TX configuration example

`limeConfig --initialize` also accepts options to set up both the RX and TX
chains in one call. The following configures a 2.402&nbsp;GHz setup (RX and TX both
at 2.402&nbsp;GHz, 10&nbsp;Msps, 5&nbsp;MHz LPF):

```sh
limeConfig --initialize --rxen=1 --txen=1 \
    --rxlo=2.402e9 --txlo=2402e6 \
    --txpath=Band2 --rxpath=LNAH \
    --txlpf=5e6 --rxlpf=5e6 \
    --rxgain=40 --txgain=10 \
    --samplerate=10e6
```


What the options do:

- `--rxen=1 --txen=1` - enable both the receive and transmit chains.
- `--rxlo` / `--txlo` - RX / TX local-oscillator (center) frequency (both
  2.402&nbsp;GHz here; `2.402e9` and `2402e6` are the same value).
- `--rxpath=LNAL` / `--txpath=Band2` - select the RX LNA input and TX output
  band path.
- `--rxlpf=5e6 --txlpf=5e6` - RX / TX analog low-pass filter bandwidth.
- `--rxgain=40 --txgain=10` - RX / TX gain in dB.
- `--samplerate=10e6` - 10&nbsp;Msps (known-good rate; above the ~3.84&nbsp;Msps
  LA9310 floor; see Troubleshooting).


Below command is for putting RF into loopback mode, by poking few LMS7002M registers
(address,value pairs in hex, e.g. `010C88C5` = write `0x88C5` to register `0x010C`).
```sh
limeSPI write -c LMS7002M -s 010C88C5,010D0117,0113017D,01016001
```

*Note: Register values and path names are board/use-case specific. Use
`limeConfig --help` and `limeSPI --help` for the exact options of your installed
LimeSuiteNG version.*

### Front-end delay test (`frontendDelayTest`)

`frontendDelayTest` is one of the LimeSuiteNG CLI utility helpers. It exercises
the RF front end and measures/validates the front-end delay path - useful as a
quick hardware/datapath sanity check after `limeConfig --initialize`.


```sh
# Initialize first, then run the front-end delay test
limeConfig --initialize --rxen=1 --txen=1 \
    --rxlo=2.402e9 --txlo=2402e6 \
    --txpath=Band2 --rxpath=LNAH \
    --txlpf=5e6 --rxlpf=5e6 \
    --rxgain=40 --txgain=10 \
    --samplerate=10e6

# run test
frontendDelayTest

```

Check the available options for your build:

```sh
frontendDelayTest --help
```

A successful run reports the measured delay figures without errors. If it fails
immediately, re-run `limeConfig --initialize` and confirm the PCIe link and
firmware are up (see Setup).

```sh
TDD switch offsets on:0 off:0
Samples to skip: 0
burst start @ 80000
burst start @ 100493
burst start @ 120986
burst start @ 141479
Chirp expected @ 80000
Tx chirp sent @ 80000 length: 4109
Rx Ch0 chirp found @ 80018, samples diff:18, time diff: 0us , signal correlation: 445.01
```

A correct result will tell test chirp was found at a small time offset < 1uS.

### Raw IQ capture (`iq_capture`)

`iq_capture` is a minimal SoapySDR C++ application that captures raw IQ samples
from the LimeSDR into a file with the main RX parameters configurable on the
command line. It uses only the SoapySDR C++ API plus the installed `limesuiteng`
SoapySDR module - no GNU Radio dependency.

On the rootfs the prebuilt binary is on `PATH` as `iq_capture`, and the full
sources are under `/usr/share/sdr-examples/soapysdr-iq-capture/`.

#### Prerequisites (already on the image)

- `soapysdr` + `soapysdr-dev` (headers + `SoapySDRConfig.cmake`)
- `limesuiteng-soapy` (the `limesuiteng` SoapySDR factory module)
- native toolchain + `cmake`

Sanity-check the driver:

```sh
SoapySDRUtil --find
SoapySDRUtil --probe="driver=limesuiteng"
```

#### Build natively on the target

The prebuilt `iq_capture` is already installed, but to rebuild from the shipped
sources:

```sh
cd /usr/share/sdr-examples/soapysdr-iq-capture
cmake -S . -B build
cmake --build build
```

The resulting binary is `build/iq_capture`. (`find_package(SoapySDR)` uses the
CMake config package from `soapysdr-dev`; no pkg-config needed.)

#### Run

Bring the radio up first, then capture.

Default capture - 2,000,000 complex samples at 2.4&nbsp;GHz, 10&nbsp;Msps,
40&nbsp;MHz bandwidth, into `/tmp/iq.cf32`:

```sh
limeConfig --initialize --rxen=1 --txen=1 \
    --rxlo=2402e6 --txlo=2402e6 \
    --txpath=Band2 --rxpath=LNAH \
    --txlpf=5e6 --rxlpf=5e6 \
    --rxgain=40 --txgain=10 \
    --samplerate=10e6

iq_capture
```


FM broadcast band, 4&nbsp;Msps, 40&nbsp;dB gain, 10M samples:

```sh
iq_capture --freq 98e6 --rate 4e6 --gain 40 --nsamples 10000000 --out /tmp/fm.cf32
```

2400&nbsp;MHz ISM example on the high-band LNA:

```sh
iq_capture --freq 2400e6 --rate 10e6 --bw 40e6 --gain 40 --antenna LNAH --channel 0

```

Options:

| Option        | Meaning                                         | Default              |
|---------------|-------------------------------------------------|----------------------|
| `--args`      | SoapySDR device args                            | `driver=limesuiteng` |
| `--freq`      | RX center frequency (Hz)                        | `2.4e9`              |
| `--rate`      | Sample rate (Hz)                                | `10e6`               |
| `--bw`        | Analog LPF bandwidth (Hz)                       | `40e6`               |
| `--gain`      | Overall RX gain (dB)                            | `30`                 |
| `--antenna`   | Antenna port name                               | device default       |
| `--channel`   | RX channel index                                | `0`                  |
| `--ppm`       | Frequency correction (ppm)                      | unset                |
| `--format`    | Sample/file format: `cf32` or `cs16`            | `cf32`               |
| `--nsamples`  | Complex samples to capture (`0` = until Ctrl-C) | `2000000`            |
| `--out`       | Output file path                                | `/tmp/iq.<format>`   |


#### Antenna / channel selection

The LimeSDR-Micro has a single RX channel, so use `--channel 0` (the default).
RX antenna port names come from the driver - list them with
`SoapySDRUtil --probe="driver=limesuiteng"` (look at the `Rx` section's
`Antennas:` list). Typical ports:

| Port   | Band                              | Typical use                  |
|--------|-----------------------------------|------------------------------|
| `LNAH` | high band (best above ~1.5-2 GHz) | 2.4 GHz ISM, GNSS L1, etc.   |
| `LNAL` | low band (up to a few hundred MHz)| FM ~100 MHz, VHF             |

#### Output format

The file holds raw interleaved IQ with no header:

- `cf32`: interleaved `complex<float>` - 8 bytes per complex sample.
- `cs16`: interleaved `int16` I,Q - 4 bytes per complex sample.

File size is therefore `nsamples * bytes_per_sample`.

Loading in NumPy:

```python
import numpy as np

# cf32
x = np.fromfile("iq.cf32", dtype=np.complex64)

# cs16
raw = np.fromfile("iq.cs16", dtype=np.int16)
x = (raw[0::2] + 1j * raw[1::2]).astype(np.complex64) / 32768.0
```

#### Plot the capture

A helper `plot_iq.py` (installed alongside the sources) plots the time-domain
I/Q and an averaged spectrum. It handles both `cf32` and `cs16` and takes the
sample rate used at capture. Requires `python3-numpy` and `matplotlib`.

```sh
cd /usr/share/sdr-examples/soapysdr-iq-capture

# cf32 capture, baseband spectrum
python3 plot_iq.py /tmp/iq.cf32 --rate 10e6

# cs16 capture
python3 plot_iq.py /tmp/iq.cs16 --rate 10e6 --format cs16

# label the spectrum with absolute RF (center freq used at capture)
python3 plot_iq.py /tmp/iq.cf32 --rate 10e6 --freq 2400e6

```

Plots are executed on host PC due to missing dependencies on NavQ95 (e.g. Xserver)

<p align="left">
  <img src="resources/limesdrmicro_spectrum_dump.png" alt="Spectrum dump with LimeSDRMicro" width="820">
</p>



The format is inferred from the file extension (`.cs16` -> cs16, otherwise
cf32); override with `--format`. The plotter's format must match how the file
was captured - reading a `cf32` file as int16 (or vice versa) produces garbage.



## Integration with the robotics stack

Because the radio is exposed through SoapySDR (driver key `limesuiteng`), it is
usable by any SoapySDR-based software:

- **GNU Radio** - build flowgraphs with the Soapy source/sink blocks.
- **Custom SoapySDR apps** - the `iq_capture` example is the minimal template
  for capture; link against `soapysdr-dev` and build natively on the target.

## Troubleshooting

| Symptom | Likely cause | Action |
|---|---|---|
| `limeDevice` / `SoapySDRUtil --find` lists nothing | PCIe link or driver not up | Check `lspci`, `lsmod \| grep lime`, `dmesg \| grep -i -e lime -e la9310` |
| `setSampleRate ... Failed` at low rates | LA9310 system-clock floor (~30&nbsp;MHz, derived from the sample rate at ~8x) refuses rates below ~**3.84&nbsp;Msps** | Use a higher rate (the 10&nbsp;Msps default is fine); avoid e.g. `--rate 2e6` on this radio |
| Aliased / out-of-band energy in the capture | Analog LPF (`--bw`) wider than the digitized Nyquist span (+/- rate/2) | Set `--bw` close to `--rate` for an alias-free baseband |
| Many `O` / `SOAPY_SDR_OVERFLOW` overruns | Host cannot keep up; samples dropped | Lower `--rate` or write to faster storage; the overflow count is reported at exit |
| `limeConfig: command not found` | `limesuiteng` package / `PATH` issue | `which limeConfig`; confirm the package is installed |
| `frontendDelayTest` fails immediately | Radio not initialized / link down | Re-run `limeConfig --initialize`, confirm PCIe link and firmware (see Setup) |
| Garbage when plotting | Plotter format does not match capture format | Pass the matching `--format` (`cf32` vs `cs16`) to `plot_iq.py` |

*Note: The LimeSuiteNG CLI tools are `limeDevice`, `limeConfig`, `limeSPI`,
`limeTRX`, etc.; the utility helper is `frontendDelayTest`.
Use `<tool> --help` on the target for the exact options of your installed
version.*

## References

- Lime Microsystems: <https://limemicro.com/>
- LimeSuiteNG (driver/library/CLI + SoapySDR + GNU Radio support):
  <https://github.com/myriadrf/LimeSuiteNG>
- SoapySDR: <https://github.com/pothosware/SoapySDR>
- On-target example sources: `/usr/share/sdr-examples/soapysdr-iq-capture/`

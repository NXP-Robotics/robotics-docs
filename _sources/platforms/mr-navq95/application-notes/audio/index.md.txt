# Audio Application Note

## MR-NAVQ95 Linux BSP audio support

The **MR-NAVQ95-KIT** product includes a WM8962 codec, which is found on
the **X-NAVQ95-IO** expansion board.

The information below is based on the WM8962 codec's hardware integration and
its software configuration included in the current release of the Robotics SDK.

For more information regarding the codec's capabilities, refer to the WM8962
datasheet.

### Clock configuration

> Note: NXP no longer uses the term "master". It appears in this document
> only as the expansion of MCLK, the signal name used by the I2S interface
> and the WM8962B codec data sheet.

The WM8962 codec is configured as the **BCLK** and **LRCLK** provider.

The WM8962 codec generates all of its clocks internally, using a crystal
oscillator (XTAL) tied to the XTI/XTO pins of the codec. The XTAL is then
used internally by the codec's Frequency Locked Loop (FLL) circuit to generate
its MCLK.

The WM8962 codec's **MCLK / fs** ratio is determined by the requested sample format.
For the **S24_LE** format, MCLK is configured to **384 × fs**. Otherwise, the ratio is
set to **256**.

### Supported sample rates and formats

Based on the interface being used (analogue or digital), the WM8962 codec
supports different sample rate and format combinations.

#### Digital interface

This interface refers to the digital microphone. The set of supported sample
rates and formats is influenced by the state of the **ADC_HP** bit (default is '1').

> If **ADC_HP = 1**:

| Sample rate (kHz) / Sample format | S16_LE | S24_LE | S32_LE |
|-----------------------------------|--------|--------|--------|
|                 8                 |   Y    |    N   |   Y    |
|               11.025              |   Y    |    N   |   Y    |
|                 12                |   N    |    N   |   N    |
|                 16                |   Y    |    N   |   Y    |
|               22.05               |   Y    |    N   |   Y    |
|                 24                |   N    |    N   |   N    |
|                 32                |   Y    |    N   |   Y    |
|                44.1               |   Y    |    N   |   Y    |
|                 48                |   Y    |    N   |   Y    |
|                88.2               |   Y    |    N   |   Y    |
|                 96                |   Y    |    N   |   Y    |

> **Y** means the combination is supported. **N** means the combination
is **not** supported.

#### Analogue interface

This interface refers to the headphones and speakers. The set of supported
sample rates and formats is summarized in the table below:

| Sample rate (kHz) / Sample format | S16_LE | S24_LE | S32_LE |
|-----------------------------------|--------|--------|--------|
|                 8                 |   Y    |    Y   |   Y    |
|               11.025              |   Y    |    Y   |   Y    |
|                 12                |   N    |    N   |   N    |
|                 16                |   Y    |    Y   |   Y    |
|               22.05               |   Y    |    Y   |   Y    |
|                 24                |   N    |    N   |   N    |
|                 32                |   Y    |    Y   |   Y    |
|                44.1               |   Y    |    Y   |   Y    |
|                 48                |   Y    |    Y   |   Y    |
|                88.2               |   Y    |    N   |   Y    |
|                 96                |   Y    |    N   |   Y    |

> **Y** means the combination is supported. **N** means the combination
is **not** supported.

# MR-NavQ95 — Deploy and Run Quick Start

The MR-NavQ95 is the i.MX 95 vehicle computer of the NXP Mobile Robotics family. It is
built on the NXP i.MX 95 applications processor, a heterogeneous multicore SoC that
combines six Arm Cortex-A55 application cores, a Cortex-M7 real-time core, and a
Cortex-M33 System Manager, together with the on-chip NXP Neutron neural processing unit
(NPU) for machine-learning inference. On the board this maps to two cooperating domains:
a Cortex-A55 compute domain running Linux (Ubuntu) and a Cortex-M7 real-time domain
running the RTOS/PX4 firmware. For a full board description and functional block diagram,
see the [MR-NavQ95 overview](../overview.md).

Unlike the single-MCU platforms, the MR-NavQ95 requires flashing two images with two
different tools: the Cortex-A Linux `.wic` image with UUU, and the Cortex-M RTOS firmware
with a MCUmgr client. The Cortex-A image is flashed first.

## Get the artifacts first

Every platform assumes the images are already available — either downloaded or built with the SDK:

```sh
# prebuilt (fastest)
west sdk download --platform mr-navq95      # lands in <west topdir>/bin/mr-navq95/

# or build from source
west sdk build    --platform mr-navq95  # lands in <west topdir>/{build,bin}/...
```

- Docker required. Downloading and building are done inside a Docker container built from the SDK's `Dockerfile` — see the [NXP Robotics SDK README](https://github.com/NXP-Robotics/robotics-sdk/blob/robotics-0.8.0/README.md) for how to set it up. All `west` commands are assumed to run inside that container.
- The SDK builds/downloads images but does not flash them — deployment is done with each platform's native tool.
- Where do the artifacts land? `<west topdir>` is the west workspace root — the directory containing `.west/`, created by `west init`. The `bin/` directory is created next to the `robotics-sdk/` clone, not inside it:

```
<west topdir>/
├── .west/
├── robotics-sdk/         <- the SDK clone (west init -l)
├── build/                <- west sdk build intermediates
└── bin/mr-navq95/       <- final artifacts land here
```

For MR-NavQ95 the platform is `mr-navq95`. Run `west sdk list` for the authoritative list.

```sh
west sdk download --platform mr-navq95                 # firmware (raw + signed) + linux .wic
# or build from source:
west sdk build    --platform mr-navq95                 # PX4 (default)
west sdk build    --platform mr-navq95 --stack zephyr  # plain Zephyr
```

## What to flash

MR-NavQ95 has two images that are flashed separately, in this order:

| Domain | Image | Artifact (in `bin/mr-navq95/`) | Tool | Target |
|--------|-------|--------------------------------|------|--------|
| 1. Cortex-A (Linux) | Ubuntu root filesystem | `linux/imx-image-robotics-imx95-navq.rootfs.wic.zst` | UUU | eMMC or SD card |
| 2. Cortex-M (RTOS) | Signed M7 firmware | `realtime/nxp_imx95_default.mcuboot.bin` | mcumgr-client | NOR flash |

> ℹ️ Use the signed `nxp_imx95_default.mcuboot.bin` image for the default TCM-based deployment. MCUboot verifies this image during startup. The SDK image carries an MCUboot hash but no signature; to sign it with a private key for a product, see <a href="../../../sdk/index.html#mcuboot-image-signing">MCUboot image signing</a>. The `nxp_imx95_ddr.bin` variant is an alternative M7 firmware configuration that runs primarily from external DDR memory instead of TCM and is not packaged as an MCUboot-signed image.
>
> ⚠️ The Cortex-A Linux image must be flashed first; flash the Cortex-M firmware only after the board reaches the Linux login prompt.

## Connect

- USB Type-C from USB1 (J13) — the Serial Download port used by UUU (Cortex-A flashing).
- USB Type-C from DEBUG USB (J10) — exposes two serial consoles (Cortex-A and Cortex-M), 115200 baud, 8N1.
- Serial connection to UART7 port - used by the MCUmgr client to connect to MCUboot and load the M7 firmware 
- JTAG probe ([NXP MCU-Link](https://github.com/NXP-Robotics/robotics-docs/blob/robotics-0.8.0/platforms/common/mcu-link-mr.md) or J-Link) on the JTAG connector (J7) — used by pyOCD for Cortex-M flashing.
- 9–52 V DC power supply on the power input connector J9.

Set boot switch SW2 before powering the board (and before attaching any ARA M.2 module, which physically covers SW2). See [MR-NavQ95 Board Overview](../user-manual/hardware.md) for the full `SW2[1:4]` map and connector locations.

## Flash the Cortex-A Linux image (UUU)

1. Download UUU (`uuu` / `uuu.exe`) from the [mfgtools releases](https://github.com/nxp-imx/mfgtools/releases) and place it next to the `.wic` image.
2. Set `SW2[1:4]` = `1001` (Serial Downloader), connect USB1 (J13) + DEBUG USB (J10), apply power, and verify detection:

   ```sh
   ./uuu -lsusb        # expect an NXP i.MX95 device
   ```

3. Flash to eMMC (or SD):

   ```sh
   ./uuu -b emmc_all imx-image-robotics-imx95-navq.rootfs.wic.zst
   # OR
   ./uuu -b sd_all   imx-image-robotics-imx95-navq.rootfs.wic.zst
   ```

   UUU prints `Done` / `Success 1` on completion.

4. Set the boot switches to the flashed media (eMMC = `SW2[1:4]` `0101`, SD = `1101`), power-cycle, and watch both DEBUG-USB consoles at 115200 8N1. Default Linux login: user / user.

See [Flashing the Cortex-A Linux Image](../user-manual/configuring-the-hardware.md#flashing-the-cortex-a-linux-image) for full details.

## Cortex-M firmware update from host PC

After the very first image upload and boot (using uuu), there are 2 ways to update the M7 application image in flash memory: 
* On the J6 serial port, using an open-source client for [MCUmgr](https://docs.zephyrproject.org/latest/services/device_mgmt/mcumgr.html) (**recommended**)
* On the J7 Debug port using MCU Link debugger

### Flash the Cortex-M RTOS firmware using an MCUmgr client

This method assumes the "System Monitor" binary (for the M33 core) and the MCUboot binary (for the M7 core) have already been loaded in eMMC or SD card (as part of the initial boot image, loaded using uuu).
In this setup the M7 starts executing MCUboot immediately upon power-on or reset. MCUboot is configured to enter serial recovery mode (DFU) over the serial port: it waits up to 5 seconds 
(compile-time option:BOOT_SERIAL_WAIT_FOR_DFU_TIMEOUT) for a client connection before booting the existing flash image (if that exists). The output on the serial console should look like this:
<p align="left">
  <img src="../../common/resources/mcuboot_dfu_console.png" alt="MCUboot DFU console" width="600">
</p>

During this interval the user can connect from the host PC using one of the clients available in the open-source community.
Current deployment has been tested with [mcumgr-client](https://github.com/vouch-opensource/mcumgr-client) and [smpmgr](https://pypi.org/project/smpmgr/).

**Flashing with mcumgr-client**

1. Download and install the mcumgr-client executable on your Linux host using [these instructions](https://github.com/vouch-opensource/mcumgr-client#download)
2. Run the client from the command line:

	```sh
	sudo <your-path-to>/mcumgr-client -d <your-serial-port> -b 921600 upload --slot 0 /<your-path-to-M7-image>/nxp_imx95_default.mcuboot.bin
	```

3. Wait for approximately 90 seconds for the upload to complete
4. Reboot. Now the M7 RTOS shell is reachable from the board's Linux console on `/dev/ttynsh`:

   ```sh
   picocom /dev/ttynsh
   ```
**Flashing with smpmgr**

1. Install the smpmgr client using pip:
	
	```sh
	pip install smpmgr
    ```
2. Run the client from the command line:

	```sh
	smpmgr --port <your-serial-port> --baudrate 921600 image upload /<your-path-to-M7-image>/nxp_imx95_default.mcuboot.bin
   
   ℹ️ \<your-serial-port\> would be COM\<n\> on Windows, or /dev/ttyUSB\<n\> on Linux. On Linux you might need to run the command with sudo -E env PATH="$PATH" 
	```

3. Wait for approximately 100 seconds for the upload to complete
4. Reboot. Now the M7 RTOS shell is reachable from the board's Linux console on `/dev/ttynsh`:

> ℹ️ NOTE: Regardless of the used client, it is not necessary to erase the flash prior to uploading the image. The erasing is done automatically as part of the upload procedure, it is not supported as a stand-alone command from the client.

### Flash the Cortex-M RTOS firmware using pyOCD and JTAG probe

1. Clone the NXP-Robotics pyOCD fork (the i.MX95 target is not in mainline pyOCD):

   ```sh
   git clone https://github.com/NXP-Robotics/pyOCD -b pr-imx95 && cd pyOCD
   ```

2. To install pyOCD:

   ```sh
   # Option 1: install using python virtual environments. If you choose
   # this option, please make sure you always activate the virtual environment
   # before trying to use pyOCD!
   python3 -m venv .venv
   source ./.venv/bin/activate
   python3 -m pip install .

   # Option 2: install using pipx
   sudo apt-get install -y pipx
   # you may need to open a new terminal session for this to take effect!
   pipx ensurepath
   pipx install .
   ```

3. Keep the boot switches on the media you flashed, connect the JTAG probe (J7) + DEBUG USB (J10), apply power, and **wait for the Linux login prompt**.

4. Flash the signed M7 image to NOR:

   ```sh
   pyocd flash -t mimx95_cm7_mx25um --base-address 0x28020000 \
       nxp_imx95_default.mcuboot.bin -f 10m
   ```

   > NOR writes are not fully stable in the current release — retry until pyOCD reports 0 pages programmed (confirms flash matches the binary). The clock can be dropped to `4m` after repeated failures.

5. Reboot; the M7 RTOS shell is reachable from Linux on `/dev/ttynsh`:

   ```sh
   picocom /dev/ttynsh
   ```

See [Flashing the Cortex-M RTOS Firmware](../user-manual/configuring-the-hardware.md#flashing-the-cortex-m-rtos-firmware) for full details, including the CM33-AP fallback.

## Cortex-M serial recovery

This procedure can only be used in case of a failed boot of the Coretx-M7 core caused by flash image corruption. 

> ℹ️ NOTE: It cannot be used for M7 firmware update when there is another valid image available in flash memory, because the MCUboot DFU timer expires before the A55 Linux console becomes available.

If there is no valid image available in flash memory the MCUboot will enter serial recovery mode, print a notification on the M7 serial console and wait for a client to supply a valid image:
<p align="left">
  <img src="../../common/resources/mcuboot_serial_recovery_console.png" alt="MCUboot DFU console" width="600">
</p>

The new image can be supplied in two ways: 
1. **from the host PC** using the same procedure described in section [Flash the Cortex-M RTOS firmware using an MCUmgr client](#flash-the-cortex-m-rtos-firmware-using-an-mcumgr-client)
2. **from a backup location in the Cortex-A55 Linux file system**, using the [prebuilt mcumgr-client executable for ARM](https://github.com/vouch-opensource/mcumgr-client/releases/download/v0.1.0/mcumgr-client-linux-aarch64.zip), connected on a physical loopback serial connection from the USB2 port (J12) routed through a USB-to-serial adapter, to the M7 UART7 port.

In the second case the mcumgr-client and M7 image can be downloaded to your PC and then loaded to the MR-Navq95 A55-Linux file system through a regular ethernet connection with scp.
This also requires configuring a compatible IP for your MR-Navq95 ethernet connection to your PC 

   ```sh
   user@imx95-navq:~$ sudo ifconfig br0.20 up <your-board-IP> netmask 255.255.255.0          #in this particular case we are using br0.20 interface routed through the trx6 physical port
   user@imx95-navq:~$ scp <your-userid>@<IP-of-your-connected-PC>/<path-on-your-PC>/mcumgr-client .
   user@imx95-navq:~$ scp <your-userid>@<IP-of-your-connected-PC>/<path-on-your-PC>/nxp_imx95_default.mcuboot.bin .
   user@imx95-navq:~$ chmod u+x mcumgr-client 
   user@imx95-navq:~$ ./mcumgr-client -d /dev/ttyUSB0 -b 921600 -t 120 upload --slot 0 nxp_imx95_default.mcuboot.bin
   ```
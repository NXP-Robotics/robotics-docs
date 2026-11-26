# Installing and configuring software tools


This section describes how to obtain or build the two images the MR-NavQ95 runs — the Cortex-A Linux image and the Cortex-M RTOS firmware — and how to manage the device-tree overlays applied at boot.

## Getting the Cortex-A Linux image

> Host PC: An Ubuntu PC is assumed for all steps on this page.

There are two ways to obtain the Linux image for the MR-NavQ95:

### Option 1: Download the Pre-built Image

Follow the [NXP Robotics SDK README](https://github.com/nxp-robotics/robotics-sdk/blob/robotics-0.8.0/README.md) to set up the SDK and download the images. The Cortex-A Linux image will be located at:

```
<west_topdir>/bin/mr-navq95/linux/imx-image-robotics-imx95-navq.rootfs.wic.zst
```

### Option 2: Build from Source (Yocto)

Build the image from source using the Yocto build system. See [Building the Yocto Image for MR-NavQ95](installing-software-tools.md#building-the-cortex-a-linux-image-from-source) for the full build instructions.

The output image will be located in:

```
<yocto_dir>/build/tmp/deploy/images/imx95-navq/imx-image-robotics-imx95-navq.rootfs.wic.zst
```

---

> Note: The `.wic` image bundles the M7 Cortex-M firmware alongside the Linux root filesystem. By default, the M7 core runs MCUboot loaded directly from the core's TCM. To replace the M7 firmware with a custom RTOS image, see [Flashing the Cortex-M RTOS Firmware](configuring-the-hardware.md#flashing-the-cortex-m-rtos-firmware).

Once the image is available, proceed to [Flashing the Cortex-A Linux Image](configuring-the-hardware.md#flashing-the-cortex-a-linux-image) to flash it to the board.

## Building the Cortex-A Linux image from source

This section describes the steps to build the Yocto image for the MR-NavQ95 platform from source.

### Prerequisites

Before starting, ensure the host machine meets the following requirements:

- OS: Ubuntu 22.04 or later (recommended)
- Disk space: At least 300 GB of free space for a full Yocto build
- RAM: 16 GB minimum recommended

#### 1. Install Required Host Packages

Install the required host packages:

```sh
sudo apt-get install build-essential chrpath cpio debianutils diffstat file gawk \
  gcc git iputils-ping libacl1 libcrypt-dev locales python3 python3-git python3-jinja2 \
  python3-pexpect python3-pip python3-subunit socat texinfo unzip wget xz-utils zstd efitools
```

#### 2. Install the Repo Tool

Install the `repo` tool if not already present:

1. Create a `bin` folder in the home directory and download `repo`:

    ```sh
    mkdir ~/bin
    curl https://storage.googleapis.com/git-repo-downloads/repo > ~/bin/repo
    chmod a+x ~/bin/repo
    ```

2. Add `~/bin` to the `PATH` by appending the following line to `~/.bashrc`:

    ```sh
    export PATH=~/bin:$PATH
    ```

### Steps

#### 1. Set Up the Yocto Project

Create a working directory, initialize the manifest repository, and sync all required layers:

```sh
mkdir imx-yocto-bsp
cd imx-yocto-bsp
repo init -u https://github.com/nxp-robotics/robotics-linux-manifest.git -b robotics-0.8.0 -m imx-6.18.37-2.1.0_wrynose.xml
repo sync
```

#### 2. Build the Image

Source the release setup script to configure the build environment, then kick off the BitBake build:

```sh
DISTRO=imx-desktop-xwayland MACHINE=imx95-navqdesktop source imx-setup-release.sh -b build
bitbake imx-image-robotics
```

> Note: The build may take a significant amount of time depending on the host machine's resources. The output image will be located in `build/tmp/deploy/images/imx95-navq/`.

#### What the meta-nxp-robotics layer adds

The `robotics-linux-manifest` pins every Yocto layer used for the image: the
Yocto Project release, the NXP i.MX Linux BSP layers (`meta-imx`,
`meta-freescale` and related layers), companion layers such as `meta-zephyr`,
`meta-arm`, `meta-qt6`, and `meta-clang`, and `meta-nxp-robotics`, the
MR-NavQ95 BSP layer. `repo sync` places the layers under `sources/`, and
`imx-setup-release.sh` adds them to `build/conf/bblayers.conf`.

`meta-nxp-robotics` provides:

- Machine `imx95-navqdesktop`: the MR-NavQ95 board configuration, device-tree
  overlays (SJA1110 switch, cameras, DSI displays), U-Boot, LPDDR5 timings,
  the System Manager configuration, MCUboot for the Cortex-M7, and the
  open-source Mesa GPU stack.
- Distro `imx-desktop-xwayland`: a systemd-based distribution whose toolchain
  and libraries match the Ubuntu 24.04 ABI, so that Ubuntu packages can be
  installed with `apt` during the build.
- Image `imx-image-robotics`: an Ubuntu 24.04 root file system with the
  Yocto-built kernel, firmware, and BSP, the AI/ML stack (TensorFlow Lite with
  the Neutron delegate, ONNX Runtime, PyTorch, NNStreamer, ARA240 runtime),
  and the robotics components (MAVLink router, MAVSDK, Remote ID, ROS 2 setup
  scripts, RPMsg services, libcamera). The default login is `user` / `user`.

Once the build completes, proceed to [Flashing the Cortex-A Linux Image](configuring-the-hardware.md#flashing-the-cortex-a-linux-image) to write the image to the board.

## Getting the Cortex-M RTOS firmware

There are two ways to obtain the M7 RTOS firmware for the MR-NavQ95:

### Option 1: Download the Pre-built Image

Follow the [NXP Robotics SDK README](https://github.com/nxp-robotics/robotics-sdk/blob/robotics-0.8.0/README.md) to set up the SDK and download the images. The Cortex-M firmware will be located at:

```
<west_topdir>/bin/mr-navq95/realtime/
├── nxp_imx95_default.mcuboot.bin   # TCM image, signed (use this for default deployment)
└── nxp_imx95_ddr.bin               # DDR image, unsigned
```

> Use the signed `nxp_imx95_default.mcuboot.bin` for the default/TCM image — MCUboot verifies it on boot. The DDR image is intentionally unsigned. The SDK image carries an MCUboot hash but no signature; to sign it with a private key for a product, see <a href="../../../sdk/index.html#mcuboot-image-signing">MCUboot image signing</a>.

### Option 2: Build from Source

Use the NXP Robotics SDK to build the RTOS firmware from source:

```sh
west sdk build --platform mr-navq95 --stack px4
```

The output firmware is located in the `build/` directory and is also copied to `bin/mr-navq95/realtime/`. To sign the build output with a private key, see <a href="../../../sdk/index.html#mcuboot-image-signing">MCUboot image signing</a>.

To build PX4 directly from the PX4 source tree instead, use the PX4 make targets:

| Target | Image | Boot |
|---|---|---|
| `make nxp_imx95_default` | Runs from TCM, executed in place from the octal NOR flash | Started by MCUboot from slot 0; the image must be wrapped in an MCUboot header and trailer |
| `make nxp_imx95_ddr` | Runs from DDR | Loaded by Linux; no MCUboot header |

Run `make nxp_imx95_default boardconfig` to change board options. The SDK
build wraps the default image for MCUboot automatically. For a manual PX4
build, wrap the image with the `imgtool.py` script shipped in the PX4 tree,
using the same parameters as the SDK:

```sh
python3 scripts/imgtool.py sign --version 1.0.0 --header-size 0x800 \
    --slot-size 0x700000 --pad-header \
    build/nxp_imx95_default/nxp_imx95_default.bin nxp_imx95_default.mcuboot.bin
```

This adds the MCUboot header and an SHA-256 hash, but no signature, because
no `--key` is passed. See <a href="../../../sdk/index.html#mcuboot-image-signing">MCUboot image signing</a>
for signing with a private key.

---

Once the firmware is available, proceed to [Flashing the Cortex-M RTOS Firmware](configuring-the-hardware.md#flashing-the-cortex-m-rtos-firmware) to flash it to the board.

## Device-tree overlays in U-Boot

The MR-NavQ95 board uses a single base device tree blob (`imx95-navq.dtb`)
combined with per-connector `.dtbo` overlay files that are applied at boot time by U-Boot.
This design allows cameras, displays, or Ethernet adapters to be swapped on the board's B2B connectors
without rebuilding the kernel.

---

### Overview

At boot, U-Boot:

1. Loads the base DTB from the boot medium into memory at `fdt_addr_r`.
2. Resizes the in-memory DTB to leave room for overlay data.
3. Iterates over the whitespace-separated list of `.dtbo` filenames in the
   `robotics_overlays` environment variable.
4. For each filename, loads the `.dtbo` file into `ov_addr_r` and calls `fdt apply`
   to merge the overlay into the in-memory DTB.
5. Boots the kernel with the fully patched device tree.

---

### Environment Variables

The relevant variables are defined in `board/nxp/imx95_navq/imx95_navq.env`.

#### Overlay selection variable

| Variable             | Default value                                                                                   | Description                                                                 |
|-----------------------|--------------------------------------------------------------------------------------------------|------------------------------------------------------------------------------|
| `robotics_overlays`  | `imx95-navq-csi-imx219.dtbo imx95-navq-dsicsi-imx219.dtbo imx95-navq-sja1110a.dtbo`              | Whitespace-separated list of `.dtbo` filenames (from the boot partition root) to apply on top of the base DTB before booting Linux |

To skip all overlays, set `robotics_overlays` to an empty string. To change the set of
overlays, list only the `.dtbo` files that should be applied.

#### Helper commands

| Command           | What it does                                                     |
|-------------------|--------------------------------------------------------------------|
| `apply_one`       | Loads `${ovfile}` using `${get_cmd}`, then calls `fdt apply`     |
| `apply_overlays`  | Sets the FDT address, resizes the blob, then runs `apply_one` for each filename in `${robotics_overlays}` |
| `boot_os`         | Runs `apply_overlays`, then boots the kernel with `booti`        |

---

### How `apply_overlays` Works

```
apply_overlays=
    fdt addr ${fdt_addr_r};
    fdt resize 0x20000;
    echo Applying DT overlays: ${robotics_overlays};
    for ovfile in ${robotics_overlays}; do run apply_one; done;
```

For each overlay filename, `apply_one` does:

```
apply_one=
    echo overlay: ${ovfile};
    if ${get_cmd} ${ov_addr_r} ${ovfile}; then
        if fdt apply ${ov_addr_r}; then true;
        else echo WARN: failed to apply ${ovfile}; fi;
    else echo WARN: ${ovfile} not found on boot partition; fi;
```

- `${get_cmd}` is set by the active boot path (`mmcboot` sets it to
  `fatload mmc ${mmcdev}:${mmcpart}`, while `netboot` sets it to `dhcp` or `tftp`).
  This ensures overlay loading works for both MMC and network boot.
- `fdt apply` merges the overlay blob at `ov_addr_r` into the base DTB already
  set active via `fdt addr`. Phandle fixups are performed automatically by U-Boot's
  `fdt_overlay_apply_verbose()` (see `boot/fdt_support.c`).

#### Overlay application sequence

```
mmcboot
  |-- fatload mmc  ->  loadaddr  (kernel Image)
  |-- fatload mmc  ->  fdt_addr_r  (imx95-navq.dtb)
  `-- boot_os
        |-- apply_overlays
        |     |-- fdt addr ${fdt_addr_r}
        |     |-- fdt resize 0x20000
        |     `-- for ovfile in ${robotics_overlays}: apply_one
        |           |-- fatload mmc -> ov_addr_r  (.dtbo)
        |           `-- fdt apply ${ov_addr_r}
        `-- booti ${loadaddr} - ${fdt_addr_r}
```

---

### Selecting a Different Set of Modules

From the U-Boot prompt, check the current overlay list:

```
=> printenv robotics_overlays
robotics_overlays=imx95-navq-csi-imx219.dtbo imx95-navq-dsicsi-imx219.dtbo imx95-navq-sja1110a.dtbo
```

To permanently switch, for example, to an imx477 camera on the DSI/CSI connector while
keeping the other overlays:

```
=> setenv robotics_overlays "imx95-navq-csi-imx219.dtbo imx95-navq-dsicsi-imx477.dtbo imx95-navq-sja1110a.dtbo"
=> saveenv
=> reset
```

To disable all overlays (e.g. no camera, display, or Ethernet modules attached):

```
=> setenv robotics_overlays ""
=> saveenv
=> reset
```

The environment can be changed from the U-Boot console on either SD or eMMC, without
rebuilding U-Boot.

---

### Adding a New Overlay

1. Create the DTS overlay source (`.dtso`) for the target
   hardware and build it to produce a `.dtbo` binary.
2. Copy the `.dtbo` file to the FAT boot partition of the eMMC or SD card
   (the same partition that holds `Image` and `imx95-navq.dtb`).
3. At the U-Boot prompt, add the new filename to the `robotics_overlays` list:

   ```
   => setenv robotics_overlays "${robotics_overlays} imx95-navq-csi-mymodule.dtbo"
   => saveenv
   ```

4. Reboot — `apply_overlays` will load and apply the overlay automatically.

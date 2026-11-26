# MIPI-DSI Display Application Note

How to enable a Raspberry Pi DSI display on MR-NavQ95.
> Note: Only Raspberry Pi Display v2 is supported

## Hardware
<p align="left">
  <img src="../camera/resources/csi_dsicsi_adapters.jpg" alt="CSI_B2B / DSICSI_B2B ports" width="600">
</p>

1. Connect the display to the camera board on the **DSICSI_B2B** port. The CSI_B2B port cannot drive a display.
2. The display needs its own power supply. Use an adapter from one of the CAN ports to the display supply input, the same way as the [ARA-240 fan supply](../ara-240-dnpu/index.md#hardware-setup).


Note: Remove the MR-NAVQ95E-CAM module to see the connector name.

> Note: The DSICSI_B2B port is shared between DSI and CSI. You cannot use a camera on this port while the display is connected.

## Bootloader

Stop in U-Boot and add the display overlay for the DSICSI_B2B port. The
U-Boot variable depends on the release. Run `printenv robotics_overlays`: if the
variable is defined, use the robotics-0.8.0 method, otherwise use the
robotics-0.7.0 method. See
[Device-tree overlays in U-Boot](../../user-manual/installing-software-tools.md#device-tree-overlays-in-u-boot)
for details.

### robotics-0.8.0 and later

All overlays are listed in the single `robotics_overlays` variable. Replace the
DSICSI camera overlay (`imx95-navq-dsicsi-*.dtbo`) with the display overlay and
keep the overlays of the other connectors:

```bash
=> printenv robotics_overlays
robotics_overlays=imx95-navq-csi-imx219.dtbo imx95-navq-dsicsi-imx219.dtbo imx95-navq-sja1110a.dtbo
=> setenv robotics_overlays "imx95-navq-csi-imx219.dtbo imx95-navq-dsicsi-disp-7inch.dtbo imx95-navq-sja1110a.dtbo"
=> saveenv
=> boot
```

### robotics-0.7.0 and earlier

Set the display overlay in the `dsicsi_b2b` variable:

```bash
=> setenv dsicsi_b2b imx95-navq-dsicsi-disp-7inch.dtbo
=> saveenv
=> boot
```

For the 5" display use `imx95-navq-dsicsi-disp-5inch.dtbo` with either method.

The BSP also contains `imx95-navq-dsicsi-lt8912b.dtbo` for an HDMI output
through an LT8912B DSI-to-HDMI bridge on the DSICSI_B2B port. That setup needs
the MR-NavQ95 MiniSAS module, which is not yet available, so it is not
validated in this release.

## Create the weston user

```bash
sudo groupadd --system wayland
sudo useradd --system --home-dir /home/weston --no-create-home \
     --shell /usr/sbin/nologin --user-group \
     --groups video,input,render,wayland weston
sudo usermod -aG wayland user
sudo systemctl reset-failed weston.socket weston.service
sudo systemctl start weston.service
```

## Rotate to landscape

Edit the `[output]` section in `/etc/xdg/weston/weston.ini`:

```ini
[output]
name=DSI-1
mode=1920x1080@60
transform=rotate-90
```

Restart Weston:

```bash
sudo systemctl restart weston
```

If the image is upside down, use `transform=rotate-270`.

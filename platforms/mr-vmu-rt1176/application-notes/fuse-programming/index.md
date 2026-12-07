# Programming Boot Configuration Fuses on MR-VMU-RT1176

This application note describes how to configure and program the i.MX RT1176 boot-selection fuse used by the MR-VMU-RT1176 design. It covers creating an MCUXpresso Secure Provisioning Tool workspace, selecting the fuse word at offset 0x960, programming BT_FUSE_SEL to the required value, and generating a reusable programming script for new board builds.

> Important: MR-VMU-RT1176 boards shipped from March 2024 onward have the fuses programmed at the factory. Do not repeat this procedure on those boards. This procedure is intended for boards built with a blank, unprogrammed i.MX RT1176 device.

## 1. Scope and prerequisites

A blank i.MX RT1176 has no fuses programmed and therefore boots only into the internal boot ROM. Use this procedure during initial bring-up of a newly manufactured MR-VMU-RT1176 board, or after fitting a new i.MX RT1176 processor, so that the device boots from the external flash memory by default.

> Warning: OTP fuse programming is irreversible. Confirm the selected processor, target board, and required fuse value before initiating the burn operation.

### 1.1 Required software and equipment

- NXP MCUXpresso Secure Provisioning Tool
- A host PC connected to the target using the supported debug and provisioning connection
- A powered MR-VMU-RT1176 target containing an i.MX RT1176 device

### 1.2 Software download

Install the NXP MCUXpresso Secure Provisioning Tool from the [MCUXpresso Secure Provisioning Tool product page](https://www.nxp.com/design/design-center/software/development-software/mcuxpresso-software-and-tools-/mcuxpresso-secure-provisioning-tool:MCUXPRESSO-SECURE-PROVISIONING#downloads). The full tool user guide is available on the same page.

## 2. Create an i.MX RT1176 workspace

Start the MCUXpresso Secure Provisioning Tool and select MIMXRT1176 as the processor.

<figure>
  <img src="resources/fuse-select-device.png" alt="Select MIMXRT1176 in the Secure Provisioning Tool" width="560">
</figure>

Figure 1. Select MIMXRT1176 in the Secure Provisioning Tool

Select Create to create the workspace.

<figure>
  <img src="resources/fuse-create-workspace.png" alt="Create the provisioning workspace" width="820">
</figure>

Figure 2. Create the provisioning workspace

## 3. Open the OTP configuration

After the workspace opens, select OTP configuration.

<figure>
  <img src="resources/fuse-open-otp-config.png" alt="Open OTP configuration from the Secure Provisioning Tool workspace" width="820">
</figure>

Figure 3. Open OTP configuration from the Secure Provisioning Tool workspace

When the tool asks to read the device fuses, select Yes and wait for the script to finish.

<figure>
  <img src="resources/fuse-otp-read.png" alt="OTP configuration after the device fuses are read" width="820">
</figure>

Figure 4. OTP configuration after the device fuses are read

## 4. Select the boot fuse field

In the OTP Configuration window, select the fuse at offset 0x960.

<figure>
  <img src="resources/fuse-select-0x960.png" alt="Select the fuse at offset 0x960" width="820">
</figure>

Figure 5. Select the fuse at offset 0x960

Locate the BT_FUSE_SEL bit-field and set its Required value to 1.

<figure>
  <img src="resources/fuse-bt-fuse-sel.png" alt="Set BT_FUSE_SEL to the required value of 1" width="820">
</figure>

Figure 6. Set BT_FUSE_SEL to the required value of 1

## 5. Generate the programming script

Use Advanced mode to create a command-line script that programs the fuses. The script can be reused to program the fuses of subsequent MR-VMU-RT1176 boards.

Enable Advanced mode using the control in the lower-left corner of the window.

<figure>
  <img src="resources/fuse-advanced-mode.png" alt="Enable Advanced mode" width="820">
</figure>

Figure 7. Enable Advanced mode

Close the confirmation dialogs, then select Generate script.

<figure>
  <img src="resources/fuse-generate-script.png" alt="Generate the fuse-programming script from the OTP configuration window" width="820">
</figure>

Figure 8. Generate the fuse-programming script from the OTP configuration window

The script is written to the workspace folder, by default under the user's `secure_provisioning` workspace directory, as `burn_user_OTP_cfg_win.bat`.

<figure>
  <img src="resources/fuse-generated-bat.png" alt="Example generated burn_user_OTP_cfg_win.bat file in the workspace" width="560">
</figure>

Figure 9. Example generated burn_user_OTP_cfg_win.bat file in the workspace

Run this script to program the fuses of a new board with a blank device.

> Important: Before using a generated script in production, control it as a manufacturing artifact and verify that it was generated from the approved fuse configuration.

## 6. Completion criteria

- The operation completes without an error.
- The Secure Provisioning Tool reports successful OTP configuration.
- The board boots from the external flash after a power cycle.
- The generated script, if required, is retained with the controlled manufacturing files.

## 7. Abbreviations

| Acronym | Description |
|---------|-------------|
| BT_FUSE_SEL | Boot fuse selection bit |
| MCU | Microcontroller unit |
| OTP | One-time programmable |
| VMU | Vehicle management unit |

## 8. References

- [MR-VMU-RT1176 user manual](../../user-manual/configuring-the-hardware.md) — flashing the bootloader and application
- [MR-VMU-RT1176 hardware architecture and reference design](../hardware-overview/index.md) — board hardware architecture
- [MCUXpresso Secure Provisioning Tool product page](https://www.nxp.com/design/design-center/software/development-software/mcuxpresso-software-and-tools-/mcuxpresso-secure-provisioning-tool:MCUXPRESSO-SECURE-PROVISIONING#downloads) — tool download and documentation

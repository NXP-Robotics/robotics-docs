# Configuring the hardware


1. Connect the MR-ESC-AM32 to an AM32-supported flight controller — signal pin to the motor pin on the flight controller.
2. Connect a battery (2S–6S) or PSU to the input connections and enable power.
3. Connect the flight controller to the PC via a USB cable.
4. Open the online [AM32 configurator](https://am32.ca/) and connect to the flight controller.
5. Adjust the settings according to the motor requirements.
6. Save the settings, disconnect the flight controller, and reboot the MR-ESC-AM32.
7. Set up the flight controller to control the MR-ESC-AM32.

> Note: Only one ESC can be configured at a time, and it must be connected to AUX1. The AM32 configurator can show up to four ESCs per vehicle, but only the ESC on AUX1 is read.

## Setting up the ESC with the RT1176 VMU

> Note: ArduPilot, Betaflight, and CogniPilot software on flight controllers can program and configure AM32 ESCs using their default passthrough programming support. This section is only needed when using a PX4-based MR-VMU-RT1176 because, at the time this document was published, PX4 did not support AM32 programming. PX4 may add AM32 programming support in the future.

> Caution: Flashing the MR-VMU-RT1176 with ESC passthrough firmware will overwrite the existing PX4 software and configuration. Before proceeding, make sure the procedure to restore the bootloader and reinstall the desired PX4 version on the flight controller is understood. Restoring PX4 is beyond the scope of this document. Review the MR-VMU-RT1176 documentation and confirm the recovery process is understood before continuing.

This section assumes using an MR-VMU-RT1176 programmed with Zephyr RTOS-based ESC passthrough software.

If the MR-VMU-RT1176 has not been programmed for ESC passthrough, complete these steps:

1. Connect the VMU to the PC using USB-C to supply power. Connect the 10-pin Pixhawk Debug Full connector to the debugger, using either [MCU-Link-MR](https://github.com/NXP-Robotics/robotics-docs/blob/robotics-0.8.0/platforms/common/mcu-link-mr.md) or J-Link with a Pixhawk adapter board.

   <img src="resources/vmu-rt1176-connectors.png" alt="MR-VMU-RT1176 connectors" width="480">

   MR-VMU-RT1176 connectors

2. Flash the ESC passthrough firmware:
   - If using a J-Link debugger:
     - For Windows: execute `JLink_VMU_ESC_passthrough_flasher.bat`
     - For Linux: make `JLink_VMU_ESC_passthrough_flasher.sh` executable and run it:
       ```bash
       chmod +x JLink_VMU_ESC_passthrough_flasher.sh
       ./JLink_VMU_ESC_passthrough_flasher.sh
       ```
   - If using an MCU-Link-MR debugger:
     - For Windows: execute `MCU_Link_VMU_ESC_passthrough_flasher.bat`
     - For Linux: make `MCU_Link_VMU_ESC_passthrough_flasher.sh` executable and run it:
       ```bash
       chmod +x MCU_Link_VMU_ESC_passthrough_flasher.sh
       ./MCU_Link_VMU_ESC_passthrough_flasher.sh
       ```
3. Follow the instructions shown when the flasher runs to flash the VMU.
4. Disconnect and reconnect the USB-C cable to power-cycle the VMU.
5. Connect the ESC PWM input connector to the VMU, ensuring that the signal and ground are correctly oriented as shown below.

<img src="resources/pwm-connector-signal-ground.jpg" alt="RC PWM connector signal and ground" width="480">

RC PWM connector signal and ground

<img src="resources/vmu-rt1176-pwm-out-pins.png" alt="MR-VMU-RT1176 PWM out pins" width="480">

MR-VMU-RT1176 PWM out pins

## Working on target

Running the MCXA133 ESC application is a three-step process: write the application(s), configure the ESC, and connect the ESC to a flight controller or RC receiver.

### 1. Writing the application

Using a Segger J-Link or an NXP MCU-Link-MR(PRO) debugger, flash the main application image (for example `AM32_FRDM_A153_2.20.hex`) into the MCXA133 flash.

> Note: The NXP MCU-Link-MR hardware interface with the ESC uses a different cable from the J-Link one. Although the connectors are identical, NXP requires pin 3 to not be connected — see the image below.

<img src="resources/mcu-link-pin3-removed.png" alt="MCU-Link debug connector with pin 3 removed" width="480">

MCU-Link debug connector with pin 3 removed

For J-Link, execute:

```
JLink.exe -CommanderScript temp.jlink
```

The `temp.jlink` script can be created on the fly from a batch file, for example:

```bat
(
echo device MCXA133
echo si SWD
echo speed 4000
echo connect
echo r
echo h
echo erase
echo loadfile C:\NXP\AM_ESC\NXP_ESC_AM32_Programming\AM32_FRDM_A153_2.20.hex
echo r
echo g
echo exit
) > temp.jlink
```

For MCU-Link-MR/PRO, execute:

```
LinkServer.exe flash MCXA133 load "C:\NXP\AM_ESC\NXP_ESC_AM32_Programming\AM32_FRDM_A153_2.20.hex"
```

On a blank device it is mandatory to also load the AM32 bootloader together with the main AM32 firmware. The bootloader is loaded with the same operations described above.

### 2. Configuring the ESC

ESCs require calibration and configuration to match the hardware specifications of both the motor and the flight controller / RC receiver. The configuration tool talks to the ESC over its signal wire through a half-duplex serial link. There are two ways to provide that link:

- A flight controller in passthrough mode, as described in [Setting up the ESC with the RT1176 VMU](#setting-up-the-esc-with-the-rt1176-vmu). ArduPilot, Betaflight, and CogniPilot provide passthrough by default.
- A USB-to-UART ESC programmer connected directly to the ESC. Off-the-shelf "AM32 ESC programmer" adapters are half-duplex USB-to-UART adapters. An equivalent adapter can be built from a 3.3 V USB-to-UART cable (for example an FTDI TTL-232R-3V3 or an FT234X board) and a 1 kΩ resistor: connect the resistor between the UART TX and RX lines, connect the RX side to the ESC signal pad (S), and connect GND to the ESC ground pad (G).

Two configuration tools are available:

- Online: the [AM32 configurator](https://am32.ca/configurator) in a web browser.
- Offline: the AM32 ESC Config Tool from the [AM32 downloads page](https://am32.ca/downloads) (`Esc_Config_Tool_<version>_WIN.zip`, `_Linux.zip`, or `_macOS.zip`).

In both tools, select the COM port, set 115200 baud, select the ESC (1 to 4, or M1 to M4), and click Read. Set the motor parameters (input protocol, motor KV, and number of motor poles are the critical values), then click Save to write them to the ESC flash. The saved settings can be applied to the other ESCs.

> Note: The offline tool shows the warning "Boot bit set to 0xFF" when the ESC has no saved configuration yet. The warning disappears after the first configuration is saved.

> Note: After flashing a new image, an error may appear if the entire flash was erased during programming. To fix this, load the default configuration and save it to flash. Then set the other parameters as required — for example, the KV parameter should be set close to 960 (based on the motor characteristics), and the input signal can be either DShot or PWM depending on how the ESC is connected (directly to an RC receiver or via a flight controller).

### 3. Connecting the ESC to a flight controller or remote-control receiver

When connecting the ESC via a flight controller or RC receiver, ensure that the signal coming out of the controller/receiver matches the configuration of the ESC. QGroundControl can be used to configure the flight controller to send the signal to the ESC using either PWM or DShot. For a direct connection to an RC receiver, this configuration is done in the remote-control transmitter unit.

> Note: Pay attention to the polarity of the connector pins when switching between the RT1176 VMU and an RC receiver unit. The i.MX RT1176 VMU connectors have the GND pin on the top side, while the receiver may have it on the bottom side.

### 4. Arming and running the motor

After the ESC is configured, connect the BLDC motor to the three motor phase pads, connect the ESC signal input to the flight controller or receiver, and power the ESC from a 2S to 6S battery or a 6 V to 24 V supply.

- A small green LED shows that power is present.
- If the configuration is valid, the motor beeps and the ESC arms. The RGB LED turns solid green.
- If the ESC does not arm, the RGB LED blinks red. The ESC accepts motor commands only when it is armed.

The arming condition depends on the input protocol:

- DShot: the ESC arms only after it receives DShot command 0. Any other value prevents arming. Command 0 is not the same as zero throttle, which is DShot value 48.
- RC-PWM: the ESC arms when it receives the minimum throttle pulse.

Flight controllers send the arming sequence automatically. These rules are useful when the ESC is driven by a test tool or does not arm. Swapping any two motor phase wires reverses the motor direction.

The AM32 configurator and the flight-controller configuration tools (QGroundControl, Betaflight Configurator) include a motor test function.

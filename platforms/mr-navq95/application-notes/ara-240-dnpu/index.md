# ARA240 DNPU with MR-NavQ95 Setup Guide

This guide provides the steps to setup and run the ARA240 DNPU with MR-NavQ95. It provides the steps for:

- Hardware setup
- Setting up the ARA SDK and eIQ AAF Connector, which is a REST-based server for LLM inference
- Downloading and preparing models (CNNs and LLMs)

## eIQ Neutron NPU and ARA-240 DNPU compared

MR-NavQ95 offers two validated ways to run AI models:

| | eIQ Neutron NPU | ARA-240 DNPU |
|---|---|---|
| Hardware | Built into the i.MX 95 | M.2 module in the top M.2 Key M slot |
| Runtime | eIQ Neutron SDK, TensorFlow Lite with the Neutron delegate (in the BSP image) | Ara runtime SDK (rt-sdk-ara2) |
| Model format | Quantized INT8 TensorFlow Lite models, converted on a host | Precompiled `.dvm` models, downloaded with `ara2-fetch-models` |
| Vision examples | YOLOv8, MoveNet pose | YOLOv8, YOLOX detection |
| Generative AI | Small language models (below about 1B parameters) | LLMs such as Qwen2.5-7B-Instruct and Qwen2.5-1.5B-Coder |
| Typical use | CNNs and light generative AI with no extra hardware | Large CNN variants and large LLMs |

## Prerequisites

Hardware:

- MR-NavQ95 board
- ARA-240 M.2 Module
- Power for the ARA-240 fan (see [Hardware Setup](#hardware-setup))
- 64 GB or greater SD card recommended
- Internet access for the board

Software:

- `robotics-linux 0.8.0 (6.18.37-2.1.0)` image

## Hardware Setup

1. Connect ARA240 to top M.2 slot on MR-NavQ95.
2. Power the ARA240 fan. The ARA240 module has its own 5 V fan connector, and the MR-NavQ95 has no dedicated fan header. Use the MR-NAVQ95-FANCB cable adapter (listed as an accessory on the MR-NavQ95-KIT web page), or any suitable 5 V source in the system, for example a USB-to-fan adapter or an adapter on one of the CAN ports of the IO expansion board.

> Note: Set the boot switch SW2 before fitting the ARA240 module. The module covers SW2 once it is installed.

> Warning: Under sustained inference, heat from the ARA240 raises the i.MX 95 temperature. At about 85 °C the i.MX 95 reduces its clock frequency to protect itself, which reduces inference performance. Make sure the ARA240 fan is running and that the system has enough airflow, especially in enclosed or stationary installations.

## Software setup

1. Flash the resulted image to the SD card using `uuu` normally and boot.
2. After login, check that the ARA has been successfully initialized by the image by running the following command:

   ```bash
   sudo ara2-chip-info
   ```

   Output should contain a table with one entry per detected ARA240 module. Note the `firmware_version(raw)` value.

3. If the `firmware_version(raw)` value is lower than `131072` (for example `65794`), you need to run the following commands to flash the new firmware:

   ```bash
   sudo ara2-program-flash
   reboot
   ```

4. Run the following command to complete installation of the ARA module. It resizes the rootfs partition to the entire size of the SD card, enables 2 GB of swap and installs the Python dependencies used to download models:

   ```bash
   sudo /usr/libexec/ara2/scripts/install.sh
   reboot
   ```

> **Note:** The `ara2-*` utilities write their logs to system directories, so they must be run with `sudo`.

## Run CNNs (yolov8 or yolox)
> Note: Internet access is required for the next step.
1. Run the following command to download the yolov8 or yolox models locally:
   ```bash
   sudo ara2-fetch-models --repo-id nxp/Ultralytics-YOLOv8-detection-Ara240
   sudo ara2-fetch-models --repo-id nxp/YOLOX-Detection-Ara240
   ```

   CNN models are installed under `/usr/share/cnn/<task>/<model>/model.dvm`. To list all model repositories supported by `ara2-fetch-models`, run:

   ```bash
   ara2-fetch-models -l
   ```

2. Use the built-in performance script to check the inference performance of a downloaded model. The script is interactive: it first asks for a model category (for example `detection`) and then for the model to run.
   ```bash
   sudo ara2-model-perf
   ```

3. For a more complex example, follow the readme at <https://github.com/nxp-imx-support/ara2-vision-examples> to install and run the vision examples.


## Run LLMs
> **Note:** Internet access is required for the next steps.
1. Run the following command to install the eIQ AAF Connector. This creates the connector environment under `/usr/share/eiq/aaf-connector` and registers the `eiq-aaf-connector` systemd service:

   ```bash
   sudo /usr/share/eiq/aaf-connector/install.sh
   ```

2. Run the following command to download the Qwen2.5-7B model from NXP Huggingface. Available models are listed at <https://huggingface.co/nxp>

   ```bash
   sudo ara2-fetch-models --repo-id nxp/Qwen2.5-7B-Instruct-Ara240
   ```

   LLMs are installed under `/usr/share/llm/<model>`.

   > **Note:** Internet access is no longer required from this point on.

3. Start the eIQ AAF Connector and enable it to start automatically on boot. The service listens on `127.0.0.1:8000`; the start command returns once the server is ready to accept requests, which can take around 30 seconds:

   ```bash
   sudo systemctl enable --now eiq-aaf-connector.service
   ```

   Check its status and logs with:

   ```bash
   systemctl status eiq-aaf-connector.service
   journalctl -u eiq-aaf-connector.service -f
   ```

4. Load the downloaded model with the following command:

   ```bash
   curl -X 'POST' 'http://127.0.0.1:8000/v1/models' \
     -H 'accept: application/json' \
     -H 'Content-Type: application/json' \
     -d '{"name": "Qwen2.5-7B-Instruct"}'
   ```

5. Test that everything is working with the following inference request:

    ```bash
    curl -H 'Content-Type: application/json' \
      -d '{ "model":"Qwen2.5-7B-Instruct","messages":[{"role":"user", "content":"Who are you?"}]}' \
      -X POST 127.0.0.1:8000/v1/chat/completions
    ```

## Running applications as a non-root user

Applications use the `/var/run/proxy.sock` file to communicate with the lower-level ARA240 runtime stack. By default the socket is only writable by `root`, so applications running as a regular user fail to connect to it with a `Permission denied` error. Use the following command to change permissions, allowing user-space applications to read and write to the file:

```bash
sudo chmod a+rw /var/run/proxy.sock
```

The socket is recreated every time the ARA240 runtime starts, so this command must be run again after every reboot or restart of the runtime. Applications running as `root` (including the eIQ AAF Connector service and the `sudo ara2-*` utilities) do not need this step.

## Available Models

NXP publishes a curated collection of models precompiled for the ARA240 DNPU (CNNs such as YOLOv8/YOLOX and LLMs such as Qwen2.5) on Hugging Face. Use it to discover which models are available and how to fetch them with `sudo ara2-fetch-models --repo-id nxp/<model>`:

- ARA240 model collection: <https://huggingface.co/collections/nxp/ara240-models>

The model repositories that `ara2-fetch-models` can download on the board are listed with `ara2-fetch-models -l`. At the time of writing these are:

| Repository ID | Type | Installed to |
| --- | --- | --- |
| `nxp/Ultralytics-YOLOv8-detection-Ara240` | CNN | `/usr/share/cnn/` |
| `nxp/Ultralytics-YOLO11-Detection-Ara240` | CNN | `/usr/share/cnn/` |
| `nxp/YOLOX-Detection-Ara240` | CNN | `/usr/share/cnn/` |
| `nxp/Qwen2.5-7B-Instruct-Ara240` | LLM | `/usr/share/llm/Qwen2.5-7B-Instruct` |
| `nxp/Qwen2.5-Coder-1.5B-Ara240` | LLM | `/usr/share/llm/Qwen2.5-Coder-1.5B` |
| `nxp/Qwen2.5-VL-7B-Instruct-Ara240` | VLM | `/usr/share/llm/Qwen2.5-VL-7B-Instruct` |
| `nxp/Qwen3Guard-Gen-0.6B-ONNX` | LLM (ONNX) | `/usr/share/llm/Qwen3Guard-Gen-0.6B-ONNX` |

## ARA SDK Reference

### Utilities

| Command | Description |
| --- | --- |
| `sudo ara2-chip-info` | Show the status, frequencies, temperature and firmware version of every detected ARA240 module |
| `sudo ara2-program-flash` | Flash the ARA240 firmware shipped with the image |
| `sudo ara2-fetch-models` | Download precompiled models from NXP Hugging Face |
| `sudo ara2-model-perf` | Interactively run a performance benchmark on a downloaded CNN model |
| `sudo ara2-metrics` | Show ARA240 hardware metrics |

### File locations

| Path | Contents |
| --- | --- |
| `/usr/libexec/ara2/` | Runtime proxy, hardware utilities, firmware images and setup scripts |
| `/usr/share/ara2/` | Example configuration files and the `optimum-ara` documentation and examples |
| `/etc/ara2/` | Runtime configuration (`proxy_config.yaml`, `cnn_config.yaml`) |
| `/etc/default/ara2` | Board-specific settings (board type, DDR configuration) |
| `/usr/share/cnn/` | Downloaded CNN models |
| `/usr/share/llm/` | Downloaded LLMs |

## Troubleshooting

- **No models found:** the images and the Vision AI example do not include models. Download them on the board with `sudo ara2-fetch-models` (internet access required). See [Run CNNs](#run-cnns-yolov8-or-yolox).

- **`Permission denied` when an application connects to `/var/run/proxy.sock`:** the application is running as a regular user. See [Running applications as a non-root user](#running-applications-as-a-non-root-user).
- **`ara2-*` commands fail with `Permission denied` when creating log directories:** run them with `sudo`.
- **Inference requests fail or the module is not detected:** check that the ARA240 runtime is up with `systemctl status ara2-device.target ara2-proxy.service`. Restart it with `sudo systemctl restart ara2-device.target`, or reboot the board.

## Further Documentation
1. Ara Software Release Notes (RN00459, Rev 3.0): <a href="../../../../release-notes/ara-software-release-notes-rn00459-3.0.pdf">ara-software-release-notes-rn00459-3.0.pdf</a>
2. Ara Runtime SDK documentation: <https://github.com/nxp-imx/rt-sdk-ara2/tree/main#-getting-started>
3. Ara Vision Examples: <https://github.com/nxp-imx-support/ara2-vision-examples>
4. Ara SDK for Model Compilation: <https://www.nxp.com/design/design-center/software/embedded-software/ara-software-development-kit:ARA-SDK>
5. eIQ AAF Connector: <https://github.com/nxp-imx-support/eiq-aaf-connector>

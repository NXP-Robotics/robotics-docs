# Robotics Smart Vision

Runs the `imx_smart_vision` ROS 2 (Jazzy) pipeline on the board. It uses libcamera to capture frames and transfers them to one of the 3 perception nodes available:
- object detection (with a model for CPU and one for NPU)
- object segmentation (CPU only)
- depth estimation (CPU only)

## Hardware requirements

- An i.MX board with the Neutron NPU
- **OS08A20 camera module** connected to the board's MIPI-CSI connector
- **(Optional ) A remote machine with a display** in the same local network with the board. The depth estimation and segmentation nodes have topics to display the resulted images. Object detection does not use the display: it publishes its results on the `/detections` topic, which you read from a terminal (see [Run](#4-run)).

## 1. Enable the camera (U-Boot)

Stop autoboot at the U-Boot prompt and load the device tree overlays (DTBOs) for a camera:

```
=> setenv robotics_overlays "imx95-navq-csi-os08a20.dtbo"
=> saveenv
=> boot
```

## 2. Install (one time)
>Note: The home directory is used as an example, the install operation can be done in any other directory

Download [`imx-smart-vision_0.2.0_arm64.deb`](https://www.nxp.com/lgfiles/robotics/0.8.0/packages/imx-smart-vision_0.2.0_arm64.deb) to the home directory on the board, then run:

```bash
sudo install_ros2_base
install_ros2_env
sudo dpkg -i ~/imx-smart-vision_0.2.0_arm64.deb
sudo apt-get install -f
```

## 3. Get the models (one time)

The AI models required for inference are not included in the repository and must be downloaded with the [download_models.py](https://github.com/NXP-Robotics/robotics-smart-vision) python script.
To generate the models, execute the following commands:
>Note: Compatible python versions are 3.10 to 3.12

>Note: The script is to be run on x86 machine

```bash
python3 -m venv download_env
source download_env/bin/activate
cd <path-to-imx_smart_vision>/downloads
python3 -m pip install -r requirements.txt

# Execute download script
python3 download_models.py
```
Models will be generated in the downloads/models directory (created by the download script) and should be copied to the target board.

Move the models on the board in the `~/models` directory:
```bash
mkdir -p ~/models
```

## 4. Run

Use three terminals and set up the same environment in each one:

```bash
source /etc/profile.d/imx-smart-vision.sh
source /opt/ros/jazzy/setup.bash
export RMW_IMPLEMENTATION=rmw_zenoh_cpp
export GST_PLUGIN_PATH=/opt/ros/jazzy/lib/gst_bridge:$GST_PLUGIN_PATH
export LIBCAMERA_PIPELINES_MATCH_LIST='nxp/neo,imx8-isi,uvcvideo'
```

**Terminal 1** - start the Zenoh router:

```bash
ros2 run rmw_zenoh_cpp rmw_zenohd &
sleep 2
```

**Terminal 2** - start the camera and `object detection | object segmentation | depth estimation` pipeline:

Object Detection
```bash
ros2 launch imx_smart_vision camera_object_detection.launch.py \
  camera_backend:=libcamera detection_backend:=NPU \
  model_path:=$HOME/models/yolov8n_full_integer_quant_neutron.tflite
```

Monocular Depth Estimation
```bash
ros2 launch imx_smart_vision camera_depth_estimation.launch.py \
  camera_backend:=libcamera depth_backend:=CPU \
  model_path:=$HOME/models/midas_2_1_small_quant_uint8_float32.tflite
```
Semantic Segmentation
```bash
ros2 launch imx_smart_vision camera_image_segmentation.launch.py \
  camera_backend:=libcamera segmentation_backend:=CPU \
  model_path:=$HOME/models/deeplabv3_mnv2_dm05_pascal_quant_uint8_float32.tflite
```
**Terminal 3** - read the detection results:

```bash
ros2 topic echo /detections
```

The detection results are printed in this terminal as the pipeline publishes them.

### Visualization on the external machine

The external machine (development PC) needs ROS 2 Jazzy. Run the following commands in the shell that starts RViz2, replacing `<navq-ip>` with the IP address of the board:

```bash
sudo apt install ros-jazzy-rmw-zenoh-cpp
source /opt/ros/jazzy/setup.bash
export RMW_IMPLEMENTATION=rmw_zenoh_cpp
export ZENOH_CONFIG_OVERRIDE='mode="client";connect/endpoints=["tcp/<navq-ip>:7447"]'
```

With the Zenoh router and a pipeline running on the board, check that the board topics are visible, then start RViz2 from the same shell:

```bash
ros2 topic list
rviz2
```

`ros2 topic list` must show the camera topics `/image_raw` and `/camera_info`, published by the board. Run it before starting RViz2: once RViz2 subscribes to a topic, that topic is listed even if nothing publishes it.

In RViz2, click **Add** > **By topic** and select the topic you want to display.

| Pipeline | Topic to add |
|---|---|
| Camera feed | `/image_raw` |
| Depth estimation | `/depth/image` |
| Segmentation | `/segmentation/image` |
| Object detection | `/detections` |

## 5. Demo Behavior
### Each launch file automatically starts:

- Camera node
- ros_gst_bridge
- Corresponding AI perception node

### Available launch files:

- camera_object_detection.launch.py
- camera_depth_estimation.launch.py
- camera_image_segmentation.launch.py

### Published Topics
| Topic | Message Type | Published by |
|---|---|---|
| `/image_raw` | `sensor_msgs/msg/Image` | Camera node |
| `/camera_info` | `sensor_msgs/msg/CameraInfo` | Camera node |
| `/detections` | `vision_msgs/msg/Detection2DArray` | Object detection node |
| `/depth/image` | `sensor_msgs/msg/Image` | Depth estimation node |
| `/segmentation/image` | `sensor_msgs/msg/Image` | Semantic segmentation node |

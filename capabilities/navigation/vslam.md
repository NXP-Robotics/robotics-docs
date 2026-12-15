# VSLAM

Visual simultaneous localization and mapping (VSLAM) estimates the pose of the
robot and builds a map of its surroundings from camera images, optionally
combined with depth and inertial data. On the NXP Robotics SDK, VSLAM targets
the MR-NavQ95 and integrates with the ROS 2 stack.

The rest of this page explains how to get the i.MX GPU-accelerated visual SLAM demo running on an **MR-NavQ95** board with an **Intel RealSense D455** camera.

The demo has four parts:

| Component | What it is |
|---|---|
| **DBoW3** | Bag-of-words library used for place recognition |
| **imx-mv** | NXP machine-vision library: ORB/FAST feature extraction on the i.MX 95 Mali GPU through OpenCL |
| **imx-hc-slam** | NXP visual SLAM library, derived from ORB-SLAM3, using imx-mv for feature extraction |
| **imx_vslam_ros2_demo** | ROS 2 Jazzy nodes that connect the RealSense camera to imx-hc-slam and publish the map and trajectory |

There are two ways to get it on the board:

- **[Option A](#option-a-install-the-prebuilt-debian-package): install the prebuilt Debian package.** No compilation needed. Takes a few minutes.
- **[Option B](#option-b-build-from-sources): build everything from the public sources on the board.** Takes about 20 minutes of build time.

Both options give you the same ROS 2 nodes. Running and checking the demo is described in [Run the demo](#run-the-demo).

---

## Prerequisites (both options)

**Hardware**
- MR-NavQ95 board.
- Intel RealSense D455, connected over USB. Check that the board sees it: `lsusb | grep 8086:0b5c`.
- Network access from the board to the internet, for `apt` and for downloading sources.

**Software on the board**
- The MR-NavQ95 Ubuntu 24.04 image.
- ROS 2 Jazzy base, installed with the image's installer:
  ```bash
  install_ros2_base
  ```
- The ROS 2 Zenoh middleware, installed with the image's installer. **Run this before Option A or Option B:**
  ```bash
  install_ros2_env
  ```
- Your user must be in the `render` group to use the GPU through OpenCL. Check with `id`.

---

## Option A: install the prebuilt Debian package

The package [`imx-vslam-navq95_2.0.0+ds-2_arm64.deb`](https://www.nxp.com/lgfiles/robotics/0.8.0/packages/imx-vslam-navq95_2.0.0+ds-2_arm64.deb) can be downloaded from nxp.com. It contains DBoW3, imx-mv, imx-hc-slam and the ROS 2 nodes, installed under `/opt/imx-vslam`, plus a launcher, a GPU self-test and two systemd units.

### A.1 Install

Copy the `.deb` to the board (for example with `scp`), then install it with `apt`, so that its dependencies are pulled in. These include the RealSense driver, `cv_bridge`, `g2o`, OpenCV, PCL and the rest.

```bash
sudo apt-get install -y ./imx-vslam-navq95_2.0.0+ds-2_arm64.deb
```

What it installs:

| Path | Contents |
|---|---|
| `/usr/bin/imx-vslam` | Launcher. Sets up ROS 2, Zenoh and the GPU environment, then runs `ros2 launch`. |
| `/usr/bin/imx-vslam-selftest` | GPU check: ORB/FAST on the GPU compared against OpenCV on the CPU. |
| `/etc/default/imx-vslam` | Configuration (mode, launch arguments, middleware). |
| `imx-vslam.service`, `imx-vslam-zenohd.service` | The demo and the Zenoh router as systemd services. Installed **disabled and not started**. |
| `/opt/imx-vslam/` | Private libraries, ROS 2 package `imx_vslam_ros2_demo`, OpenCL kernels, vocabulary, RViz2 and Foxglove layouts. |

### A.2 Check the GPU path

```bash
imx-vslam-selftest
```
Expected output:
```
  ORB keypoints + descriptors (GPU vs CPU): PASS
  FAST keypoints (GPU vs CPU): PASS
imx-vslam-selftest: PASS
```
The first OpenCL run can take about a minute while the GPU kernels are compiled. Later runs take about a second.

### A.3 Start the demo

As services:
```bash
sudo systemctl start imx-vslam-zenohd imx-vslam
journalctl -u imx-vslam -f
```
Or in the foreground, for debugging:
```bash
sudo systemctl start imx-vslam-zenohd       # Zenoh router
imx-vslam                                   # Ctrl-C to stop
```

Stop the services:
```bash
sudo systemctl stop imx-vslam imx-vslam-zenohd
```
Start at boot (optional):
```bash
sudo systemctl enable imx-vslam-zenohd imx-vslam
```

Settings are in `/etc/default/imx-vslam`. Use plain `KEY=value` lines without quotes.

| Key | Default | Meaning |
|---|---|---|
| `IMX_VSLAM_MODE` | `rgbd` | `rgbd`, `rgbd-inertial` or `stereo` (see [Modes](#modes)) |
| `IMX_VSLAM_LAUNCH_ARGS` | *(empty)* | Extra `ros2 launch` arguments, space-separated `key:=value` |
| `RMW_IMPLEMENTATION` | `rmw_zenoh_cpp` | ROS 2 middleware |
| `IMX_VSLAM_ROUTER_WAIT` | `15` | Seconds to wait for the Zenoh router (`0` turns the check off) |
| `RUSTICL_ENABLE` | `panfrost` | Exposes the Mali GPU to OpenCL |

Continue with [Check the demo](#check-the-demo).

---

## Option B: build from sources

All sources are public:

| Component | Source |
|---|---|
| DBoW3 | <https://github.com/rmsalinas/DBow3>, commit `c5ae539abddcef43ef64fa130555e2d521098369` |
| imx-hc-slam | ORB-SLAM3 <https://github.com/UZ-SLAMLab/ORB_SLAM3>, commit `0df83dde1c85c7ab91a0d47de7a29685d046f637`, plus the NXP i.MX patch from meta-robotics-edge |
| imx-mv | `imx-mv-1.0.tar.gz` from meta-robotics-edge |
| imx_vslam_ros2_demo | `imx-vslam-ros2-demo-2.0.tar.gz` from meta-robotics-edge |
| NXP patches and archives | <https://github.com/nxp-imx/meta-robotics-edge>, tag `v1.0.0` (commit `4c6f1fb26d91bbe3211eb1ea40b3e00dbb764634`) |

All steps run **on the board**, as your normal user. Only the `apt` step needs `sudo`. Everything is built and installed under one directory, `~/imx-vslam`, so nothing is written to the system directories. You can use the source build next to the Debian package of Option A.

**Resources needed**
- About **2 GB** of free disk space.

### B.1 Set up the build variables

Open one terminal on the board and keep it open for all the steps below. Every step uses these variables.

```bash
export TOP=$HOME/imx-vslam          # everything goes here
export SRC=$TOP/src                 # sources
export BLD=$TOP/build               # build directories
export PREFIX=$TOP/install          # installed result
export JOBS=$(nproc)                # parallel compile jobs; use 4 or 2 if memory is short
export RUNPATH="$PREFIX/lib;/opt/ros/jazzy/lib/aarch64-linux-gnu;/opt/ros/jazzy/lib"
mkdir -p $SRC $BLD $PREFIX
```

`RUNPATH` is written into every library and program, so they find each other and the ROS 2 libraries without `LD_LIBRARY_PATH`.

> If you close the terminal, run this block again before continuing.

### B.2 Install the build dependencies

```bash
sudo apt-get update
sudo apt-get install -y \
    git curl build-essential cmake pkg-config \
    libopencv-dev libpcl-dev libeigen3-dev libboost-serialization-dev \
    libssl-dev libsuitesparse-dev \
    libwayland-dev libgles-dev libegl-dev libglib2.0-dev libgstreamer1.0-dev \
    opencl-headers opencl-clhpp-headers ocl-icd-opencl-dev \
    ros-jazzy-ros-base ros-jazzy-cv-bridge ros-jazzy-message-filters \
    ros-jazzy-nav-msgs ros-jazzy-sensor-msgs ros-jazzy-tf2-ros \
    ros-jazzy-tf2-geometry-msgs ros-jazzy-rclcpp-components \
    ros-jazzy-libg2o ros-jazzy-sophus \
    ros-jazzy-librealsense2 ros-jazzy-realsense2-camera \
    ros-jazzy-launch-ros ros-jazzy-ros2launch
```

### B.3 Download the NXP layer and verify it

```bash
cd $SRC
git clone --depth 1 -b v1.0.0 https://github.com/nxp-imx/meta-robotics-edge.git
git -C meta-robotics-edge rev-parse HEAD
# must print: 4c6f1fb26d91bbe3211eb1ea40b3e00dbb764634

export M=$SRC/meta-robotics-edge
```


### B.4 Get DBoW3 and apply the NXP patches

```bash
cd $SRC
git init -q DBow3
git -C DBow3 fetch -q --depth 1 https://github.com/rmsalinas/DBow3.git c5ae539abddcef43ef64fa130555e2d521098369
git -C DBow3 checkout -q FETCH_HEAD
git -C DBow3 apply $M/recipes-support/DBow3/files/0001-Fix-the-compile-error-which-error-string-in-namespac.patch
git -C DBow3 apply $M/recipes-support/DBow3/files/0001-Add-member-serialize-in-class-BowVector-and-FeatureV.patch
```
A `trailing whitespace` warning from the second patch is harmless.

### B.5 Get imx-hc-slam (ORB-SLAM3 + NXP patch)

```bash
cd $SRC
git init -q imx-hc-slam
git -C imx-hc-slam fetch -q --depth 1 https://github.com/UZ-SLAMLab/ORB_SLAM3.git 0df83dde1c85c7ab91a0d47de7a29685d046f637
git -C imx-hc-slam checkout -q FETCH_HEAD
git -C imx-hc-slam apply --whitespace=nowarn $M/recipes-support/imx-hc-slam/files/0001-Add-imx-hmc-slam-support.patch
```

Ubuntu 24.04 uses GCC 13, which needs an extra `#include <iostream>` in three headers. Add it before the first `#include` of each file:
```bash
for h in GeometricTools.h ImuTypes.h Settings.h; do
    sed -i '0,/^#include/s//#include <iostream>\n#include/' imx-hc-slam/include/$h
done
grep -c "#include <iostream>" imx-hc-slam/include/{GeometricTools,ImuTypes,Settings}.h   # each >= 1
```

### B.6 Unpack imx-mv and the ROS 2 demo

```bash
cd $SRC
tar -xzf $M/recipes-support/imx-mv/files/imx-mv-1.0.tar.gz
tar -xzf $M/recipes-demo/imx-vslam-ros2-demo/files/imx-vslam-ros2-demo-2.0.tar.gz
```

imx-mv loads its OpenCL kernels (`*.cl`) from `/usr/lib` by default. Point it at the install directory instead:
```bash
sed -i "s#\"/usr/lib/#\"$PREFIX/share/imx-mv/#" imx-mv/src/fast_imx.cpp imx-mv/src/orb_imx.cpp
grep -n 'PROGRAM_FILE "' imx-mv/src/fast_imx.cpp imx-mv/src/orb_imx.cpp
```
The `grep` must show your `$PREFIX/share/imx-mv/...` path on four lines.

> **Board without internet access?** Run B.3 to B.6 on any Linux PC with `git` and `curl`. First set `SRC` to a local directory, and set `PREFIX` to the path it will have **on the board** (for example `/home/user/imx-vslam/install`), because B.6 writes that path into the imx-mv sources. Then copy the source directory to `$SRC` on the board, for example `rsync -a --exclude .git src/ user@<board>:imx-vslam/src/`.

### B.7 Build DBoW3

```bash
cmake -S $SRC/DBow3 -B $BLD/dbow3 \
    -DCMAKE_BUILD_TYPE=Release -DCMAKE_INSTALL_PREFIX=$PREFIX \
    -DBUILD_SHARED_LIBS=ON -DBUILD_UTILS=OFF -DUSE_CONTRIB=OFF -DLIB_INSTALL_DIR=lib \
    -DCMAKE_INSTALL_RPATH="$RUNPATH" -DCMAKE_BUILD_WITH_INSTALL_RPATH=ON
cmake --build $BLD/dbow3 -j$JOBS
cmake --install $BLD/dbow3
```
About 30 s. Warnings about `dynamic exception specifications` are harmless.

### B.8 Build imx-mv and check the GPU

```bash
cmake -S $SRC/imx-mv -B $BLD/imx-mv \
    -DCMAKE_BUILD_TYPE=Release \
    -DCMAKE_INSTALL_RPATH="$RUNPATH" -DCMAKE_BUILD_WITH_INSTALL_RPATH=ON
cmake --build $BLD/imx-mv -j$JOBS
```
imx-mv has no install rule. Its library and test programs are written into the source tree, so copy them by hand:
```bash
install -d $PREFIX/lib $PREFIX/include $PREFIX/bin $PREFIX/share/imx-mv
install -m 0644 $SRC/imx-mv/lib/libimx-mv.so        $PREFIX/lib/
install -m 0644 $SRC/imx-mv/include/*.h             $PREFIX/include/
install -m 0644 $SRC/imx-mv/src/*.cl                $PREFIX/share/imx-mv/
install -m 0644 $SRC/imx-mv/examples/map.jpg        $PREFIX/share/imx-mv/
install -m 0755 $SRC/imx-mv/examples-bin/test_orb   $PREFIX/bin/imx-mv-test-orb
install -m 0755 $SRC/imx-mv/examples-bin/test_fast  $PREFIX/bin/imx-mv-test-fast
```

Check that ORB and FAST run on the GPU and give the same result as OpenCV on the CPU. The test programs read `map.jpg` from the current directory:
```bash
export RUSTICL_ENABLE=panfrost
cd $(mktemp -d) && cp $PREFIX/share/imx-mv/map.jpg .
$PREFIX/bin/imx-mv-test-orb 2000  2>&1 | grep -E "passed|failed"
$PREFIX/bin/imx-mv-test-fast 30000 2>&1 | grep -E "passed|failed"
cd $TOP
```
Expected:
```
all keyPoints is the same, passed
all descriptor is the same, test passed
all keyPoints is the same, passed
```
The first OpenCL run can take about a minute while the GPU kernels are compiled. `Rusticl warning: Patched Mesa libclc not detected` is harmless. If the test fails, see [Troubleshooting](#troubleshooting).

### B.9 Build imx-hc-slam

This is the longest step: about **15 minutes** with 6 jobs, using about 10 GB of RAM.

```bash
source /opt/ros/jazzy/setup.bash        # g2o and Sophus come from the ROS 2 install
cmake -S $SRC/imx-hc-slam -B $BLD/imx-hc-slam \
    -DCMAKE_BUILD_TYPE=Release \
    -DBUILD_MULTI_THREADS=ON -DENABLE_USING_DBOW3=ON -DENABLE_DISPLAY=OFF \
    -DCMAKE_PREFIX_PATH="$PREFIX;/opt/ros/jazzy" \
    -DCMAKE_CXX_FLAGS="-DWL_EGL_PLATFORM -I$PREFIX/include" \
    -DCMAKE_SHARED_LINKER_FLAGS="-L$PREFIX/lib" \
    -DCMAKE_INSTALL_RPATH="$RUNPATH" -DCMAKE_BUILD_WITH_INSTALL_RPATH=ON
cmake --build $BLD/imx-hc-slam -j$JOBS --target imx-hc-slam
```
`--target imx-hc-slam` builds only the library. The ORB-SLAM3 dataset example programs are not needed. Compiler warnings (deprecated OpenSSL MD5 functions, `may be used uninitialized`) are expected.

Install the library and its headers:
```bash
install -m 0644 $SRC/imx-hc-slam/lib/libimx-hc-slam.so $PREFIX/lib/
install -d $PREFIX/include/imx-hc-slam
cp -r $SRC/imx-hc-slam/include/. $PREFIX/include/imx-hc-slam/
```

### B.10 Build the ROS 2 demo nodes

About 4 minutes.
```bash
source /opt/ros/jazzy/setup.bash
I=$PREFIX/include
cmake -S $SRC/imx-vslam-ros2-demo -B $BLD/demo \
    -DCMAKE_BUILD_TYPE=Release -DCMAKE_INSTALL_PREFIX=$PREFIX \
    -DENABLE_USING_JAZZY_LATER=ON -DBUILD_TESTING=OFF \
    -DCMAKE_PREFIX_PATH="$PREFIX;/opt/ros/jazzy" \
    -DCMAKE_CXX_FLAGS="-DWL_EGL_PLATFORM -I$I -I$I/imx-hc-slam -I$I/imx-hc-slam/CameraModels" \
    -DCMAKE_EXE_LINKER_FLAGS="-L$PREFIX/lib" \
    -DCMAKE_INSTALL_RPATH="$RUNPATH" -DCMAKE_BUILD_WITH_INSTALL_RPATH=ON
cmake --build $BLD/demo -j$JOBS
cmake --install $BLD/demo
```

### B.11 Create the environment file

```bash
cat > $TOP/setup.bash <<EOF
# Environment for the imx-vslam demo built from sources.
source /opt/ros/jazzy/setup.bash
export AMENT_PREFIX_PATH=$PREFIX\${AMENT_PREFIX_PATH:+:\$AMENT_PREFIX_PATH}
export RMW_IMPLEMENTATION=rmw_zenoh_cpp
export RUSTICL_ENABLE=panfrost
EOF
```
Source this file in every terminal where you run the demo: `source ~/imx-vslam/setup.bash`.

### B.12 Check the installation

```bash
source ~/imx-vslam/setup.bash
ros2 pkg executables imx_vslam_ros2_demo
```
Expected:
```
imx_vslam_ros2_demo imx_rgbd_d455
imx_vslam_ros2_demo imx_rgbd_d455_inertial
imx_vslam_ros2_demo imx_stereo_camera
```
Check that every program finds its libraries. Each line should end in `missing=0`:
```bash
for f in ~/imx-vslam/install/lib/imx_vslam_ros2_demo/* ~/imx-vslam/install/lib/*.so; do
    echo "$(basename $f) missing=$(ldd $f | grep -c 'not found')"
done
```

The installed result is about 60 MB in `~/imx-vslam/install`. You can delete `~/imx-vslam/build` once the build works. Keep `~/imx-vslam/src`, because the imx-mv and imx-hc-slam libraries are copied from there.

Continue with [Run the demo](#run-the-demo).

### Removing the source build

```bash
rm -rf ~/imx-vslam
```

---

## Run the demo

These steps are for the source build (Option B). With the Debian package (Option A), use `imx-vslam` or the systemd services from [A.3](#a3-start-the-demo) instead. The rest of this section applies to both.

The SLAM node finds the camera node only through a **Zenoh router**, and a viewer on another machine connects to the same router. Start the router first.

**Terminal 1: Zenoh router**
```bash
source ~/imx-vslam/setup.bash
ros2 run rmw_zenoh_cpp rmw_zenohd
```

**Terminal 2: camera and SLAM**
```bash
source ~/imx-vslam/setup.bash
ros2 launch imx_vslam_ros2_demo imx_rgbd_d455.py
```
This launch file starts the RealSense camera node and the SLAM node (`imx_rgbd_d455`). Expected log:
```
[imx_rgbd_d455-2] Vocabulary loaded!
[imx_rgbd_d455-2] Initialization of Atlas from scratch
[imx_rgbd_d455-2] Creation of new map with id: 0
```
Press Ctrl-C to stop.

> **Note (Option B only):** when stopped with Ctrl-C, the SLAM node prints `terminate called without an active exception` and launch reports `process has died ... exit code -6`. This is harmless: the node's worker threads are not joined on shutdown. The Debian package includes a fix for this.

### Check the demo

In a third terminal:
```bash
source ~/imx-vslam/setup.bash          # Option A: source /opt/ros/jazzy/setup.bash; export RMW_IMPLEMENTATION=rmw_zenoh_cpp
ros2 topic list
ros2 topic hz /camera/camera/color/image_raw
ros2 topic hz /camera_path
```

| Topic | Type | Content |
|---|---|---|
| `/camera_path` | `nav_msgs/Path` | Estimated camera trajectory |
| `/map_pointcloud2` | `sensor_msgs/PointCloud2` | Map points |
| `/keypoint_frame` | `sensor_msgs/Image` | Colour image with the tracked ORB features drawn on it |
| `/camera/camera/...` | RealSense | Colour, depth, camera info, `/tf` |

With the D455 at 640x480, colour and depth run at about 30 Hz. While tracking, `/camera_path` and `/map_pointcloud2` update at about 2.5 to 3 Hz.

### View in RViz2 on another machine

The only port that must be reachable from the LAN is **TCP 7447** on the board, where the Zenoh router listens on all interfaces. On a PC with ROS 2 Jazzy desktop and the **same `rmw_zenoh_cpp` version as the board**, run the Zenoh session in **client mode**. In the default peer mode the PC sees topic names but receives no data.

```bash
source /opt/ros/jazzy/setup.bash
export RMW_IMPLEMENTATION=rmw_zenoh_cpp
CFG=$(ros2 pkg prefix rmw_zenoh_cpp)/share/rmw_zenoh_cpp/config/DEFAULT_RMW_ZENOH_SESSION_CONFIG.json5
sed -e 's#tcp/localhost:7447#tcp/<board-ip>:7447#g' \
    -e '0,/^  mode: "peer",/s//  mode: "client",/' "$CFG" > ~/zenoh_client.json5
export ZENOH_SESSION_CONFIG_URI=~/zenoh_client.json5
rviz2 -d imx-vslam-ros2-demo.rviz
```
An RViz2 layout is in the demo sources: `rviz2/imx-vslam-ros2-demo.rviz` in `imx-vslam-ros2-demo-2.0.tar.gz`, or `/opt/imx-vslam/share/imx_vslam_ros2_demo/rviz2/` with Option A. Copy it to the PC.

### Modes

| Mode | Launch file | Status on NavQ95 + D455 |
|---|---|---|
| RGB-D | `imx_rgbd_d455.py` | **Works.** The reference demo. |
| RGB-D + IMU | `imx_rgbd_d455_inertial.py` | **Does not start.** The node requests the D455 accelerometer and gyroscope streams and aborts with `rs2::error: Couldn't resolve requests`, because the motion streams are not available on this setup. |
| Stereo | `imx_stereo_camera.py` | **Needs an external image source.** Subscribes to `/cam0/image_raw` and `/cam1/image_raw` (EuRoC format) and starts no camera. Feed it, for example, with `ros2 bag play`. |

---

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| GPU test or `imx-vslam-selftest` fails, or `clGetPlatformIDs` / no OpenCL device | Your user is not in the `render` group (`id`), or `RUSTICL_ENABLE=panfrost` is not set. |
| First start looks hung for about a minute | OpenCL kernels are compiled on the first run. Wait. |
| `c++: fatal error: Killed signal terminated program cc1plus` during B.9 | Out of memory. Set `export JOBS=2` and rerun the `cmake --build` command. The build continues where it stopped. |
| `fatal error: iostream ... 'cout' is not a member of 'std'` in B.9 | The `sed` in B.5 was not applied. Rerun it. |
| `fatal error: fast_imx.h` / `cannot find -limx-mv` in B.9 | B.8 install step not done, or `PREFIX` not set in this terminal. Rerun B.1. |
| `Could not find a package configuration file provided by "g2o"` / `"DBoW3"` | `source /opt/ros/jazzy/setup.bash` was not run before `cmake`, or DBoW3 was not installed (B.7). |
| `Package 'imx_vslam_ros2_demo' not found` | `~/imx-vslam/setup.bash` not sourced in this terminal. |
| `ldd` shows `not found` for ROS 2 libraries | ROS 2 is not sourced. Source `~/imx-vslam/setup.bash` first. |
| `No RealSense devices were found!` | Camera not connected or not enumerated. Check `lsusb | grep 8086:0b5c` and the USB cable. |
| Nodes start but `ros2 topic list` is empty or the SLAM node gets no images | No Zenoh router is running. Start `ros2 run rmw_zenoh_cpp rmw_zenohd` first, or `sudo systemctl start imx-vslam-zenohd` with Option A. |
| PC sees topic names but no data | The PC Zenoh session is in peer mode. Use client mode (see RViz2 section). |
| PC sees nothing at all | TCP 7447 on the board is unreachable (routing, firewall), the router is not running, or the `rmw_zenoh_cpp` versions on board and PC differ. |
| `apt` wants to install or upgrade `ros-jazzy-rmw-zenoh-cpp` while installing the `.deb` | `install_ros2_env` was not run first. Run it, then install the `.deb` again, so Zenoh comes from the same ROS apt source as ROS 2 base. |

---

## Related documentation

- [Camera](../../platforms/mr-navq95/application-notes/camera/index.md)
- [ROS 2 Setup](../../platforms/mr-navq95/middleware/ros2/ros2-setup.md)
- [ROS 2 Multi-node](../../platforms/mr-navq95/middleware/ros2/ros2-multinode.md)

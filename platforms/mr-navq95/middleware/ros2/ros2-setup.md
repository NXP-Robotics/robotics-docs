


# ROS2 Setup on NavQ95

## Overview

This guide covers the full ROS2 setup sequence on a NavQ95 platform, from base installation through environment configuration and additional packages. Setup is organized into three steps:

| Step | Script | Purpose |
|------|--------|---------|
| 1 | `install_ros2_base` | ROS2 base installation |
| 2 | `install_ros2_env`  | Environment setup and RMW configuration |
| 3 | `install_ros2_pkgs` | NavQ95-specific ROS2 packages |

> **Note:** `imx-image-robotics` ships without ROS2 pre-installed. Installing ROS2 after deployment aligns with the upstream ROS2 installation model for Ubuntu-based systems.

---

## Prerequisites

- `imx-image-robotics` deployed and booted on the NavQ95.
- The platform must have internet access.

---

## Quick Install
> Note: Please execute the following sequence of steps to ensure full versions compatibility.

```bash
# Step 1 — ROS2 base installation
install_ros2_base

# Step 2 — Environment setup and RMW configuration
install_ros2_env

# Step 3 — NavQ95-specific ROS2 packages
install_ros2_pkgs
```

> Note: When using fixed mode (no `-l`), all three scripts draw packages from the same frozen snapshot that `install_ros2_base` selects for the pinned `ros-base` version. This ensures a consistent, coherent package sync across the whole ROS2 installation.
> - **Fixed mode (default):** packages are installed from the dated snapshot set by `install_ros2_base` (`snapshots.ros.org`).
> - **Latest mode (`-l`):** packages are installed from `packages.ros.org`; if the board's source is a dated snapshot, the script temporarily switches to `packages.ros.org` and restores it afterwards.

> **Warning — version mixing:** Only applies when `install_ros2_base` is run without `-l` (fixed mode). In that case, running `install_ros2_env` or `install_ros2_pkgs` with `-l` will pull packages from a different sync than `ros-base`, resulting in a mixed-sync installation, which may cause incompatibilities.

**Installed packages:**

The quick install guide makes sure that the scripts will deploy the NavQ95-validated fixed versions of the packages listed below. To check which fixed versions are deployed with a particular release, please refer to the specific [release notes](../../../../release-notes/nxp-robotics-sdk-release-notes.md).

- **ROS2 base**: `ros-jazzy-ros-base`
- **ROS2 environment**: `ros-jazzy-rmw-zenoh-cpp`
- **ROS2 packages**:
    - `ros-jazzy-demo-nodes-cpp`
    - `ros-jazzy-rosbag2`
    - `px4_msgs`

All three scripts support the following flags - run `<script_name> -h` for details:

```
<script_name> [-i] [-l] [-h]

  (no flags)  Non-interactive: run all steps unattended, installs from active ROS apt source
  -i          Interactive: prompt [Y/n] before each step
  -l          Latest: install latest upstream packages from packages.ros.org
  -h          Show this help and exit

Flags can be combined, e.g.: <script_name> -i -l
```

**Re-running after a failure** — the scripts are idempotent, safe to re-run after fixing the reported issue. Use `-i` to be prompted before each step:

```bash
<script_name> -i
# Answer [Y/n] before each step; press Enter to run, n to skip
```

---

## Installation — ROS2 Base

### Overview

`install_ros2_base` installs `ros-jazzy-ros-base` following the official ROS 2 Jazzy deb installation steps. It also installs `ros-dev-tools` and reports the active ROS2 distro, middleware, and installed package version.

### Option A: Automated

Run on the platform:

```bash
install_ros2_base
```
The script installs `ros-jazzy-ros-base` from the matching dated ROS snapshot (fixed mode default).

To install a specific build, override the fixed version before running:

```bash
export ROS_FIXED_VERSION=<version>
install_ros2_base
```

To install the latest upstream version instead, use the `-l` (latest) flag - it will ignore the pinned `ROS_FIXED_VERSION`:

```bash
install_ros2_base -l
```

**Expected output on success:**

```
ROS2 Jazzy base installer -- mode: non-interactive, version: fixed (<version>)

=== Step 1/7: Set locale (UTF-8) ===
...
=== Step 5/7: Install ros-jazzy-ros-base (fixed <version>, source -> snapshot) ===
Canceled hold on ros-jazzy-ros-base.
Selected snapshot: <snapshot-date>
SUCCESS: Installed ros-jazzy-ros-base=<version> from snapshot <snapshot-date>.
NOTE: The ROS apt source is now permanently set to snapshot <snapshot-date>.
      All future apt installs will use packages from this frozen sync.
...
=== Step 7/7: Report installation ===
ROS_DISTRO = jazzy
middleware name    : rmw_fastrtps_cpp
ros-jazzy-ros-base installed version: <version>

SUCCESS. All steps completed.
NOTE: ROS2 is not yet active in this shell. Run: source /opt/ros/jazzy/setup.bash
NOTE: ROS apt source is set to the snapshot chosen for <version>.
```

**On failure**, if a shell command exits with a non-zero status (e.g. apt update fails due to no network), the script exits immediately and prints:

```
ERROR: Installation aborted at line <N>. Fix the issue above and re-run the script.
Tip: use -i for step-by-step control (prompt before each step).
```

Fix the reported issue and re-run. The script is idempotent — safe to re-run. Use `-i` to step through and skip already-completed steps:

```bash
install_ros2_base -i
```

### Option B: Manual

Follow the official ROS 2 Jazzy installation guide:
https://docs.ros.org/en/jazzy/Installation/Ubuntu-Install-Debs.html

### Verification

After completing the base installation:

```bash
source /opt/ros/jazzy/setup.bash
printenv | grep ROS_DISTRO                          # -> ROS_DISTRO=jazzy
dpkg-query -W -f='${Version}\n' ros-jazzy-ros-base  # -> <version>
ros2 doctor --report | grep -i "middleware name"    # -> rmw_fastrtps_cpp (default)
```

---

## Installation — ROS2 Environment

### Overview

`install_ros2_env` configures the ROS2 Jazzy environment for the NavQ95 by:

1. Installing `ros-jazzy-rmw-zenoh-cpp` (Zenoh RMW middleware).
2. Generating a persistent ROS2 environment config file (`~/.ros2rc`) that sources ROS2 Jazzy and sets `RMW_IMPLEMENTATION=rmw_zenoh_cpp`.
3. Reporting the installed versions and active configuration.

No version pin is applied to `ros-jazzy-rmw-zenoh-cpp` in fixed mode — Zenoh is drawn from the same frozen snapshot as `ros-base`, guaranteeing a consistent sync without an explicit pin.

> **Prerequisite:** ROS2 base must be installed first (`install_ros2_base`).

### Option A: Automated

Run on the platform:

```bash
install_ros2_env
```
The script installs `ros-jazzy-rmw-zenoh-cpp` from the board's active ROS apt source (the snapshot set by `install_ros2_base`).

To install the latest upstream version instead, use the `-l` flag:

```bash
install_ros2_env -l
```

The generated `~/.ros2rc` file activates ROS2 Jazzy and selects the Zenoh RMW:

```bash
# Activate ROS2 Jazzy
source /opt/ros/jazzy/setup.bash

# Use Zenoh as the RMW implementation
export RMW_IMPLEMENTATION=rmw_zenoh_cpp
```

To change the output path, override `ROS2RC_PATH` before running:

```bash
export ROS2RC_PATH=/custom/path/ros2rc
install_ros2_env
```

**Expected output on success:**

```
ROS2 Jazzy env configurator -- mode: non-interactive, version: from active ROS apt source

=== Step 1/3: Install ros-jazzy-rmw-zenoh-cpp (from active ROS apt source) ===
...

=== Step 2/3: Generate ros2rc environment config ===
Generating /home/<user>/.ros2rc ...
ros2rc written to /home/<user>/.ros2rc

=== Step 3/3: Report installation ===
ROS_DISTRO            = jazzy
RMW_IMPLEMENTATION    = rmw_zenoh_cpp
ros-jazzy-rmw-zenoh-cpp installed version: <version>
ros2rc path           = /home/<user>/.ros2rc

SUCCESS. All steps completed.
To activate the ROS2 Zenoh environment, run:
  source /home/<user>/.ros2rc

To activate automatically on every login, add it to your shell startup script:
  echo "source /home/<user>/.ros2rc" >> ~/.bashrc
```

**On failure**, the script exits immediately and prints:

```
ERROR: Installation aborted at line <N>. Fix the issue above and re-run the script.
Tip: use -i for step-by-step control (prompt before each step).
```

Fix the reported issue and re-run. The script is idempotent — safe to re-run. Use `-i` to step through and skip already-completed steps:

```bash
install_ros2_env -i
```

### Option B: Manual

Install the Zenoh RMW package manually:

```bash
sudo apt update
sudo apt install ros-jazzy-rmw-zenoh-cpp
```

Then create `~/.ros2rc`:

```bash
cat > ~/.ros2rc <<'EOF'
# ros2rc -- NavQ95 ROS2 environment configuration
source /opt/ros/jazzy/setup.bash
export RMW_IMPLEMENTATION=rmw_zenoh_cpp
EOF
chmod 644 ~/.ros2rc
```

### Verification

After completing the environment setup:

```bash
source ~/.ros2rc
printenv | grep RMW_IMPLEMENTATION                              # -> RMW_IMPLEMENTATION=rmw_zenoh_cpp
dpkg-query -W -f='${Version}\n' ros-jazzy-rmw-zenoh-cpp        # -> <version>
```

---

## Installation — ROS2 Packages

### Overview

`install_ros2_pkgs` installs a set of NavQ95-specific ROS2 packages on top of the ROS2 base and environment setup.

Packages installed:

```
ros-jazzy-demo-nodes-cpp         # demo nodes (talker/listener)
ros-jazzy-rosbag2                # record and play back topics
px4_msgs                         # PX4 uORB message definitions
```

> **Prerequisite:** ROS2 base must be installed first (`install_ros2_base`). Some packages may also require the ROS2 environment setup (`install_ros2_env`).

> **Note — `px4_msgs` build scope:** `px4_msgs` is built from source on the board. By default, only the message definitions required by the T1 usecase (`DistanceSensor.msg` and `Sensor*.msg`) are compiled, instead of the full set of 200+ messages. This reduces build time by roughly 90%, down to about 3 minutes (versus 30-60 minutes for the full set). Use the `--all-px4-msgs` flag to build every message definition instead.

### Install

Run on the platform:

```bash
install_ros2_pkgs
```

Apt packages are installed from the board's active ROS apt source. To install the latest upstream versions instead (and clone the latest `px4_msgs` branch), use the `-l` flag:

```bash
install_ros2_pkgs -l
```

To build `px4_msgs` with every message definition (instead of only the T1-required subset), use the `--all-px4-msgs` flag:

```bash
install_ros2_pkgs --all-px4-msgs
```

By default all packages are installed; pass package names to install only a subset. Examples:

```bash
install_ros2_pkgs                          # install all packages
install_ros2_pkgs ros-jazzy-rosbag2        # install only the named package
install_ros2_pkgs -i                       # prompt before each package
install_ros2_pkgs -i -l px4_msgs           # flags and packages combine
install_ros2_pkgs --all-px4-msgs           # build all px4_msgs messages
```

Run `install_ros2_pkgs -h` to see the available packages and usage.

On success, the script prints each package it installed, a version report, and any post-install usage tips, ending with a `SUCCESS` line:

```
ROS2 Jazzy package installer -- mode: <mode>, version: <version-mode>

=== Install <package-name> (<version-mode>) ===
...

=== Report installation ===
<package-name> installed version: <version>

SUCCESS. All packages completed.

=== Usage: <package-name> ===
<post-install usage tips>
```

On failure it aborts immediately and prints the failing step. Fix the reported issue and re-run — the script is idempotent. Use `-i` to be prompted before each package:

```bash
install_ros2_pkgs -i
```

### Verification

Confirm each package is installed at the expected version:

```bash
dpkg-query -W -f='${Version}\n' <package-name>
```

For a functional check, follow the usage tips printed by the script at the end of the installation.

---

## Version History

| Version | Description |
|---------|-------------|
| v9 | All scripts: install packages from active ROS apt source (snapshot selected by `install_ros2_base`); fixed mode pins apt source to matching snapshot<br>`install_ros2_env`: replace `ZENOH_FIXED_VERSION` with `RMW_ZENOH_PKG` override |
| v8 | `install_ros2_base`, `install_ros2_env`, `install_ros2_pkgs`: restore fixed-version pinning and `-l` flag<br>|
| v7 | `install_ros2_base`: remove fixed-version and `apt-mark hold`; script installs latest version<br>`install_ros2_env`, `install_ros2_pkgs`: add note to use `-l` flag as fixed versions are no longer available for installation |
| v6 | `install_ros2_pkgs`: `px4_msgs` now builds only T1-required messages (`DistanceSensor`, `Sensor*`) by default. Add `--all-px4-msgs` flag to build all messages |
| v5 | `install_ros2_base`: add early version conflict check; `apt-mark hold` only applied in fixed-version mode |
| v4 | `install_ros2_pkgs`: NavQ95-specific ROS2 packages (available) |
| v3 | `install_ros2_base`: add Overview section |
| v2 | `install_ros2_env`: environment setup and Zenoh RMW configuration (available) |
| v1 | Doc restructure (platform terminology, quick install)<br>`install_ros2_base`: add `-l` (latest) and `-h` flags |
| v0 | Initial release — `install_ros2_base` (base ROS2 installation) |

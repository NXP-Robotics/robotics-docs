# ZROS Publish/Subscribe on the MR-MCXN-T1

ZROS is a small publish/subscribe framework for Zephyr RTOS from the
[CogniPilot](https://github.com/CogniPilot/zros) project, released under the
Apache-2.0 license. The MR-MCXN-T1 node applications use it to pass sensor data
between Zephyr threads inside the MCU. The `zenoh_px4` bridge then sends
selected ZROS topics over zenoh-pico to PX4 or ROS 2.

This application note describes the ZROS concepts and API, the two topic
backends, the `zros` shell commands, and how ZROS topics leave the MCU. For
the network setup and the node applications, see
[Zenoh_PX4 Communication on the MR-MCXN-T1](../zenoh/overview/index.md).

## Concepts

ZROS uses the ROS object model, expressed in C:

- A topic holds the latest sample of one message type. The message type is a
  plain C structure chosen by the application.
- A node groups the publishers and subscribers of one software component.
- A publisher writes samples to a topic. A subscriber reads them.
- The broker keeps a list of all nodes and topics, so that tools such as the
  shell can list them at runtime.

The design is aimed at microcontrollers:

- All topics, nodes, publishers, and subscribers are allocated statically.
  ZROS does not allocate memory after initialization.
- ZROS uses Zephyr kernel objects (mutexes, semaphores, events) and runs in
  the application threads. It has no thread or scheduler of its own.
- A topic stores one sample. Publishing copies the sample into the topic, and
  reading copies it out. There is no message queue.

## API

The API is declared in the `zros/` headers of the ZROS module:

| Function or macro | Purpose |
|---|---|
| `ZROS_TOPIC_DEFINE(name, type)` | Define a topic with the mutex backend |
| `ZROS_TOPIC_DEFINE_SINGLE_PUBLISHER(name, type)` | Define a topic with the single-publisher backend |
| `ZROS_TOPIC_DECLARE(name, type)` | Declare a topic defined in another file |
| `zros_broker_add_topic(&topic_name)` | Register a topic with the broker |
| `zros_node_init(&node, "name")` | Initialize a node |
| `zros_pub_init(&pub, &node, &topic, &msg)` | Create a publisher that publishes from `msg` |
| `zros_pub_update(&pub)` | Publish the current content of `msg` |
| `zros_sub_init(&sub, &node, &topic, &msg, rate_limit_hz)` | Create a subscriber that reads into `msg` |
| `zros_sub_update_available(&sub)` | Check whether a new sample is available |
| `zros_sub_update(&sub)` | Copy the latest sample into `msg` |
| `zros_sub_wait(&sub, timeout)` | Wait for a new sample |
| `zros_sub_wait_many(subs, count, timeout)` | Wait for a new sample on any of several subscribers |

A minimal publisher and subscriber:

```c
#include <zros/zros_broker.h>
#include <zros/zros_node.h>
#include <zros/zros_pub.h>
#include <zros/zros_sub.h>
#include <zros/zros_topic.h>

struct imu_sample {
    float accel[3];
    float gyro[3];
};

ZROS_TOPIC_DEFINE(imu, struct imu_sample);

/* Producer thread */
static struct zros_node prod_node;
static struct zros_pub imu_pub;
static struct imu_sample imu_out;

void producer(void)
{
    zros_broker_add_topic(&topic_imu);
    zros_node_init(&prod_node, "producer");
    zros_pub_init(&imu_pub, &prod_node, &topic_imu, &imu_out);
    while (true) {
        /* fill imu_out from the sensor */
        zros_pub_update(&imu_pub);
        k_msleep(10);
    }
}

/* Consumer thread */
static struct zros_node cons_node;
static struct zros_sub imu_sub;
static struct imu_sample imu_in;

void consumer(void)
{
    zros_node_init(&cons_node, "consumer");
    zros_sub_init(&imu_sub, &cons_node, &topic_imu, &imu_in, 50.0);
    while (true) {
        if (zros_sub_wait(&imu_sub, K_MSEC(100)) == 0) {
            zros_sub_update(&imu_sub);
            /* use imu_in */
        }
    }
}
```

The last argument of `zros_sub_init()` limits the rate at which the
subscriber reports new samples, in Hz. A slow consumer can subscribe to a
fast topic without being woken up for every sample. A value of 0 or less
disables the limit.

## Topic backends

The backend is selected per topic, when the topic is defined.

| | Mutex backend | Single-publisher backend |
|---|---|---|
| Macro | `ZROS_TOPIC_DEFINE` or `ZROS_TOPIC_DEFINE_MUTEX` | `ZROS_TOPIC_DEFINE_SINGLE_PUBLISHER` |
| Publishers | Any number | One. Adding a second publisher fails with `-EALREADY` |
| Storage | One sample buffer | Two sample buffers |
| Write | Takes a write lock, then waits until no reader holds the buffer | Writes into the free buffer and switches buffers with atomic operations; the writer never waits for readers |
| Read | Shares the buffer with up to six concurrent readers | Reads without locks and retries if a write happened during the read |
| Lock timeout | 1 ms | No locks |
| Typical use | Status and telemetry topics written by several components | High-rate sensor or estimator topics with one producer |

## Shell commands

The node applications include `zros` shell commands on the Zephyr console
(LPUART1, 115200 baud):

| Command | Result |
|---|---|
| `zros node list` | Lists all nodes registered with the broker |
| `zros topic list` | Lists all topics |
| `zros topic info <topic>` | Lists the publishers and subscribers of a topic |
| `zros topic echo <topic>` | Prints the topic samples, at up to 10 Hz, until a key is pressed |
| `zros topic hz <topic>` | Measures the publish rate of a topic over up to 5 s |

Topic names can be completed with the Tab key. The commands run in a
separate low-priority work queue, so printing does not delay the sensor and
network threads.

These shell commands and the message printers are part of the MR-MCXN-T1
node application sources (`drivers/synapse/topic`), not of the ZROS core
library.

## Sending ZROS topics off the MCU

ZROS stops at the MCU boundary. To make sensor data available to PX4 or
ROS 2, the node applications use the `zenoh_px4` bridge:

1. A sensor driver publishes samples on a ZROS topic, for example
   `optical_flow_raw`, `argus`, `imu0`, `nav_sat_fix`, or `uwb`.
2. The bridge subscribes to these topics, converts each sample to the
   matching PX4 message (`px4_msgs`, for example `SensorOpticalFlow`) and
   frame convention, and encodes it with Micro-CDR.
3. zenoh-pico publishes the encoded sample on the PX4 key, for example
   `0/fmu/in/sensor_optical_flow/...`. PX4, or `rmw_zenoh` on a ROS 2
   host, receives it as a normal topic.

The sensor drivers only publish to ZROS. They do not depend on the network,
the message encoding, or the receiver. Each bridged topic and its rate are
selected with `CONFIG_SYNAPSE_ZENOH_PX4_*` Kconfig options.

The ZROS message payload is a plain C structure, so its layout is known at
build time. An application can use a fixed-layout serialization format such
as FlatBuffers structs as the topic type, so that drivers fill the topic
buffer directly and the data can be forwarded without an extra encoding
step. The node applications delivered with this release use plain C
structures and Micro-CDR encoding.

## Comparison with other MCU messaging options

| | ZROS | Zephyr zbus | micro-ROS |
|---|---|---|---|
| Programming model | ROS-style nodes, topics, publishers, subscribers | Channels, observers, and listeners | ROS 2 client library (rclc) |
| Memory | Static allocation | Static allocation | Uses the rclc and XRCE-DDS client stacks |
| Off-board transport | zenoh-pico, through a bridge, no extra agent | Application specific | XRCE-DDS, needs an agent on a host |
| Publisher blocking | Single-publisher backend never waits for readers | Listener callbacks run in the publisher context | Not applicable |

## Abbreviations

| Acronym | Description |
|---|---|
| CDR | Common Data Representation |
| RTOS | Real-time operating system |
| XRCE-DDS | DDS for eXtremely Resource Constrained Environments |
| ZROS | Zephyr publish/subscribe framework from CogniPilot |

## References

- [ZROS source code (CogniPilot)](https://github.com/CogniPilot/zros)
- [zenoh-pico](https://github.com/eclipse-zenoh/zenoh-pico)
- [Micro-CDR (eProsima)](https://github.com/eProsima/Micro-CDR)
- [Zephyr zbus documentation](https://docs.zephyrproject.org/latest/services/zbus/index.html)
- [micro-ROS](https://micro.ros.org/)

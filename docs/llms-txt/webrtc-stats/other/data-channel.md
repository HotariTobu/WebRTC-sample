# RTCDataChannelStats

Statistics for RTCDataChannel objects, providing metrics about data transmission over SCTP.

## Dictionary Definition

```webidl
dictionary RTCDataChannelStats : RTCStats {
  DOMString label;
  DOMString protocol;
  long dataChannelIdentifier;
  RTCDataChannelState state;
  unsigned long messagesSent;
  unsigned long long bytesSent;
  unsigned long messagesReceived;
  unsigned long long bytesReceived;
};
```

## Members

### label
**Type:** DOMString

The label assigned to the data channel when it was created. This is a human-readable identifier chosen by the application.

Example: `"chat"`, `"file-transfer"`, `"game-state"`

### protocol
**Type:** DOMString

The protocol name for this data channel, as specified during creation. This is an application-defined string used to indicate the protocol or format of messages.

Example: `"json"`, `"protobuf"`, `""` (empty string for no protocol)

### dataChannelIdentifier
**Type:** long

The SCTP stream identifier (ID) used by this data channel. This is the actual protocol-level identifier, ranging from 0 to 65535.

Note: This may differ from the application-level label and is negotiated during data channel establishment.

### state
**Type:** RTCDataChannelState enum

Current state of the data channel:

- **`"connecting"`** - Initial state, channel is being established
- **`"open"`** - Channel is open and ready for data transfer
- **`"closing"`** - Close initiated, waiting for completion
- **`"closed"`** - Channel closed, no longer usable

### Message Counters

#### messagesSent
**Type:** unsigned long

Total number of messages sent through this data channel. Each `send()` call counts as one message, regardless of message size.

#### messagesReceived
**Type:** unsigned long

Total number of messages received through this data channel.

### Byte Counters

#### bytesSent
**Type:** unsigned long long

Total number of bytes sent through this data channel. This represents the payload size of all messages.

#### bytesReceived
**Type:** unsigned long long

Total number of bytes received through this data channel.

## Inheritance

Inherits from RTCStats, which provides:
- `timestamp` - DOMHighResTimeStamp when statistics were sampled
- `type` - RTCStatsType enumeration value ("data-channel")
- `id` - Unique identifier for this stats object

## Usage Examples

### Monitor Data Channel Activity

```javascript
if (stats.type === 'data-channel') {
  console.log(`Data Channel: ${stats.label}`);
  console.log(`  State: ${stats.state}`);
  console.log(`  Protocol: ${stats.protocol || 'none'}`);
  console.log(`  Stream ID: ${stats.dataChannelIdentifier}`);
  console.log(`  Messages sent: ${stats.messagesSent}`);
  console.log(`  Messages received: ${stats.messagesReceived}`);
  console.log(`  Bytes sent: ${(stats.bytesSent / 1024).toFixed(2)} KB`);
  console.log(`  Bytes received: ${(stats.bytesReceived / 1024).toFixed(2)} KB`);
}
```

### Calculate Message Rates

```javascript
const interval = (now.timestamp - baseline.timestamp) / 1000; // seconds
const messagesSent = now.messagesSent - baseline.messagesSent;
const messagesReceived = now.messagesReceived - baseline.messagesReceived;

const sendRate = messagesSent / interval;
const receiveRate = messagesReceived / interval;

console.log(`Message rate - Send: ${sendRate.toFixed(1)}/s, Receive: ${receiveRate.toFixed(1)}/s`);
```

### Calculate Data Rates

```javascript
const interval = (now.timestamp - baseline.timestamp) / 1000; // seconds
const bytesSent = now.bytesSent - baseline.bytesSent;
const bytesReceived = now.bytesReceived - baseline.bytesReceived;

const sendBitrate = (bytesSent * 8) / interval;
const receiveBitrate = (bytesReceived * 8) / interval;

console.log(`Data rate - Send: ${(sendBitrate / 1000).toFixed(2)} Kbps`);
console.log(`Data rate - Receive: ${(receiveBitrate / 1000).toFixed(2)} Kbps`);
```

### Calculate Average Message Size

```javascript
if (stats.messagesSent > 0) {
  const avgSentSize = stats.bytesSent / stats.messagesSent;
  console.log(`Average sent message size: ${avgSentSize.toFixed(0)} bytes`);
}

if (stats.messagesReceived > 0) {
  const avgReceivedSize = stats.bytesReceived / stats.messagesReceived;
  console.log(`Average received message size: ${avgReceivedSize.toFixed(0)} bytes`);
}
```

### Monitor Channel Health

```javascript
function assessDataChannelHealth(stats) {
  if (stats.type !== 'data-channel') return;

  const health = {
    state: stats.state,
    issues: []
  };

  if (stats.state !== 'open') {
    health.issues.push(`Channel not open: ${stats.state}`);
  }

  // Check for transmission imbalance
  const sentToReceivedRatio = stats.messagesSent / (stats.messagesReceived || 1);
  if (sentToReceivedRatio > 100 || sentToReceivedRatio < 0.01) {
    health.issues.push('Highly asymmetric message flow');
  }

  // Check for very large messages
  if (stats.messagesSent > 0) {
    const avgSize = stats.bytesSent / stats.messagesSent;
    if (avgSize > 256000) { // 256 KB
      health.issues.push('Large average message size may cause delays');
    }
  }

  return health;
}

const health = assessDataChannelHealth(stats);
if (health.issues.length > 0) {
  console.warn('Data channel issues:', health.issues);
}
```

### List All Data Channels

```javascript
function listDataChannels(statsReport) {
  const channels = [];

  statsReport.forEach(stats => {
    if (stats.type === 'data-channel') {
      channels.push({
        label: stats.label,
        state: stats.state,
        id: stats.dataChannelIdentifier,
        sent: stats.messagesSent,
        received: stats.messagesReceived
      });
    }
  });

  // Sort by activity (messages sent)
  channels.sort((a, b) => b.sent - a.sent);

  console.log('Data Channels:');
  channels.forEach((ch, index) => {
    console.log(`  ${index + 1}. "${ch.label}" (ID ${ch.id}) - ${ch.state}`);
    console.log(`     Sent: ${ch.sent}, Received: ${ch.received}`);
  });

  return channels;
}
```

### Track Data Channel Lifecycle

```javascript
// Store previous state
if (!channelStates) channelStates = new Map();

if (stats.type === 'data-channel') {
  const prevState = channelStates.get(stats.id);

  if (prevState && prevState !== stats.state) {
    console.log(`Data channel "${stats.label}" state changed: ${prevState} → ${stats.state}`);

    if (stats.state === 'open') {
      console.log('Data channel ready for use');
    } else if (stats.state === 'closed') {
      console.log('Data channel closed');
      channelStates.delete(stats.id);
    }
  }

  if (stats.state !== 'closed') {
    channelStates.set(stats.id, stats.state);
  }
}
```

### Detect Stalled Channels

```javascript
function detectStalledChannel(now, baseline) {
  if (now.type !== 'data-channel' || now.state !== 'open') {
    return false;
  }

  const timeDelta = (now.timestamp - baseline.timestamp) / 1000; // seconds

  if (timeDelta < 5) return false; // Too short to judge

  const messagesSentDelta = now.messagesSent - baseline.messagesSent;
  const messagesReceivedDelta = now.messagesReceived - baseline.messagesReceived;

  if (messagesSentDelta === 0 && messagesReceivedDelta === 0) {
    console.warn(`Data channel "${now.label}" appears stalled (no activity for ${timeDelta.toFixed(1)}s)`);
    return true;
  }

  return false;
}
```

### Compare Channel Usage

```javascript
function compareDataChannels(statsReport) {
  const channelStats = [];

  statsReport.forEach(stats => {
    if (stats.type === 'data-channel' && stats.state === 'open') {
      channelStats.push({
        label: stats.label,
        totalBytes: stats.bytesSent + stats.bytesReceived,
        totalMessages: stats.messagesSent + stats.messagesReceived
      });
    }
  });

  channelStats.sort((a, b) => b.totalBytes - a.totalBytes);

  console.log('Data Channel Usage:');
  channelStats.forEach((ch, index) => {
    const mb = (ch.totalBytes / 1024 / 1024).toFixed(2);
    console.log(`  ${index + 1}. ${ch.label}: ${mb} MB (${ch.totalMessages} messages)`);
  });
}
```

## Relationship to Other Stats

RTCDataChannelStats are part of RTCPeerConnectionStats but don't directly reference other stats objects. They operate independently over the same transport as RTP streams.

To correlate data channel activity with connection health:

```javascript
// Get transport stats for the connection
const transport = statsReport.get(transportId);

// Get data channel stats
const dataChannel = statsReport.get(dataChannelId);

console.log('Connection Overview:');
console.log(`  Transport state: ICE ${transport.iceState}, DTLS ${transport.dtlsState}`);
console.log(`  Data channel "${dataChannel.label}": ${dataChannel.state}`);
```

## RTCPeerConnectionStats Integration

Data channels are tracked at the peer connection level via RTCPeerConnectionStats:

```javascript
if (stats.type === 'peer-connection') {
  console.log(`Data channels opened: ${stats.dataChannelsOpened}`);
  console.log(`Data channels closed: ${stats.dataChannelsClosed}`);
  console.log(`Currently open: ${stats.dataChannelsOpened - stats.dataChannelsClosed}`);
}
```

## Common Use Cases

### Chat Application
- **label**: "chat"
- **Typical traffic**: Small messages (< 1 KB), bidirectional
- **Monitor**: Message rate, latency

### File Transfer
- **label**: "file-transfer"
- **Typical traffic**: Large messages or chunked data, high throughput
- **Monitor**: Byte rate, completion progress

### Game State Sync
- **label**: "game-state"
- **Typical traffic**: Frequent small updates, real-time
- **Monitor**: Message rate, average latency

### Telemetry
- **label**: "telemetry"
- **Typical traffic**: Periodic metrics, one-directional
- **Monitor**: Message count, state stability

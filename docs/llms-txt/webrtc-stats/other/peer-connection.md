# RTCPeerConnectionStats

High-level statistics for the RTCPeerConnection object itself.

## Dictionary Definition

```webidl
dictionary RTCPeerConnectionStats : RTCStats {
  unsigned long dataChannelsOpened;
  unsigned long dataChannelsClosed;
};
```

## Members

### dataChannelsOpened
**Type:** unsigned long

Cumulative count of RTCDataChannel objects that have been opened on this RTCPeerConnection throughout its lifetime.

This counter increments when:
- A data channel is created locally via `createDataChannel()`
- A data channel is received from the remote peer and enters the "open" state

The counter never decrements, even after channels close.

### dataChannelsClosed
**Type:** unsigned long

Cumulative count of RTCDataChannel objects that have been closed on this RTCPeerConnection.

This counter increments when a data channel transitions to the "closed" state.

## Inheritance

Inherits from RTCStats, which provides:
- `timestamp` - DOMHighResTimeStamp when statistics were sampled
- `type` - RTCStatsType enumeration value ("peer-connection")
- `id` - Unique identifier for this stats object

## Derived Metrics

### Currently Open Data Channels

```javascript
const currentlyOpen = stats.dataChannelsOpened - stats.dataChannelsClosed;
console.log(`Data channels currently open: ${currentlyOpen}`);
```

### Data Channel Churn Rate

```javascript
const interval = (now.timestamp - baseline.timestamp) / 1000; // seconds
const opened = now.dataChannelsOpened - baseline.dataChannelsOpened;
const closed = now.dataChannelsClosed - baseline.dataChannelsClosed;

console.log(`Data channel activity over ${interval.toFixed(1)}s:`);
console.log(`  Opened: ${opened}`);
console.log(`  Closed: ${closed}`);

if (closed > opened && currentlyOpen < 5) {
  console.warn('Data channels closing faster than opening');
}
```

## Usage Examples

### Monitor Peer Connection Health

```javascript
if (stats.type === 'peer-connection') {
  const currentlyOpen = stats.dataChannelsOpened - stats.dataChannelsClosed;

  console.log('RTCPeerConnection Statistics:');
  console.log(`  Total data channels opened: ${stats.dataChannelsOpened}`);
  console.log(`  Total data channels closed: ${stats.dataChannelsClosed}`);
  console.log(`  Currently open: ${currentlyOpen}`);

  if (stats.dataChannelsOpened === 0) {
    console.log('  No data channels have been used');
  }
}
```

### Detect Data Channel Leaks

```javascript
function detectDataChannelLeak(stats, expectedMax) {
  const currentlyOpen = stats.dataChannelsOpened - stats.dataChannelsClosed;

  if (currentlyOpen > expectedMax) {
    console.warn(`Potential data channel leak: ${currentlyOpen} channels open (expected max: ${expectedMax})`);
    return true;
  }

  return false;
}

// Example: Application should never have more than 10 channels
if (detectDataChannelLeak(stats, 10)) {
  console.error('Too many data channels - possible resource leak');
}
```

### Track Data Channel Lifecycle

```javascript
// Track changes over time
if (baseline && baseline.type === 'peer-connection') {
  const newOpened = stats.dataChannelsOpened - baseline.dataChannelsOpened;
  const newClosed = stats.dataChannelsClosed - baseline.dataChannelsClosed;

  if (newOpened > 0) {
    console.log(`${newOpened} new data channel(s) opened`);
  }

  if (newClosed > 0) {
    console.log(`${newClosed} data channel(s) closed`);
  }

  if (newOpened === 0 && newClosed === 0) {
    console.log('Data channel state stable');
  }
}
```

### Validate Expected State

```javascript
function validatePeerConnectionState(stats, expected) {
  const currentlyOpen = stats.dataChannelsOpened - stats.dataChannelsClosed;

  const validation = {
    valid: true,
    issues: []
  };

  if (expected.minChannels !== undefined && currentlyOpen < expected.minChannels) {
    validation.valid = false;
    validation.issues.push(`Too few channels: ${currentlyOpen} < ${expected.minChannels}`);
  }

  if (expected.maxChannels !== undefined && currentlyOpen > expected.maxChannels) {
    validation.valid = false;
    validation.issues.push(`Too many channels: ${currentlyOpen} > ${expected.maxChannels}`);
  }

  if (expected.totalOpened !== undefined && stats.dataChannelsOpened !== expected.totalOpened) {
    validation.valid = false;
    validation.issues.push(`Unexpected total opened: ${stats.dataChannelsOpened} != ${expected.totalOpened}`);
  }

  return validation;
}

// Example usage
const validation = validatePeerConnectionState(stats, {
  minChannels: 1,  // Should have at least 1 channel
  maxChannels: 5   // Should not exceed 5 channels
});

if (!validation.valid) {
  console.error('Peer connection state validation failed:', validation.issues);
}
```

### Aggregate with Individual Channel Stats

```javascript
function aggregatePeerConnectionStats(statsReport) {
  let pcStats = null;
  const channels = [];

  statsReport.forEach(stats => {
    if (stats.type === 'peer-connection') {
      pcStats = stats;
    } else if (stats.type === 'data-channel') {
      channels.push(stats);
    }
  });

  if (!pcStats) {
    console.warn('No peer connection stats found');
    return;
  }

  const currentlyOpen = pcStats.dataChannelsOpened - pcStats.dataChannelsClosed;
  const openChannels = channels.filter(ch => ch.state === 'open').length;

  console.log('Peer Connection Overview:');
  console.log(`  Lifetime channels opened: ${pcStats.dataChannelsOpened}`);
  console.log(`  Lifetime channels closed: ${pcStats.dataChannelsClosed}`);
  console.log(`  Calculated currently open: ${currentlyOpen}`);
  console.log(`  Actual open channels found: ${openChannels}`);

  if (currentlyOpen !== openChannels) {
    console.warn(`Mismatch: calculated (${currentlyOpen}) vs actual (${openChannels})`);
  }

  // Show details of open channels
  console.log('Open channels:');
  channels
    .filter(ch => ch.state === 'open')
    .forEach(ch => {
      console.log(`  - ${ch.label} (ID ${ch.dataChannelIdentifier}): ` +
                  `${ch.messagesSent} sent, ${ch.messagesReceived} received`);
    });
}
```

### Historical Tracking

```javascript
class PeerConnectionTracker {
  constructor() {
    this.history = [];
  }

  record(stats) {
    if (stats.type !== 'peer-connection') return;

    this.history.push({
      timestamp: stats.timestamp,
      opened: stats.dataChannelsOpened,
      closed: stats.dataChannelsClosed,
      active: stats.dataChannelsOpened - stats.dataChannelsClosed
    });

    // Keep last 100 samples
    if (this.history.length > 100) {
      this.history.shift();
    }
  }

  getMaxConcurrentChannels() {
    return Math.max(...this.history.map(h => h.active));
  }

  getAverageConcurrentChannels() {
    const sum = this.history.reduce((acc, h) => acc + h.active, 0);
    return sum / this.history.length;
  }

  getTotalChannelTurnover() {
    if (this.history.length < 2) return 0;

    const first = this.history[0];
    const last = this.history[this.history.length - 1];

    return {
      opened: last.opened - first.opened,
      closed: last.closed - first.closed
    };
  }
}

// Usage
const tracker = new PeerConnectionTracker();

setInterval(() => {
  pc.getStats().then(statsReport => {
    statsReport.forEach(stats => {
      if (stats.type === 'peer-connection') {
        tracker.record(stats);

        console.log(`Max concurrent channels: ${tracker.getMaxConcurrentChannels()}`);
        console.log(`Avg concurrent channels: ${tracker.getAverageConcurrentChannels().toFixed(1)}`);
      }
    });
  });
}, 5000);
```

## Limitations

RTCPeerConnectionStats provides only high-level counters. For detailed per-channel metrics, you must:

1. Iterate through individual RTCDataChannelStats objects
2. Maintain application-level tracking of channel creation/closure
3. Correlate channel IDs with business logic

## Relationship to Other Stats

RTCPeerConnectionStats is a top-level container that summarizes data channel activity. It relates to:

- **RTCDataChannelStats**: Individual channel metrics
  - RTCPeerConnectionStats provides aggregate counts
  - RTCDataChannelStats provides per-channel details

Unlike other stats dictionaries, RTCPeerConnectionStats does not have `id` references to other stats objects. It exists as a standalone summary.

## Typical Values

### Simple Application (1-2 data channels)
```javascript
{
  dataChannelsOpened: 2,
  dataChannelsClosed: 0
}
// Currently open: 2
```

### Long-Running Application with Channel Reuse
```javascript
{
  dataChannelsOpened: 145,
  dataChannelsClosed: 140
}
// Currently open: 5
```

### No Data Channel Usage
```javascript
{
  dataChannelsOpened: 0,
  dataChannelsClosed: 0
}
// Currently open: 0
```

### Application with Channel Leak
```javascript
{
  dataChannelsOpened: 500,
  dataChannelsClosed: 10
}
// Currently open: 490 (PROBLEM!)
```

## Use Cases

1. **Resource Monitoring**: Track if channels are being properly closed
2. **Debugging**: Detect channel leaks or unexpected creation patterns
3. **Telemetry**: Report aggregate data channel usage over time
4. **Capacity Planning**: Understand peak concurrent channel usage
5. **Health Checks**: Ensure expected number of channels are active

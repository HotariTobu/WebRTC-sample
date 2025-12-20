# Lifetime and Caching Guidelines

Understanding when statistics objects are created, updated, and deleted is crucial for proper implementation and usage.

## Monitored Object Lifetime

Stats objects reflect underlying "monitored objects" - internal implementation objects that maintain statistical data.

### Creation

Monitored objects are created when:

#### RTP Streams
- An RTCRtpSender is added to the connection
- An RTCRtpReceiver is created from remote offer/answer
- A new SSRC is detected in received RTP packets
- Simulcast layers are activated

#### ICE Candidates
- Local candidates are gathered
- Remote candidates are received in SDP
- Peer reflexive candidates are discovered during connectivity checks

#### Data Channels
- A data channel is created locally via `createDataChannel()`
- A data channel is received from the remote peer

#### Transport Objects
- A DTLS transport is created for the connection
- ICE candidate pairs are formed

### Deletion

Monitored objects are deleted when:

#### RTP Streams - Deleted When:

1. **Sender/Receiver is removed** via `removeTrack()` or renegotiation
   ```javascript
   pc.removeTrack(sender);
   // Corresponding outbound-rtp stats will disappear
   ```

2. **SSRC changes** due to renegotiation or track replacement
   ```javascript
   sender.replaceTrack(newTrack);
   // May create new stats object if SSRC changes
   ```

3. **Simulcast layer drops** when encoder stops sending a layer
   - Each simulcast layer has separate stats
   - Inactive layers are eventually deleted

4. **Transceiver direction becomes "stopped"**
   ```javascript
   transceiver.stop();
   // All associated RTP stats deleted
   ```

#### Important: NOT deleted when:

- Transceiver direction becomes "inactive"
  ```javascript
  transceiver.direction = 'inactive';
  // Stats object remains but stops updating
  ```

- Encoding parameters are disabled
  ```javascript
  sender.parameters.encodings[0].active = false;
  // Stats remain, just no new data sent
  ```

- Temporary network interruption occurs

#### ICE Candidates - Deleted When:

- ICE restart occurs
- Connection closes
- Candidate becomes permanently failed

#### Data Channels - Deleted When:

- Data channel transitions to "closed" state
- Connection closes

#### Transport Objects - Deleted When:

- RTCPeerConnection closes
- Transport is explicitly closed

### Example: Tracking Object Lifetime

```javascript
class StatsTracker {
  constructor() {
    this.knownIds = new Set();
  }

  async update(pc) {
    const stats = await pc.getStats();
    const currentIds = new Set();

    stats.forEach(stat => {
      currentIds.add(stat.id);

      if (!this.knownIds.has(stat.id)) {
        console.log(`New stats object: ${stat.type} (${stat.id})`);
      }
    });

    // Find deleted objects
    this.knownIds.forEach(id => {
      if (!currentIds.has(id)) {
        console.log(`Stats object deleted: ${id}`);
      }
    });

    this.knownIds = currentIds;
  }
}

const tracker = new StatsTracker();
setInterval(() => tracker.update(pc), 1000);
```

## Member Population Rules

The specification defines when optional members should be populated:

### Features Not Implemented

If a feature is not implemented by the user agent, the corresponding member **must be omitted**.

```javascript
// If jitterBufferDelay is not implemented:
stats.jitterBufferDelay === undefined  // true
```

### Features Not Applicable

If a feature doesn't apply to a particular stats object instance, the member **must not exist**.

```javascript
// For audio streams, video-only members don't exist:
if (stats.kind === 'audio') {
  stats.frameWidth === undefined  // true (video-only metric)
}
```

### Instantaneous Measures Not Yet Sampled

Instantaneous measurements that haven't been sampled yet **should not exist**.

```javascript
// Before first RTT measurement:
stats.roundTripTime === undefined  // true

// After first measurement:
stats.roundTripTime === 0.045  // value in seconds
```

### Cumulative Measures Not Yet Sampled

Cumulative measurements that haven't been sampled yet **should report zero**.

```javascript
// Immediately after stream starts:
stats.packetsSent === 0  // true (cumulative counter)

// After sending packets:
stats.packetsSent === 42
```

### Implementation Example

```javascript
function validateStats(stats) {
  // Check for proper undefined vs zero usage
  if (stats.type === 'inbound-rtp') {
    // Cumulative - should be number (possibly zero)
    if (typeof stats.packetsReceived !== 'number') {
      console.error('packetsReceived should be a number');
    }

    // Instantaneous - may be undefined if not yet measured
    if (stats.jitter !== undefined && typeof stats.jitter !== 'number') {
      console.error('jitter should be number or undefined');
    }

    // Video-only - should not exist for audio
    if (stats.kind === 'audio' && stats.framesDecoded !== undefined) {
      console.error('framesDecoded should not exist for audio');
    }
  }
}
```

## Caching and Throttling

Implementations may cache or throttle statistics to improve performance, but must follow these rules:

### Update Requirements

**After Visible State Changes**

New `getStats()` calls **must** return updated dictionaries after visible state changes:

- ICE candidate pair state changes
- DTLS state changes
- Media track added/removed
- Data channel state changes

```javascript
// After state change, stats must reflect new state
transceiver.stop();
const stats = await pc.getStats();
// Stats for that transceiver's streams must be gone
```

**Deleted Objects**

Deleted monitored objects **must not appear** in subsequent `getStats()` calls:

```javascript
const statsBefore = await pc.getStats();
// statsBefore has outbound-rtp for sender

pc.removeTrack(sender);

const statsAfter = await pc.getStats();
// statsAfter must not have that outbound-rtp anymore
```

### Allowed Optimizations

Implementations may:

1. **Cache counters** between getStats calls
   - OK to sample at lower frequency internally
   - Must appear up-to-date from API perspective

2. **Batch updates** from different sources
   - Gather stats from multiple components together
   - Return consistent snapshot

3. **Reuse objects** between calls
   - Don't need to recreate objects each call
   - IDs should remain stable

### Not Allowed

Implementations must not:

1. **Return stale data** after state changes
   ```javascript
   // BAD: Stats still showing old state after removeTrack
   ```

2. **Include deleted objects**
   ```javascript
   // BAD: Stats for stopped transceiver still present
   ```

3. **Report inconsistent snapshots**
   ```javascript
   // BAD: Timestamp on inbound-rtp differs from related transport
   // All stats in one report should be from same sampling time
   ```

## Consistent Snapshots

All statistics returned by a single `getStats()` call should represent a consistent point in time.

### Good: Consistent Snapshot

```javascript
const stats = await pc.getStats();

let inboundStats, transportStats;
stats.forEach(stat => {
  if (stat.type === 'inbound-rtp') inboundStats = stat;
  if (stat.type === 'transport') transportStats = stat;
});

// These timestamps should be very close or identical
console.log(inboundStats.timestamp);  // 1234567890.123
console.log(transportStats.timestamp); // 1234567890.123
```

### Bad: Inconsistent Snapshot

```javascript
// Anti-pattern: Don't sample at different times
// All stats in one report should be synchronized
```

## getStats() Selector

The `getStats()` method can be called on:

### RTCPeerConnection

```javascript
const stats = await pc.getStats();
// Returns all statistics for the connection
```

### RTCRtpSender

```javascript
const stats = await sender.getStats();
// Returns statistics related to this sender:
// - outbound-rtp
// - media-source
// - remote-inbound-rtp (if available)
// - codec
// - transport
```

### RTCRtpReceiver

```javascript
const stats = await receiver.getStats();
// Returns statistics related to this receiver:
// - inbound-rtp
// - remote-outbound-rtp (if available)
// - codec
// - transport
```

### Filtering Impact on Lifetime

When using selector-based getStats:

```javascript
const senderStats = await sender.getStats();
// Only includes stats for THIS sender

pc.removeTrack(sender);

const afterStats = await sender.getStats();
// Now returns empty or minimal stats
// Sender's outbound-rtp is gone
```

## Polling Best Practices

### Recommended Polling Interval

```javascript
// For real-time monitoring
setInterval(async () => {
  const stats = await pc.getStats();
  analyzeStats(stats);
}, 1000); // 1 second - balances freshness vs overhead

// For quality monitoring
setInterval(async () => {
  const stats = await pc.getStats();
  checkQuality(stats);
}, 5000); // 5 seconds - sufficient for quality trends
```

### Avoiding Excessive Polling

```javascript
// BAD: Too frequent
setInterval(async () => {
  await pc.getStats();
}, 100); // 10 times per second - excessive overhead

// GOOD: Event-driven when possible
pc.addEventListener('icecandidateerrorstats', async () => {
  const stats = await pc.getStats();
  // Check ICE-related stats
});
```

### Cleanup on Close

```javascript
let statsInterval;

function startMonitoring(pc) {
  statsInterval = setInterval(async () => {
    const stats = await pc.getStats();
    processStats(stats);
  }, 1000);

  pc.addEventListener('connectionstatechange', () => {
    if (pc.connectionState === 'closed') {
      clearInterval(statsInterval);
      console.log('Stopped stats monitoring');
    }
  });
}
```

## State Transitions and Stats

### Transceiver Direction Changes

```javascript
// direction: 'sendrecv' -> 'inactive'
transceiver.direction = 'inactive';
// Stats objects remain but stop accumulating

// direction: 'inactive' -> 'stopped'
transceiver.stop();
// Stats objects deleted
```

### Track Replacement

```javascript
const oldTrack = sender.track;
await sender.replaceTrack(newTrack);

// If SSRC remains same: stats object continues
// If SSRC changes: old stats deleted, new stats created
```

### ICE Restart

```javascript
await pc.createOffer({ iceRestart: true });
// Old ICE candidate stats deleted
// New candidates will create new stats objects
```

## Summary

### Key Principles

1. **Stats lifetime matches monitored object lifetime**
2. **Deleted objects disappear immediately from getStats()**
3. **Cumulative metrics start at zero**
4. **Instantaneous metrics start as undefined**
5. **Snapshots must be consistent**
6. **State changes must be reflected promptly**

### Implementation Checklist

- [ ] Stats objects created when monitored objects are created
- [ ] Stats objects deleted when monitored objects are deleted
- [ ] Optional members follow population rules
- [ ] Cumulative counters initialize to zero
- [ ] Instantaneous measures initialize to undefined
- [ ] getStats() returns consistent snapshots
- [ ] State changes reflected in next getStats() call
- [ ] No stale data returned
- [ ] Proper caching/throttling with update guarantees

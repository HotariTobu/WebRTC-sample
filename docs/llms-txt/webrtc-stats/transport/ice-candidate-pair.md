# RTCIceCandidatePairStats

Statistics for ICE candidate pairs, representing the connectivity state and performance metrics between a local and remote candidate.

## Dictionary Definition

```webidl
dictionary RTCIceCandidatePairStats : RTCStats {
  required DOMString transportId;
  required DOMString localCandidateId;
  required DOMString remoteCandidateId;
  RTCStatsIceCandidatePairState state;
  boolean nominated;
  unsigned long long packetsSent;
  unsigned long long packetsReceived;
  unsigned long long bytesSent;
  unsigned long long bytesReceived;
  DOMHighResTimeStamp lastPacketSentTimestamp;
  DOMHighResTimeStamp lastPacketReceivedTimestamp;
  double currentRoundTripTime;
  double totalRoundTripTime;
  unsigned long long responsesReceived;
  unsigned long long requestsReceived;
  unsigned long long requestsSent;
  unsigned long long responsesSent;
  unsigned long long consentRequestsSent;
  unsigned long packetsDiscardedOnSend;
  unsigned long long bytesDiscardedOnSend;
  double availableOutgoingBitrate;
  double availableIncomingBitrate;
};
```

## Members

### References

#### transportId (required)
**Type:** DOMString

Reference to the RTCTransportStats object representing the transport this candidate pair is associated with.

#### localCandidateId (required)
**Type:** DOMString

Reference to the RTCIceCandidateStats object (type "local-candidate") representing the local candidate in this pair.

#### remoteCandidateId (required)
**Type:** DOMString

Reference to the RTCIceCandidateStats object (type "remote-candidate") representing the remote candidate in this pair.

### State Information

#### state
**Type:** RTCStatsIceCandidatePairState enum

Current state of this candidate pair in the ICE state machine:

- **`"frozen"`** - Not yet being checked (waiting for other pairs)
- **`"waiting"`** - Waiting to be checked (checks will start soon)
- **`"in-progress"`** - Connectivity checks in progress
- **`"failed"`** - Checks failed (no connectivity)
- **`"succeeded"`** - Checks succeeded (connectivity established)

#### nominated
**Type:** boolean

Whether this candidate pair has been nominated for use. True when:
- ICE controlling agent has selected this pair
- Pair has passed connectivity checks
- Pair is ready for media transmission

The nominated pair with the highest priority becomes the selected pair.

### Packet and Byte Counters

#### packetsSent
**Type:** unsigned long long

Total packets sent over this specific candidate pair.

#### packetsReceived
**Type:** unsigned long long

Total packets received over this specific candidate pair.

#### bytesSent
**Type:** unsigned long long

Total bytes sent over this candidate pair.

#### bytesReceived
**Type:** unsigned long long

Total bytes received over this candidate pair.

#### packetsDiscardedOnSend
**Type:** unsigned long

Number of packets that were discarded before being sent on this candidate pair, typically due to buffer overflow or socket errors.

#### bytesDiscardedOnSend
**Type:** unsigned long long

Total bytes in packets that were discarded before sending.

### Timestamps

#### lastPacketSentTimestamp
**Type:** DOMHighResTimeStamp

Timestamp when the last packet was sent over this candidate pair.

#### lastPacketReceivedTimestamp
**Type:** DOMHighResTimeStamp

Timestamp when the last packet was received over this candidate pair.

### Round-Trip Time Metrics

#### currentRoundTripTime
**Type:** double

Most recent round-trip time (RTT) measurement in seconds, calculated from STUN connectivity checks.

Calculated as:
```
RTT = time_of_response_arrival - time_of_request_sent
```

#### totalRoundTripTime
**Type:** double

Cumulative sum of all RTT measurements in seconds. To get average RTT:
```javascript
avgRtt = stats.totalRoundTripTime / stats.responsesReceived
```

### STUN Connectivity Check Metrics

#### requestsSent
**Type:** unsigned long long

Total number of STUN connectivity check requests sent on this candidate pair.

#### requestsReceived
**Type:** unsigned long long

Total number of STUN connectivity check requests received on this candidate pair.

#### responsesSent
**Type:** unsigned long long

Total number of STUN connectivity check responses sent.

#### responsesReceived
**Type:** unsigned long long

Total number of STUN connectivity check responses received. Used as denominator for calculating average RTT.

#### consentRequestsSent
**Type:** unsigned long long

Number of consent requests sent to maintain connectivity per RFC 7675. These are periodic checks sent after the connection is established to verify the remote endpoint still consents to receive traffic.

### Bandwidth Estimates

#### availableOutgoingBitrate
**Type:** double

Estimated available outgoing bitrate in bits per second for this candidate pair. Calculated using:
- RTCP feedback
- Packet loss
- Delay measurements
- Congestion control algorithms

May be undefined if insufficient data is available for estimation.

#### availableIncomingBitrate
**Type:** double

Estimated available incoming bitrate in bits per second for this candidate pair.

May be undefined if insufficient data is available for estimation.

## Inheritance

Inherits from RTCStats, which provides:
- `timestamp` - DOMHighResTimeStamp when statistics were sampled
- `type` - RTCStatsType enumeration value ("candidate-pair")
- `id` - Unique identifier for this stats object

## Usage Examples

### Monitor Active Candidate Pair

```javascript
if (stats.type === 'candidate-pair' && stats.nominated && stats.state === 'succeeded') {
  const local = statsReport.get(stats.localCandidateId);
  const remote = statsReport.get(stats.remoteCandidateId);

  console.log('Active Connection:');
  console.log(`  Local:  ${local.candidateType} ${local.address}:${local.port} (${local.protocol})`);
  console.log(`  Remote: ${remote.candidateType} ${remote.address}:${remote.port} (${remote.protocol})`);
  console.log(`  State: ${stats.state}`);
  console.log(`  RTT: ${(stats.currentRoundTripTime * 1000).toFixed(1)}ms`);

  if (stats.availableOutgoingBitrate) {
    console.log(`  Available bandwidth: ${(stats.availableOutgoingBitrate / 1000000).toFixed(2)} Mbps`);
  }
}
```

### Calculate Average RTT

```javascript
if (stats.responsesReceived > 0) {
  const avgRtt = stats.totalRoundTripTime / stats.responsesReceived;
  const currentRtt = stats.currentRoundTripTime;

  console.log(`RTT - Current: ${(currentRtt * 1000).toFixed(1)}ms, Average: ${(avgRtt * 1000).toFixed(1)}ms`);

  if (currentRtt > avgRtt * 2) {
    console.warn('RTT spike detected');
  }
}
```

### Monitor Connection Quality

```javascript
function assessConnectionQuality(stats) {
  const rttMs = stats.currentRoundTripTime * 1000;
  const lossRate = stats.packetsDiscardedOnSend / stats.packetsSent;

  let quality = 'Unknown';

  if (rttMs < 50 && lossRate < 0.01) {
    quality = 'Excellent';
  } else if (rttMs < 150 && lossRate < 0.03) {
    quality = 'Good';
  } else if (rttMs < 300 && lossRate < 0.05) {
    quality = 'Fair';
  } else {
    quality = 'Poor';
  }

  console.log(`Connection Quality: ${quality}`);
  console.log(`  RTT: ${rttMs.toFixed(1)}ms`);
  console.log(`  Packet Loss: ${(lossRate * 100).toFixed(2)}%`);

  return quality;
}
```

### Analyze Connectivity Checks

```javascript
const checkSuccessRate = stats.responsesReceived / stats.requestsSent;
console.log(`STUN check success rate: ${(checkSuccessRate * 100).toFixed(1)}%`);

if (checkSuccessRate < 0.8) {
  console.warn('High connectivity check failure rate - network may be unstable');
}

console.log(`Consent requests sent: ${stats.consentRequestsSent}`);
```

### Compare All Candidate Pairs

```javascript
function analyzeAllPairs(statsReport) {
  const pairs = [];

  statsReport.forEach(stats => {
    if (stats.type === 'candidate-pair') {
      const local = statsReport.get(stats.localCandidateId);
      const remote = statsReport.get(stats.remoteCandidateId);

      pairs.push({
        id: stats.id,
        state: stats.state,
        nominated: stats.nominated,
        localType: local.candidateType,
        remoteType: remote.candidateType,
        rtt: stats.currentRoundTripTime,
        bytesSent: stats.bytesSent
      });
    }
  });

  // Sort by bytes sent (most active first)
  pairs.sort((a, b) => b.bytesSent - a.bytesSent);

  console.log('Candidate Pairs:');
  pairs.forEach((pair, index) => {
    console.log(`  ${index + 1}. ${pair.localType}-${pair.remoteType} | ` +
                `State: ${pair.state} | Nominated: ${pair.nominated} | ` +
                `RTT: ${(pair.rtt * 1000).toFixed(1)}ms | ` +
                `Sent: ${(pair.bytesSent / 1024).toFixed(0)}KB`);
  });
}
```

### Detect Connection Type

```javascript
function detectConnectionType(pairStats, statsReport) {
  const local = statsReport.get(pairStats.localCandidateId);
  const remote = statsReport.get(pairStats.remoteCandidateId);

  if (local.candidateType === 'relay' || remote.candidateType === 'relay') {
    return 'TURN Relay';
  } else if (local.candidateType === 'host' && remote.candidateType === 'host') {
    // Check if same network
    const localIp = local.address.split('.').slice(0, 3).join('.');
    const remoteIp = remote.address.split('.').slice(0, 3).join('.');

    if (localIp === remoteIp) {
      return 'Local Network (LAN)';
    } else {
      return 'Direct P2P (Public IPs)';
    }
  } else {
    return 'NAT Traversal (STUN)';
  }
}

console.log(`Connection type: ${detectConnectionType(stats, statsReport)}`);
```

### Monitor Bandwidth Availability

```javascript
if (stats.availableOutgoingBitrate) {
  const mbps = (stats.availableOutgoingBitrate / 1000000).toFixed(2);
  console.log(`Available outgoing bandwidth: ${mbps} Mbps`);

  // Compare with current usage
  const interval = (now.timestamp - baseline.timestamp) / 1000;
  const bytesSent = now.bytesSent - baseline.bytesSent;
  const actualBitrate = (bytesSent * 8) / interval;
  const utilizationPercent = (actualBitrate / stats.availableOutgoingBitrate * 100).toFixed(1);

  console.log(`Bandwidth utilization: ${utilizationPercent}%`);

  if (actualBitrate > stats.availableOutgoingBitrate * 0.9) {
    console.warn('Approaching bandwidth limit');
  }
}
```

### Track Pair Stability

```javascript
const timeSinceLastPacket = Date.now() - stats.lastPacketReceivedTimestamp;

if (timeSinceLastPacket > 5000) {
  console.warn(`No packets received for ${(timeSinceLastPacket / 1000).toFixed(1)}s`);
}

if (stats.packetsDiscardedOnSend > 0) {
  const discardRate = stats.packetsDiscardedOnSend / stats.packetsSent;
  console.warn(`Discarding ${(discardRate * 100).toFixed(2)}% of packets on send`);
}
```

## Relationship to Other Stats

- **transportId → RTCTransportStats**: Links to the transport
- **localCandidateId → RTCIceCandidateStats**: Local candidate details
- **remoteCandidateId → RTCIceCandidateStats**: Remote candidate details
- Referenced by **RTCTransportStats.selectedCandidatePairId**: The active pair

## Finding the Selected Pair

```javascript
// Method 1: Via transport stats
const transport = statsReport.get(transportId);
const selectedPair = statsReport.get(transport.selectedCandidatePairId);

// Method 2: Find nominated succeeded pair
let selectedPair = null;
statsReport.forEach(stats => {
  if (stats.type === 'candidate-pair' &&
      stats.nominated &&
      stats.state === 'succeeded') {
    selectedPair = stats;
  }
});
```

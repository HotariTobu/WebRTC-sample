# RTCRemoteInboundRtpStreamStats

Statistics representing the remote endpoint's view of inbound RTP streams. Derived from RTCP Receiver Reports (RR) sent by the remote peer.

## Dictionary Definition

```webidl
dictionary RTCRemoteInboundRtpStreamStats : RTCReceivedRtpStreamStats {
  DOMString localId;
  double roundTripTime;
  double totalRoundTripTime;
  double fractionLost;
  unsigned long long roundTripTimeMeasurements;
};
```

## Members

### localId
**Type:** DOMString

Reference to the RTCOutboundRtpStreamStats object representing the corresponding local outbound stream. This links the remote's reception statistics to the local transmission.

### roundTripTime
**Type:** double

Current round-trip time (RTT) in seconds, calculated from RTCP timestamps. This represents the most recent RTT measurement.

Calculated by:
1. Receiver includes timestamp of last Sender Report (SR) in their Receiver Report (RR)
2. Sender calculates RTT based on when SR was sent and when RR was received

### totalRoundTripTime
**Type:** double

Cumulative sum of all RTT measurements in seconds. Divide by `roundTripTimeMeasurements` to get average RTT.

### fractionLost
**Type:** double

Fraction of packets lost as reported in the most recent RTCP Receiver Report. Expressed as a value between 0 and 1.

This represents the remote endpoint's view of packet loss, which may differ from local calculations due to:
- Network asymmetry
- Different observation periods
- RTCP report timing

### roundTripTimeMeasurements
**Type:** unsigned long long

Total number of valid RTT measurements received. Used as the denominator when calculating average RTT from `totalRoundTripTime`.

## Inheritance

Inherits from:
- RTCReceivedRtpStreamStats (packetsReceived, packetsLost, jitter)
- RTCRtpStreamStats (ssrc, kind, transportId, codecId)
- RTCStats (timestamp, type, id)

## Data Source

All metrics in RTCRemoteInboundRtpStreamStats are derived from RTCP Receiver Reports sent by the remote peer. This means:

1. **Delayed information**: Stats reflect the remote's state at the time of the last RR, not real-time
2. **Subject to packet loss**: RTCP packets can be lost, causing stale data
3. **Limited frequency**: RTCP reports are sent periodically based on bandwidth constraints
4. **Remote perspective**: Metrics represent what the remote peer observed, not local measurements

## Usage

### Monitor End-to-End RTT

```javascript
if (stats.type === 'remote-inbound-rtp') {
  if (stats.roundTripTime) {
    console.log(`Current RTT: ${stats.roundTripTime * 1000}ms`);
  }

  if (stats.roundTripTimeMeasurements > 0) {
    const avgRtt = stats.totalRoundTripTime / stats.roundTripTimeMeasurements;
    console.log(`Average RTT: ${avgRtt * 1000}ms`);
  }
}
```

### Compare Local vs Remote Packet Loss

```javascript
// Get local outbound stats via localId reference
const outboundStats = statsReport.get(remoteInboundStats.localId);

// Remote reports what they received
const remoteLossRate = remoteInboundStats.fractionLost;

// Calculate what we think we sent
const localPacketsSent = outboundStats.packetsSent;
const remotePacketsReceived = remoteInboundStats.packetsReceived;
const localLossRate = (localPacketsSent - remotePacketsReceived) / localPacketsSent;

// Compare perspectives
if (Math.abs(remoteLossRate - localLossRate) > 0.05) {
  console.warn('Significant difference between local and remote loss metrics');
}
```

## Relationship to Other Stats

- **localId → RTCOutboundRtpStreamStats**: Links to the corresponding local transmission stream
- **Complements RTCInboundRtpStreamStats**: While inbound stats show what we receive, remote-inbound stats show what they receive from us

This bidirectional view enables detection of asymmetric network conditions.

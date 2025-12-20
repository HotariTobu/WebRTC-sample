# RTCRemoteOutboundRtpStreamStats

Statistics representing the remote endpoint's view of outbound RTP streams. Derived from RTCP Sender Reports (SR) sent by the remote peer.

## Dictionary Definition

```webidl
dictionary RTCRemoteOutboundRtpStreamStats : RTCSentRtpStreamStats {
  DOMString localId;
  DOMHighResTimeStamp remoteTimestamp;
  unsigned long long reportsSent;
  double roundTripTime;
  double totalRoundTripTime;
  unsigned long long roundTripTimeMeasurements;
};
```

## Members

### localId
**Type:** DOMString

Reference to the RTCInboundRtpStreamStats object representing the corresponding local inbound stream. This links the remote's transmission statistics to local reception.

### remoteTimestamp
**Type:** DOMHighResTimeStamp

NTP timestamp from the most recent RTCP Sender Report (SR) received from the remote peer. Represents when the remote peer generated the SR, in the remote peer's clock domain.

This timestamp can be compared with local timestamps to:
- Estimate clock skew between endpoints
- Correlate remote and local events
- Calculate precise RTT when combined with local SR receipt time

### reportsSent
**Type:** unsigned long long

Total number of RTCP Sender Reports sent by the remote peer for this RTP stream. Indicates RTCP activity level.

### roundTripTime
**Type:** double

Current round-trip time (RTT) in seconds. Calculated from RTCP timestamps when the remote peer echoes back timing information from our Receiver Reports.

This RTT represents:
- Time for packet to travel from local → remote → local
- Includes processing delays at remote endpoint
- May be undefined if no RTT measurements have been made yet

### totalRoundTripTime
**Type:** double

Cumulative sum of all RTT measurements in seconds. Divide by `roundTripTimeMeasurements` to get average RTT.

### roundTripTimeMeasurements
**Type:** unsigned long long

Total number of valid RTT measurements. Used as the denominator when calculating average RTT.

## Inheritance

Inherits from:
- RTCSentRtpStreamStats (packetsSent, bytesSent)
- RTCRtpStreamStats (ssrc, kind, transportId, codecId)
- RTCStats (timestamp, type, id)

## Data Source

All metrics in RTCRemoteOutboundRtpStreamStats are derived from RTCP Sender Reports sent by the remote peer. Characteristics:

1. **Periodic updates**: SRs are sent periodically based on RTCP timing rules (typically every few seconds)
2. **Subject to loss**: RTCP packets can be lost, causing stale or missing data
3. **Remote clock domain**: Timestamps use the remote peer's clock, not local time
4. **Transmission perspective**: Shows what the remote peer sent, complementing local RTCInboundRtpStreamStats

## Usage

### Monitor Remote Transmission Activity

```javascript
if (stats.type === 'remote-outbound-rtp') {
  console.log(`Remote sent ${stats.packetsSent} packets (${stats.bytesSent} bytes)`);
  console.log(`Received ${stats.reportsSent} RTCP Sender Reports`);

  if (stats.roundTripTime) {
    console.log(`RTT to remote: ${(stats.roundTripTime * 1000).toFixed(1)}ms`);
  }
}
```

### Verify Packet Accounting

Compare remote transmission stats with local reception stats:

```javascript
const localInbound = statsReport.get(remoteOutbound.localId);

const remoteSent = remoteOutbound.packetsSent;
const localReceived = localInbound.packetsReceived;
const loss = remoteSent - localReceived;
const lossRate = loss / remoteSent;

console.log(`Packet loss: ${loss} packets (${(lossRate * 100).toFixed(2)}%)`);
```

### Calculate Average RTT

```javascript
if (stats.roundTripTimeMeasurements > 0) {
  const avgRtt = stats.totalRoundTripTime / stats.roundTripTimeMeasurements;
  const currentRtt = stats.roundTripTime;

  console.log(`Average RTT: ${(avgRtt * 1000).toFixed(1)}ms`);
  console.log(`Current RTT: ${(currentRtt * 1000).toFixed(1)}ms`);

  if (currentRtt > avgRtt * 1.5) {
    console.warn('RTT spike detected');
  }
}
```

### Clock Synchronization

```javascript
// When RTCP SR arrives at localReceiptTime with remoteTimestamp
const clockSkew = localReceiptTime - stats.remoteTimestamp;
console.log(`Estimated clock skew: ${clockSkew}ms`);
```

## Relationship to Other Stats

- **localId → RTCInboundRtpStreamStats**: Links to corresponding local reception stream
- **Complements RTCOutboundRtpStreamStats**: While outbound stats show what we send, remote-outbound stats show what they send to us

Together with RTCRemoteInboundRtpStreamStats, this provides bidirectional visibility into both transmission and reception at both endpoints.

## RTCP Sender Report Structure

For reference, RTCP Sender Reports contain:
- NTP timestamp (remoteTimestamp)
- RTP timestamp
- Sender's packet count (packetsSent)
- Sender's octet count (bytesSent)

The specification uses this information to populate RTCRemoteOutboundRtpStreamStats.

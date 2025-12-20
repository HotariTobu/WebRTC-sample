# RTCSentRtpStreamStats

Base dictionary for sent RTP stream statistics, extending RTCRtpStreamStats with transmission metrics.

## Dictionary Definition

```webidl
dictionary RTCSentRtpStreamStats : RTCRtpStreamStats {
  unsigned long long packetsSent;
  unsigned long long bytesSent;
};
```

## Members

### packetsSent
**Type:** unsigned long long

Total number of RTP packets sent for this SSRC. This includes:
- Original transmissions
- Retransmissions
- Padding packets

Does not include RTCP packets.

### bytesSent
**Type:** unsigned long long

Total number of bytes sent for this SSRC, including:
- RTP headers
- Payload
- Padding

Does not include RTCP bytes or lower-layer protocol overhead (UDP, IP, etc.).

## Inheritance

Inherits from:
- RTCRtpStreamStats (ssrc, kind, transportId, codecId)
- RTCStats (timestamp, type, id)

## Extended By

This dictionary is extended by:
- RTCOutboundRtpStreamStats - local outbound stream statistics
- RTCRemoteOutboundRtpStreamStats - remote outbound stream statistics from RTCP

## Usage

RTCSentRtpStreamStats provides the foundation for measuring transmission activity. Applications can calculate:

### Bitrate

```javascript
const interval = now.timestamp - baseline.timestamp; // milliseconds
const bytesSent = now.bytesSent - baseline.bytesSent;
const bitrate = (bytesSent * 8) / (interval / 1000); // bits per second
```

### Packet Rate

```javascript
const packetsSent = now.packetsSent - baseline.packetsSent;
const packetRate = packetsSent / (interval / 1000); // packets per second
```

### Average Packet Size

```javascript
const avgPacketSize = bytesSent / packetsSent; // bytes
```

## Comparison with Transport Stats

Note that RTCTransportStats also includes packetsSent and bytesSent members. The difference:

- **RTCSentRtpStreamStats**: Per-SSRC metrics for RTP streams only
- **RTCTransportStats**: Aggregated metrics for all packets on the transport, including RTCP and STUN

For detailed analysis of individual streams, use RTCSentRtpStreamStats. For overall transport health, use RTCTransportStats.

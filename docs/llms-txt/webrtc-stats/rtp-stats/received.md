# RTCReceivedRtpStreamStats

Statistics for received RTP streams, extending RTCRtpStreamStats with reception metrics.

## Dictionary Definition

```webidl
dictionary RTCReceivedRtpStreamStats : RTCRtpStreamStats {
  unsigned long long packetsReceived;
  long long packetsLost;
  double jitter;
  unsigned long long packetsReceivedWithEct1;
  unsigned long long packetsReceivedWithCe;
};
```

## Members

### packetsReceived
**Type:** unsigned long long

Total number of RTP packets received for this SSRC. This includes retransmissions and is calculated as specified in RFC3550 section 6.4.1.

### packetsLost
**Type:** long long

Total number of RTP packets lost for this SSRC. Calculated as the number of packets expected (based on sequence numbers) minus the number actually received. Per RFC3550, this may be negative if duplicate packets are received.

### jitter
**Type:** double

Packet jitter measured in seconds for this SSRC. Calculated as the statistical variance of RTP packet interarrival time, as specified in RFC3550 section 6.4.1.

### packetsReceivedWithEct1
**Type:** unsigned long long (Added in later version)

Total number of RTP packets received with ECN (Explicit Congestion Notification) ECT(1) marking.

### packetsReceivedWithCe
**Type:** unsigned long long (Added in later version)

Total number of RTP packets received with ECN Congestion Experienced (CE) marking. This indicates network congestion was encountered.

## Inheritance

Inherits from:
- RTCRtpStreamStats (ssrc, kind, transportId, codecId)
- RTCStats (timestamp, type, id)

## Extended By

This dictionary is extended by:
- RTCInboundRtpStreamStats - local inbound stream statistics
- RTCRemoteInboundRtpStreamStats - remote inbound stream statistics from RTCP

## Usage

RTCReceivedRtpStreamStats provides the foundation for measuring reception quality. The packetsLost and jitter metrics are particularly important for:
- Detecting network degradation
- Implementing adaptive bitrate algorithms
- Quality monitoring and diagnostics

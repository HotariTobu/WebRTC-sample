# RTCRtpStreamStats

Base dictionary for all RTP stream statistics. Both received and sent RTP stream stats extend this dictionary.

## Dictionary Definition

```webidl
dictionary RTCRtpStreamStats : RTCStats {
  required unsigned long ssrc;
  required DOMString kind;
  DOMString transportId;
  DOMString codecId;
};
```

## Members

### ssrc (required)
**Type:** unsigned long

The 32-bit synchronization source identifier (SSRC) of this RTP stream. This value uniquely identifies the source of the RTP stream within a session.

### kind (required)
**Type:** DOMString

The media type of the RTP stream. Must be either:
- `"audio"` - for audio streams
- `"video"` - for video streams

### transportId
**Type:** DOMString

Reference to the RTCTransportStats object that represents the transport over which this stream is sent or received.

### codecId
**Type:** DOMString

Reference to the RTCCodecStats object that describes the codec currently being used for this stream.

## Inheritance

RTCRtpStreamStats inherits from RTCStats, which provides:
- `timestamp` - DOMHighResTimeStamp when the statistics were sampled
- `type` - RTCStatsType enumeration value
- `id` - Unique identifier for this stats object

## Extended By

This base dictionary is extended by:
- RTCReceivedRtpStreamStats - adds received packet metrics
- RTCSentRtpStreamStats - adds sent packet metrics

These in turn are extended by more specific statistics dictionaries for inbound, outbound, and remote streams.

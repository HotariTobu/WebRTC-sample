# WebRTC Statistics API - Full Specification

This document contains the complete WebRTC Statistics API specification content from https://www.w3.org/TR/webrtc-stats/

## Abstract

The WebRTC Statistics API defines a set of WebIDL objects that allow access to the statistical information about RTCPeerConnection instances. These objects are returned from the getStats API specified in the WebRTC specification.

## Introduction

The WebRTC Statistics API enables web applications to access detailed statistical information about WebRTC connections. This information is essential for:

- Monitoring connection health
- Debugging connectivity issues
- Measuring quality of experience
- Implementing adaptive bitrate algorithms
- Analyzing network conditions
- Tracking resource usage

Statistics are exposed as a collection of dictionaries, each representing a specific aspect of the connection (RTP streams, ICE candidates, transports, etc.).

## Core Concepts

### Stats Objects

Stats objects are snapshots of statistical data at a specific moment in time. They are returned as WebIDL dictionaries with:

- **id**: Stable identifier
- **timestamp**: DOMHighResTimeStamp when sampled
- **type**: RTCStatsType enumeration value
- **Additional members**: Type-specific statistics

### Monitored Objects

Monitored objects are internal objects that maintain statistical data. They typically correspond to WebRTC API objects like:

- RTP streams (senders/receivers)
- Media sources
- Transports
- ICE candidates
- Data channels

When a monitored object is deleted, its stats object no longer appears in getStats() results.

### Stats Object References

Stats objects can reference each other via DOMString properties ending in "Id" or "Ids". This creates a graph of related statistics:

```
RTCOutboundRtpStreamStats.mediaSourceId → RTCMediaSourceStats
RTCOutboundRtpStreamStats.transportId → RTCTransportStats
RTCTransportStats.selectedCandidatePairId → RTCIceCandidatePairStats
```

## RTCStatsType Enumeration

```webidl
enum RTCStatsType {
  "codec",
  "inbound-rtp",
  "outbound-rtp",
  "remote-inbound-rtp",
  "remote-outbound-rtp",
  "media-source",
  "media-playout",
  "peer-connection",
  "data-channel",
  "transport",
  "candidate-pair",
  "local-candidate",
  "remote-candidate",
  "certificate"
};
```

## Base Statistics Dictionary

All statistics dictionaries inherit from RTCStats:

```webidl
dictionary RTCStats {
  required DOMHighResTimeStamp timestamp;
  required RTCStatsType type;
  required DOMString id;
};
```

## RTP Stream Statistics

### RTCRtpStreamStats

```webidl
dictionary RTCRtpStreamStats : RTCStats {
  required unsigned long ssrc;
  required DOMString kind;
  DOMString transportId;
  DOMString codecId;
};
```

Base for all RTP stream statistics.

### RTCReceivedRtpStreamStats

```webidl
dictionary RTCReceivedRtpStreamStats : RTCRtpStreamStats {
  unsigned long long packetsReceived;
  long long packetsLost;
  double jitter;
  unsigned long long packetsReceivedWithEct1;
  unsigned long long packetsReceivedWithCe;
};
```

Statistics for received RTP streams.

### RTCInboundRtpStreamStats

```webidl
dictionary RTCInboundRtpStreamStats : RTCReceivedRtpStreamStats {
  required DOMString trackIdentifier;
  DOMString mid;
  DOMString remoteId;
  unsigned long framesDecoded;
  unsigned long keyFramesDecoded;
  unsigned long framesRendered;
  unsigned long framesDropped;
  unsigned long frameWidth;
  unsigned long frameHeight;
  double framesPerSecond;
  unsigned long long qpSum;
  double totalDecodeTime;
  double totalInterFrameDelay;
  double totalSquaredInterFrameDelay;
  unsigned long pauseCount;
  double totalPausesDuration;
  unsigned long freezeCount;
  double totalFreezesDuration;
  DOMHighResTimeStamp lastPacketReceivedTimestamp;
  unsigned long long headerBytesReceived;
  unsigned long long packetsDiscarded;
  unsigned long long fecBytesReceived;
  unsigned long long fecPacketsReceived;
  unsigned long long fecPacketsDiscarded;
  unsigned long long bytesReceived;
  unsigned long nackCount;
  unsigned long firCount;
  unsigned long pliCount;
  double totalProcessingDelay;
  DOMHighResTimeStamp estimatedPlayoutTimestamp;
  double jitterBufferDelay;
  double jitterBufferTargetDelay;
  unsigned long long jitterBufferEmittedCount;
  double jitterBufferMinimumDelay;
  unsigned long long totalSamplesReceived;
  unsigned long long concealedSamples;
  unsigned long long silentConcealedSamples;
  unsigned long long concealmentEvents;
  unsigned long long insertedSamplesForDeceleration;
  unsigned long long removedSamplesForAcceleration;
  double audioLevel;
  double totalAudioEnergy;
  double totalSamplesDuration;
  unsigned long framesReceived;
  DOMString decoderImplementation;
  DOMString playoutId;
  boolean powerEfficientDecoder;
  unsigned long long retransmittedPacketsReceived;
  unsigned long long retransmittedBytesReceived;
  unsigned long rtxSsrc;
  unsigned long fecSsrc;
};
```

Statistics for locally received RTP streams.

### RTCRemoteInboundRtpStreamStats

```webidl
dictionary RTCRemoteInboundRtpStreamStats : RTCReceivedRtpStreamStats {
  DOMString localId;
  double roundTripTime;
  double totalRoundTripTime;
  double fractionLost;
  unsigned long long roundTripTimeMeasurements;
};
```

Remote endpoint's inbound stream statistics from RTCP.

### RTCSentRtpStreamStats

```webidl
dictionary RTCSentRtpStreamStats : RTCRtpStreamStats {
  unsigned long long packetsSent;
  unsigned long long bytesSent;
};
```

Base for sent RTP stream statistics.

### RTCOutboundRtpStreamStats

```webidl
dictionary RTCOutboundRtpStreamStats : RTCSentRtpStreamStats {
  DOMString mid;
  DOMString mediaSourceId;
  DOMString remoteId;
  DOMString rid;
  unsigned long long headerBytesSent;
  unsigned long long retransmittedPacketsSent;
  unsigned long long retransmittedBytesSent;
  unsigned long rtxSsrc;
  double targetBitrate;
  unsigned long long totalEncodedBytesTarget;
  unsigned long frameWidth;
  unsigned long frameHeight;
  double framesPerSecond;
  unsigned long framesSent;
  unsigned long hugeFramesSent;
  unsigned long framesEncoded;
  unsigned long keyFramesEncoded;
  unsigned long long qpSum;
  double totalEncodeTime;
  double totalPacketSendDelay;
  RTCQualityLimitationReason qualityLimitationReason;
  record<DOMString, double> qualityLimitationDurations;
  unsigned long qualityLimitationResolutionChanges;
  unsigned long nackCount;
  unsigned long firCount;
  unsigned long pliCount;
  DOMString encoderImplementation;
  boolean powerEfficientEncoder;
  boolean active;
  DOMString scalabilityMode;
};
```

Statistics for locally transmitted RTP streams.

### RTCRemoteOutboundRtpStreamStats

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

Remote endpoint's outbound stream statistics from RTCP.

## Media Source Statistics

### RTCMediaSourceStats

```webidl
dictionary RTCMediaSourceStats : RTCStats {
  required DOMString trackIdentifier;
  required DOMString kind;
};
```

Base for media source statistics.

### RTCAudioSourceStats

```webidl
dictionary RTCAudioSourceStats : RTCMediaSourceStats {
  double audioLevel;
  double totalAudioEnergy;
  double totalSamplesDuration;
  double echoReturnLoss;
  double echoReturnLossEnhancement;
};
```

Audio source statistics.

### RTCVideoSourceStats

```webidl
dictionary RTCVideoSourceStats : RTCMediaSourceStats {
  unsigned long width;
  unsigned long height;
  unsigned long frames;
  double framesPerSecond;
};
```

Video source statistics.

### RTCAudioPlayoutStats

```webidl
dictionary RTCAudioPlayoutStats : RTCStats {
  required DOMString kind;
  double synthesizedSamplesDuration;
  unsigned long synthesizedSamplesEvents;
  double totalSamplesCount;
  double totalPlayoutDelay;
  double totalSamplesCount;
};
```

Audio playout statistics (at-risk feature).

## Transport Statistics

### RTCTransportStats

```webidl
dictionary RTCTransportStats : RTCStats {
  unsigned long long packetsSent;
  unsigned long long packetsReceived;
  unsigned long long bytesSent;
  unsigned long long bytesReceived;
  RTCIceRole iceRole;
  DOMString iceLocalUsernameFragment;
  RTCDtlsTransportState dtlsState;
  RTCIceTransportState iceState;
  DOMString selectedCandidatePairId;
  DOMString localCertificateId;
  DOMString remoteCertificateId;
  DOMString tlsVersion;
  DOMString dtlsCipher;
  DOMString dtlsRole;
  DOMString srtpCipher;
  unsigned long selectedCandidatePairChanges;
};
```

Transport layer statistics.

### RTCIceCandidateStats

```webidl
dictionary RTCIceCandidateStats : RTCStats {
  required DOMString transportId;
  DOMString? address;
  long port;
  DOMString protocol;
  RTCIceCandidateType candidateType;
  long priority;
  DOMString url;
  RTCIceServerTransportProtocol relayProtocol;
  DOMString foundation;
  DOMString? relatedAddress;
  long relatedPort;
  DOMString usernameFragment;
  RTCIceTcpCandidateType tcpType;
};
```

ICE candidate statistics (local and remote).

### RTCIceCandidatePairStats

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

ICE candidate pair statistics.

### RTCCertificateStats

```webidl
dictionary RTCCertificateStats : RTCStats {
  required DOMString fingerprint;
  required DOMString fingerprintAlgorithm;
  required DOMString base64Certificate;
  DOMString issuerCertificateId;
};
```

DTLS certificate statistics.

## Other Statistics

### RTCCodecStats

```webidl
dictionary RTCCodecStats : RTCStats {
  required unsigned long payloadType;
  required DOMString mimeType;
  unsigned long clockRate;
  unsigned long channels;
  DOMString sdpFmtpLine;
};
```

Codec statistics.

### RTCDataChannelStats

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

Data channel statistics.

### RTCPeerConnectionStats

```webidl
dictionary RTCPeerConnectionStats : RTCStats {
  unsigned long dataChannelsOpened;
  unsigned long dataChannelsClosed;
};
```

Peer connection statistics.

## Enumerations

### RTCQualityLimitationReason

```webidl
enum RTCQualityLimitationReason {
  "none",
  "cpu",
  "bandwidth",
  "other"
};
```

Reason for quality limitation in outbound streams.

### RTCIceRole

```webidl
enum RTCIceRole {
  "unknown",
  "controlling",
  "controlled"
};
```

ICE agent role.

### RTCIceCandidateType

```webidl
enum RTCIceCandidateType {
  "host",
  "srflx",
  "prflx",
  "relay"
};
```

ICE candidate type.

### RTCStatsIceCandidatePairState

```webidl
enum RTCStatsIceCandidatePairState {
  "frozen",
  "waiting",
  "in-progress",
  "failed",
  "succeeded"
};
```

ICE candidate pair state.

## Implementation Requirements

### Member Population

**Features not implemented**: Member must be omitted

**Features not applicable**: Member must not exist

**Instantaneous measures not yet sampled**: Should not exist

**Cumulative measures not yet sampled**: Should report zero

### Caching and Throttling

Implementations may cache/throttle stats but must:
- Return updated dictionaries after visible state changes
- Not include deleted monitored objects in subsequent calls

### Consistent Snapshots

All statistics in one getStats() call should represent a consistent point in time.

## Privacy and Security

### Isolated Media Streams

For isolated streams, these members are privacy-restricted:
- RTCAudioSourceStats: audioLevel, totalAudioEnergy
- RTCInboundRtpStreamStats: audioLevel, totalAudioEnergy

### Hardware Capability Exposure

These members require context capturing state to be true:
- decoderImplementation, powerEfficientDecoder
- encoderImplementation, powerEfficientEncoder

This prevents passive fingerprinting.

### IP Address Privacy

Candidate addresses may be withheld or sanitized based on privacy settings.

## References

- **WEBRTC**: WebRTC 1.0: Real-time Communication Between Browsers
- **RFC3550**: RTP: A Transport Protocol for Real-Time Applications
- **RFC5245**: Interactive Connectivity Establishment (ICE)
- **RFC6464**: A RTP Header Extension for Client-to-Mixer Audio Level Indication
- **RFC7675**: Session Traversal Utilities for NAT (STUN) Usage for Consent Freshness

## Change Log

The specification is actively developed by the W3C WebRTC Working Group. Key milestones:

- Initial draft
- Addition of remote-inbound-rtp and remote-outbound-rtp
- Privacy protections for isolated streams
- Hardware capability exposure restrictions
- ECN statistics addition
- Audio playout stats (at-risk)

## Implementation Status

Major browsers implement most of the specification with some variations:
- Chrome/Chromium: Comprehensive support
- Firefox: Good support with some differences
- Safari: Growing support
- Edge: Based on Chromium

Check browser compatibility tables for specific statistics support.

---

**Specification URL**: https://www.w3.org/TR/webrtc-stats/

**W3C Status**: Candidate Recommendation

**Latest Editor's Draft**: https://w3c.github.io/webrtc-stats/

# WebRTC Statistics API

> W3C specification defining statistical information access for RTCPeerConnection instances through the getStats API. Provides 14 statistics types covering RTP streams, media sources, transports, ICE candidates, data channels, and peer connections.

This documentation covers the WebRTC Statistics API specification that enables applications to retrieve detailed metrics about WebRTC connections without accessing raw media content. The API returns snapshots of monitored internal objects as WebIDL dictionaries.

## Core Concepts

- [Overview](overview.md): Stats objects, monitored objects, and reference mechanisms
- [Stats Types](stats-types.md): Complete enumeration of 14 RTCStatsType values

## RTP Statistics

- [Base RTP Stats](rtp-stats/base.md): RTCRtpStreamStats foundation
- [Received RTP Stats](rtp-stats/received.md): RTCReceivedRtpStreamStats for inbound streams
- [Inbound RTP Stats](rtp-stats/inbound.md): RTCInboundRtpStreamStats for local reception
- [Remote Inbound RTP Stats](rtp-stats/remote-inbound.md): RTCRemoteInboundRtpStreamStats from RTCP
- [Sent RTP Stats](rtp-stats/sent.md): RTCSentRtpStreamStats foundation
- [Outbound RTP Stats](rtp-stats/outbound.md): RTCOutboundRtpStreamStats for local transmission
- [Remote Outbound RTP Stats](rtp-stats/remote-outbound.md): RTCRemoteOutboundRtpStreamStats from RTCP

## Media Statistics

- [Media Source Stats](media/source.md): RTCMediaSourceStats base class
- [Audio Source Stats](media/audio-source.md): RTCAudioSourceStats with audio levels
- [Video Source Stats](media/video-source.md): RTCVideoSourceStats with dimensions
- [Audio Playout Stats](media/audio-playout.md): RTCAudioPlayoutStats (at-risk feature)

## Transport and ICE Statistics

- [Transport Stats](transport/transport.md): RTCTransportStats for DTLS/ICE state
- [ICE Candidate Stats](transport/ice-candidate.md): RTCIceCandidateStats for local and remote
- [ICE Candidate Pair Stats](transport/ice-candidate-pair.md): RTCIceCandidatePairStats for connectivity

## Other Statistics

- [Codec Stats](other/codec.md): RTCCodecStats for payload types
- [Data Channel Stats](other/data-channel.md): RTCDataChannelStats for SCTP channels
- [Peer Connection Stats](other/peer-connection.md): RTCPeerConnectionStats overview
- [Certificate Stats](other/certificate.md): RTCCertificateStats for DTLS

## Implementation

- [Privacy and Security](implementation/privacy.md): Fingerprinting protections and restrictions
- [Lifetime and Caching](implementation/lifetime.md): When stats objects are created and deleted
- [Usage Examples](implementation/examples.md): Code patterns for packet loss analysis

## Optional

- [Full Specification Text](full-spec.md): Complete specification content

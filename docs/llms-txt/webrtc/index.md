# WebRTC API

> WebRTC (Web Real-Time Communication) is a W3C specification that defines ECMAScript APIs for enabling real-time communication between browsers and devices. It provides peer-to-peer connectivity for audio, video, and data transmission using protocols like ICE, STUN, TURN, RTP, and SCTP.

This documentation is derived from the official W3C WebRTC 1.0 specification at https://www.w3.org/TR/webrtc/

## Core Concepts

- [Introduction](introduction.md): Overview of WebRTC capabilities including NAT traversal, media streaming, and peer-to-peer data transfer
- [Peer-to-peer Connections](core-concepts/peer-connections.md): Foundation of WebRTC including connection lifecycle and signaling
- [Configuration](core-concepts/configuration.md): RTCConfiguration dictionary for ICE servers, bundle policy, and transport settings
- [ICE Candidates](core-concepts/ice-candidates.md): Interactive Connectivity Establishment for NAT traversal and candidate gathering

## API Reference

### RTCPeerConnection

- [RTCPeerConnection Interface](api/rtcpeerconnection.md): Main interface for establishing peer connections, session negotiation, and state management
- [RTP Media API](api/rtp-media.md): Sending and receiving MediaStreamTracks over peer connections
- [RTP Sender](api/rtp-sender.md): RTCRtpSender interface for controlling outgoing media streams
- [RTP Receiver](api/rtp-receiver.md): RTCRtpReceiver interface for handling incoming media streams
- [RTP Transceiver](api/rtp-transceiver.md): RTCRtpTransceiver for bidirectional media exchange with simulcast support

### Data Channels

- [Data Channels API](api/data-channels.md): Peer-to-peer data API for sending arbitrary application data
- [RTCDataChannel](api/datachannel.md): RTCDataChannel interface with WebSocket-like API for bidirectional data transfer

### Additional APIs

- [DTMF](api/dtmf.md): Dual-tone multi-frequency signaling support for telephony applications
- [Statistics](api/statistics.md): RTCStatsReport and metrics collection for monitoring connection quality
- [Quick Reference](api/quick-reference.md): Summary of all main interfaces and types
- [WebIDL Reference](api/webidl-reference.md): Complete WebIDL interface definitions from the specification

## Examples

- [Examples and Call Flows](examples/examples.md): Practical examples including simple peer-to-peer, simulcast, data channels, DTMF, and perfect negotiation patterns

## Key Features

### Session Management
- **Offer/Answer negotiation**: Create and exchange SDP (Session Description Protocol) offers and answers
- **Signaling states**: Track connection state through stable, have-local-offer, have-remote-offer states
- **Renegotiation**: Dynamic modification of session parameters during active connections

### Network Connectivity
- **ICE (Interactive Connectivity Establishment)**: Automatic NAT traversal using STUN/TURN servers
- **Candidate gathering**: Collect local, server reflexive, and relay candidates
- **Trickle ICE**: Progressive candidate exchange for faster connection establishment
- **ICE restart**: Recover from network changes and connectivity failures

### Media Streaming
- **MediaStreamTrack integration**: Send and receive audio/video tracks
- **Codec negotiation**: Automatic selection of supported codecs (VP8, VP9, H.264, Opus, etc.)
- **Simulcast**: Simultaneous transmission of multiple encodings at different qualities
- **Transceiver control**: Fine-grained control over media direction (sendrecv, sendonly, recvonly, inactive)
- **Track replacement**: Dynamic media switching without renegotiation

### Data Transfer
- **Reliable/unreliable channels**: TCP-like or UDP-like data transfer semantics
- **Ordered/unordered delivery**: Message ordering guarantees
- **Message size limits**: Support for both small messages and large transfers
- **Multiple channels**: Create multiple independent data channels per connection
- **Binary and text data**: Support for both ArrayBuffer and UTF-8 strings

### Quality and Monitoring
- **Statistics API**: Comprehensive metrics for bandwidth, packet loss, jitter, RTT
- **Connection state monitoring**: Track ICE, DTLS, and overall connection states
- **Error events**: Detailed error reporting for ICE failures and other issues

## Protocol Stack

WebRTC uses the following protocols:
- **ICE**: Interactive Connectivity Establishment (RFC 8445)
- **DTLS**: Datagram Transport Layer Security for encryption
- **RTP/RTCP**: Real-time Transport Protocol for media
- **SCTP**: Stream Control Transmission Protocol for data channels
- **SDP**: Session Description Protocol for capability exchange

## Browser Support

WebRTC is supported in all modern browsers:
- Chrome/Edge (Chromium-based)
- Firefox
- Safari
- Opera

Note: Specific features and codec support may vary by browser and platform.

## Optional

- [W3C WebRTC Specification](https://www.w3.org/TR/webrtc/): Complete official specification
- [WebRTC Samples](https://webrtc.github.io/samples/): Interactive code examples
- [MDN WebRTC API](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API): Mozilla Developer Network documentation
- [IETF RTCWEB Working Group](https://datatracker.ietf.org/wg/rtcweb/): Protocol specifications

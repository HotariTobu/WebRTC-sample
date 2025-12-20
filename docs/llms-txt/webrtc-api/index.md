# WebRTC API

> WebRTC (Web Real-Time Communication) enables web applications and sites to capture and stream audio/video media, and exchange data between browsers without requiring an intermediary. It supports peer-to-peer audio and video conferencing, file exchange, screen sharing, and identity management.

WebRTC consists of several interrelated APIs and protocols that work together to achieve real-time communication. This documentation covers the core WebRTC API interfaces, protocols, and implementation patterns from the Mozilla Developer Network (MDN).

## Core Concepts

- [WebRTC Protocols](concepts/protocols.md): Understanding ICE, STUN, TURN, NAT, and SDP
- [Connectivity](concepts/connectivity.md): How WebRTC establishes peer-to-peer connections
- [Session Lifecycle](concepts/session-lifecycle.md): Managing WebRTC sessions from start to finish
- [Introduction to RTP](concepts/rtp.md): Real-time Transport Protocol in WebRTC

## Implementation Guides

- [Perfect Negotiation Pattern](guides/perfect-negotiation.md): Recommended design pattern for WebRTC negotiation
- [Signaling and Video Calling](guides/signaling-video-calling.md): Complete tutorial for building video chat
- [Using Data Channels](guides/data-channels.md): Peer-to-peer data exchange with RTCDataChannel
- [Using DTMF](guides/dtmf.md): Telephone tone dialing implementation

## API Reference

- [RTCPeerConnection](api/rtcpeerconnection.md): Main interface for peer-to-peer connections
- [RTCDataChannel](api/rtcdatachannel.md): Bidirectional data channel for arbitrary data
- [MediaStream](api/mediastream.md): Stream of audio/video media tracks
- [getUserMedia](api/getusermedia.md): Accessing camera and microphone

## Key Interfaces

### Connection Management
- `RTCPeerConnection` - Represents a WebRTC connection between local and remote peer
- `RTCSessionDescription` - Parameters of a session (SDP offer/answer)
- `RTCIceCandidate` - Internet Connectivity Establishment candidate
- `RTCCertificate` - Authentication certificate for peer connection

### Media Streaming
- `MediaStream` - Stream of media content (audio/video tracks)
- `MediaStreamTrack` - Single media track (audio, video, or text)
- `RTCRtpSender` - Manages encoding and transmission of media
- `RTCRtpReceiver` - Manages reception and decoding of media
- `RTCRtpTransceiver` - Paired sender and receiver sharing an SDP mid

### Data Channels
- `RTCDataChannel` - Bidirectional data channel for arbitrary data exchange

### Statistics and Monitoring
- `RTCStatsReport` - Statistics about the connection
- `RTCIdentityAssertion` - Identity of remote peer

### Telephony
- `RTCDTMFSender` - Manages DTMF tone generation
- `RTCDTMFToneChangeEvent` - Events for DTMF tone changes

### Encoded Transforms
- `RTCRtpScriptTransform` - Inserts transform streams into RTP pipeline
- `RTCRtpScriptTransformer` - Worker-side transform handler
- `RTCEncodedVideoFrame` - Encoded video frame for transformation
- `RTCEncodedAudioFrame` - Encoded audio frame for transformation

## Essential Events

### RTCPeerConnection Events
- `icecandidate` - New ICE candidate needs to be sent to remote peer
- `track` - New media track added to connection
- `datachannel` - Remote peer opened a data channel
- `connectionstatechange` - Connection state changed
- `iceconnectionstatechange` - ICE connection state changed
- `icegatheringstatechange` - ICE gathering state changed
- `signalingstatechange` - Signaling state changed
- `negotiationneeded` - Session negotiation or renegotiation is required

### RTCDataChannel Events
- `open` - Data channel opened
- `message` - Message received
- `close` - Data channel closed
- `error` - Error occurred
- `bufferedamountlow` - Buffered data amount dropped below threshold

## Specifications

### W3C Standards
- [WebRTC: Real-Time Communication in Browsers](https://w3c.github.io/webrtc-pc/)
- [Media Capture and Streams](https://w3c.github.io/mediacapture-main/)
- [Media Capture from DOM Elements](https://w3c.github.io/mediacapture-fromelement/)

### IETF RFCs
- RFC 3550 - RTP: A Transport Protocol for Real-Time Applications
- RFC 5245 - Interactive Connectivity Establishment (ICE)
- RFC 5389 - Session Traversal Utilities for NAT (STUN)
- RFC 7064/7065 - STUN/TURN URI Schemes
- RFC 7874 - WebRTC Audio Codec Requirements
- RFC 8827 - WebRTC Security Architecture
- RFC 8831/8832 - WebRTC Data Channels
- RFC 8833 - ALPN for WebRTC
- RFC 8834 - Media Transport and Use of RTP in WebRTC
- RFC 8835 - Transports for WebRTC
- RFC 8866 - SDP: Session Description Protocol

## Related Technologies

- [Media Capture and Streams API](https://developer.mozilla.org/en-US/docs/Web/API/Media_Capture_and_Streams_API)
- [MediaDevices API](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices)
- [Media Stream Recording API](https://developer.mozilla.org/en-US/docs/Web/API/MediaStream_Recording_API)
- [Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)

## Browser Compatibility

WebRTC is widely supported across modern browsers (Chrome, Firefox, Safari, Edge) since 2017. For handling cross-browser differences, the [adapter.js](https://github.com/webrtc/adapter/) library is recommended.

## Security Considerations

- All WebRTC connections use encryption (DTLS for data, SRTP for media)
- Requires HTTPS or localhost for `getUserMedia` access
- User permission required for camera/microphone access
- Browsers display indicators when media devices are active

## Optional

- [Using Encoded Transforms](guides/encoded-transforms.md): Modifying encoded frames in worker threads
- [WebRTC Codecs](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/WebRTC_codecs): Codec support requirements
- [Build a Phone with PeerJS](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Build_a_phone_with_peerjs): Tutorial using PeerJS library
- [Simple RTCDataChannel Sample](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Simple_RTCDataChannel_sample): Basic data channel example

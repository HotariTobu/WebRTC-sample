# RTCStatsType Enumeration

The RTCStatsType enumeration defines 14 primary statistics types available through the getStats API.

## Complete List

### codec
Active codecs used by RTP streams. Represented by RTCCodecStats dictionary.

### inbound-rtp
Statistics for received RTP streams. Represented by RTCInboundRtpStreamStats dictionary. Provides metrics like packets received, frames decoded, jitter, and audio levels.

### outbound-rtp
Statistics for transmitted RTP streams. Represented by RTCOutboundRtpStreamStats dictionary. Provides metrics like packets sent, frames encoded, target bitrate, and quality limitations.

### remote-inbound-rtp
Remote endpoint's inbound RTP stream metrics. Represented by RTCRemoteInboundRtpStreamStats dictionary. Derived from RTCP Receiver Reports, includes round-trip time and fraction lost.

### remote-outbound-rtp
Remote endpoint's outbound RTP stream metrics. Represented by RTCRemoteOutboundRtpStreamStats dictionary. Derived from RTCP Sender Reports.

### media-source
Statistics for track-attached media sources. Represented by RTCAudioSourceStats or RTCVideoSourceStats dictionaries. Provides source-level metrics before encoding.

### media-playout
Audio playback-related metrics. Represented by RTCAudioPlayoutStats dictionary. Note: This feature is "at-risk" in the specification.

### peer-connection
RTCPeerConnection object statistics. Represented by RTCPeerConnectionStats dictionary. Provides high-level metrics like data channel counts.

### data-channel
RTCDataChannel metrics. Represented by RTCDataChannelStats dictionary. Includes messages and bytes sent/received over SCTP.

### transport
Transport layer statistics. Represented by RTCTransportStats dictionary. Covers DTLS/ICE state, selected candidate pair, and transport-level packet counts.

### candidate-pair
ICE candidate pair information. Represented by RTCIceCandidatePairStats dictionary. Provides state, nomination status, packet counts, RTT, and bandwidth estimates.

### local-candidate
Local ICE candidate details. Represented by RTCIceCandidateStats dictionary. Includes address, port, protocol, candidate type, and priority.

### remote-candidate
Remote ICE candidate details. Represented by RTCIceCandidateStats dictionary. Same structure as local-candidate but for remote endpoint.

### certificate
DTLS certificate information. Represented by RTCCertificateStats dictionary. Includes fingerprint, algorithm, and base64-encoded certificate.

## Usage

Stats objects include a `type` member that contains one of these enumeration values. Applications can filter or process stats based on their type:

```javascript
stats.forEach(stat => {
  switch(stat.type) {
    case 'inbound-rtp':
      // Process inbound RTP statistics
      break;
    case 'outbound-rtp':
      // Process outbound RTP statistics
      break;
    // ... other cases
  }
});
```

# Real-time Transport Protocol (RTP) in WebRTC

## Overview

**RTP** (Real-time Transport Protocol), defined in [RFC 3550](https://datatracker.ietf.org/doc/html/rfc3550), is an IETF standard protocol that enables real-time connectivity for exchanging data that requires real-time priority.

### Important Note

WebRTC actually uses **SRTP** (Secure Real-time Transport Protocol) to ensure that all media data is encrypted and authenticated during transmission.

## Key Features of RTP

RTP provides the following capabilities:

### Low Latency
Essential for face-to-face communication and interactive applications where delay would be disruptive.

### Sequence Numbering and Timestamping
- Packets can be reassembled in the correct order even if they arrive out of sequence
- Timestamps allow for proper synchronization of audio and video
- Helps detect packet loss and implement error recovery

### Transport Flexibility
- Typically used with UDP for better performance
- UDP provides multiplexing and checksum features
- Avoids TCP's head-of-line blocking issues

### Multicast Support
Relevant for future multi-user WebRTC enhancements and conferencing scenarios.

### Versatile Use
Supports any continuous or active data transfer:
- Audio streaming
- Video streaming
- Data streaming
- Control information

## What RTP Doesn't Provide

### No Quality of Service (QoS) Guarantee
- RTP only provides the information necessary for implementing QoS elsewhere
- Actual QoS enforcement happens at other layers of the system

### No Resource Allocation/Reservation
- Resource management is handled elsewhere in the WebRTC infrastructure
- RTCP (RTP Control Protocol) handles QoS monitoring

## RTCP (RTP Control Protocol)

RTCP is defined in [RFC 3550, section 6](https://datatracker.ietf.org/doc/html/rfc3550#section-6) and augments RTP with:

- **Quality of Service (QoS) monitoring** - Track packet loss, jitter, round-trip time
- **Participant information sharing** - Exchange information about session participants
- **Basic session control** - Features for unrestricted multi-user communication sessions

RTCP uses periodic reports to provide feedback on the quality of data delivery and can help applications adapt to changing network conditions.

## RTCPeerConnection and RTP

Each `RTCPeerConnection` has methods that provide access to RTP transport mechanisms:

### RTCRtpSender

Handles encoding and transmission of `MediaStreamTrack` data to the remote peer.

**Access via:**
```javascript
const senders = pc.getSenders();
```

**Use cases:**
- Modify encoding parameters
- Replace media track
- Get statistics
- Control transmission

### RTCRtpReceiver

Provides inspection capabilities and information about incoming `MediaStreamTrack` data.

**Access via:**
```javascript
const receivers = pc.getReceivers();
```

**Use cases:**
- Monitor receiving statistics
- Get received track
- Inspect encoding parameters

### RTCRtpTransceiver

Pairs one RTP sender and one RTP receiver that share an SDP `mid` (media stream identification) attribute.

**Access via:**
```javascript
const transceivers = pc.getTransceivers();
```

**Key features:**
- One-to-one relationship with unique `mid` per `RTCPeerConnection`
- Controls direction of media flow: `sendrecv`, `sendonly`, `recvonly`, `inactive`
- Manages both sending and receiving for a single media stream

## Practical Example: Implementing a "Hold" Feature

This example demonstrates how to use RTP transceivers to implement a call hold feature.

### Activating Hold Mode (Local Peer)

```javascript
async function enableHold(audioStream) {
  try {
    // Replace outgoing audio with hold music
    await audioTransceiver.sender.replaceTrack(audioStream.getAudioTracks()[0]);

    // Disable incoming audio
    audioTransceiver.receiver.track.enabled = false;

    // Set direction to send-only (we send hold music, don't receive)
    audioTransceiver.direction = "sendonly";
  } catch (err) {
    console.error('Failed to enable hold:', err);
  }
}
```

**Steps:**
1. Replace the outgoing audio track with hold music
2. Disable the incoming audio track (mute remote peer)
3. Set transceiver to send-only mode

### Handling Hold Request (Remote Peer)

```javascript
async function holdRequested(offer) {
  try {
    // Accept the remote description with hold indication
    await peerConnection.setRemoteDescription(offer);

    // Stop sending audio (replace with null)
    await audioTransceiver.sender.replaceTrack(null);

    // Set direction to receive-only (we receive hold music, don't send)
    audioTransceiver.direction = "recvonly";

    // Generate and send SDP answer
    await sendAnswer();
  } catch (err) {
    console.error('Failed to handle hold request:', err);
  }
}
```

**Steps:**
1. Set remote description to the received offer
2. Stop sending audio by replacing track with `null`
3. Set direction to receive-only
4. Generate and send the SDP answer

### Deactivating Hold Mode (Local Peer)

```javascript
async function disableHold(micStream) {
  try {
    // Restore original microphone audio
    await audioTransceiver.sender.replaceTrack(micStream.getAudioTracks()[0]);

    // Re-enable incoming audio
    audioTransceiver.receiver.track.enabled = true;

    // Restore bidirectional communication
    audioTransceiver.direction = "sendrecv";
  } catch (err) {
    console.error('Failed to disable hold:', err);
  }
}
```

### Resuming After Hold (Remote Peer)

```javascript
async function holdEnded(offer, micStream) {
  try {
    // Accept the new offer indicating hold is ending
    await peerConnection.setRemoteDescription(offer);

    // Resume sending audio from microphone
    await audioTransceiver.sender.replaceTrack(micStream.getAudioTracks()[0]);

    // Restore bidirectional communication
    audioTransceiver.direction = "sendrecv";

    // Generate and send answer
    await sendAnswer();
  } catch (err) {
    console.error('Failed to resume after hold:', err);
  }
}
```

## RTP Media Direction

The `direction` property of `RTCRtpTransceiver` controls media flow:

| Direction | Sending | Receiving | Description |
|-----------|---------|-----------|-------------|
| `sendrecv` | Yes | Yes | Bidirectional media (normal call) |
| `sendonly` | Yes | No | Only send media (e.g., broadcasting) |
| `recvonly` | No | Yes | Only receive media (e.g., listening) |
| `inactive` | No | No | No media flow (paused/hold) |

## Working with Multiple Tracks

### Adding Multiple Tracks

```javascript
const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });

// Each track gets its own transceiver
const audioSender = pc.addTrack(stream.getAudioTracks()[0], stream);
const videoSender = pc.addTrack(stream.getVideoTracks()[0], stream);

// Access transceivers
const transceivers = pc.getTransceivers();
console.log('Number of transceivers:', transceivers.length); // 2
```

### Managing Track State

```javascript
// Mute video without removing track
videoSender.track.enabled = false;

// Stop sending video entirely
await videoSender.replaceTrack(null);

// Resume video with new track
const newStream = await navigator.mediaDevices.getUserMedia({ video: true });
await videoSender.replaceTrack(newStream.getVideoTracks()[0]);

// Remove track completely
pc.removeTrack(videoSender);
```

## Getting RTP Statistics

Use `getStats()` to monitor RTP performance:

```javascript
async function monitorConnection() {
  const stats = await pc.getStats();

  stats.forEach(report => {
    if (report.type === 'inbound-rtp' && report.kind === 'video') {
      console.log('Video packets received:', report.packetsReceived);
      console.log('Video packets lost:', report.packetsLost);
      console.log('Video jitter:', report.jitter);
      console.log('Video bytes received:', report.bytesReceived);
    }

    if (report.type === 'outbound-rtp' && report.kind === 'audio') {
      console.log('Audio packets sent:', report.packetsSent);
      console.log('Audio bytes sent:', report.bytesSent);
    }
  });
}

// Monitor every 5 seconds
setInterval(monitorConnection, 5000);
```

## Encoding Parameters

Control encoding quality and parameters:

```javascript
const sender = pc.getSenders().find(s => s.track?.kind === 'video');
const params = sender.getParameters();

// Modify encoding parameters
if (params.encodings && params.encodings.length > 0) {
  // Reduce maximum bitrate
  params.encodings[0].maxBitrate = 500000; // 500 kbps

  // Reduce frame rate
  params.encodings[0].maxFramerate = 15;

  // Apply new parameters
  await sender.setParameters(params);
}
```

## Importance for WebRTC

Minimizing latency is critical for WebRTC's real-time communication goals. Excessive time lag between users causes:
- Cross-talking and confusion
- Poor user experience
- Difficulty in natural conversation flow

RTP's low-latency design directly supports this requirement through:
- Efficient data transport without retransmissions
- Proper sequence and timestamp management
- Adaptation to network conditions
- Support for real-time prioritization

## Best Practices

1. **Use SRTP always** - WebRTC enforces encryption automatically
2. **Monitor statistics** - Track packet loss, jitter, and bitrate
3. **Adapt to network conditions** - Adjust encoding based on stats
4. **Handle track replacement carefully** - Ensure proper cleanup
5. **Use transceivers for direction control** - More robust than track manipulation
6. **Test on various networks** - RTP performance varies significantly
7. **Implement error recovery** - Handle packet loss gracefully

## Related Resources

- [RTCRtpSender API](../api/rtcpeerconnection.md#rtcrtpsender)
- [RTCRtpReceiver API](../api/rtcpeerconnection.md#rtcrtpreceiver)
- [WebRTC Protocols](protocols.md)
- [RFC 3550 - RTP Specification](https://datatracker.ietf.org/doc/html/rfc3550)

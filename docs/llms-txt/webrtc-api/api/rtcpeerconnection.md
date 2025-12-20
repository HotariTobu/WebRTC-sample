# RTCPeerConnection API Reference

## Overview

The `RTCPeerConnection` interface represents a WebRTC connection between the local computer and a remote peer. It provides methods to connect to a remote peer, maintain and monitor the connection, and close it when no longer needed.

**Browser Support:** Baseline widely available since September 2017

## Constructor

```javascript
const pc = new RTCPeerConnection(configuration);
```

### Configuration Object

```javascript
const configuration = {
  iceServers: [
    {
      urls: 'stun:stun.l.google.com:19302'
    },
    {
      urls: 'turn:turn.example.com:3478',
      username: 'user',
      credential: 'password'
    }
  ],
  iceTransportPolicy: 'all',  // 'all' or 'relay'
  bundlePolicy: 'balanced',    // 'balanced', 'max-compat', or 'max-bundle'
  rtcpMuxPolicy: 'require',    // 'negotiate' or 'require'
  iceCandidatePoolSize: 0      // Number of ICE candidates to gather in advance
};
```

## Instance Properties

### Connection State

| Property | Type | Description |
|----------|------|-------------|
| `connectionState` | string (read-only) | Overall connection state: `new`, `connecting`, `connected`, `disconnected`, `failed`, `closed` |
| `iceConnectionState` | string (read-only) | ICE agent state: `new`, `checking`, `connected`, `completed`, `failed`, `disconnected`, `closed` |
| `iceGatheringState` | string (read-only) | ICE gathering state: `new`, `gathering`, `complete` |
| `signalingState` | string (read-only) | Signaling state: `stable`, `have-local-offer`, `have-remote-offer`, `have-local-pranswer`, `have-remote-pranswer`, `closed` |

### Session Descriptions

| Property | Type | Description |
|----------|------|-------------|
| `localDescription` | RTCSessionDescription (read-only) | Local session description (pending or current) |
| `remoteDescription` | RTCSessionDescription (read-only) | Remote session description (pending or current) |
| `currentLocalDescription` | RTCSessionDescription (read-only) | Currently negotiated local description |
| `currentRemoteDescription` | RTCSessionDescription (read-only) | Currently negotiated remote description |
| `pendingLocalDescription` | RTCSessionDescription (read-only) | Local description being negotiated |
| `pendingRemoteDescription` | RTCSessionDescription (read-only) | Remote description being negotiated |

### Other Properties

| Property | Type | Description |
|----------|------|-------------|
| `canTrickleIceCandidates` | boolean (read-only) | Whether remote peer supports trickle ICE |
| `sctp` | RTCSctpTransport (read-only) | SCTP transport for data channels |

## Core Methods

### Session Description Methods

#### createOffer()

Creates an SDP offer for initiating a connection:

```javascript
const offer = await pc.createOffer(options);
```

**Options:**
```javascript
{
  offerToReceiveAudio: true,  // Deprecated
  offerToReceiveVideo: true,  // Deprecated
  iceRestart: false,          // Trigger ICE restart
  voiceActivityDetection: true
}
```

**Returns:** Promise that resolves to `RTCSessionDescriptionInit`

#### createAnswer()

Creates an SDP answer in response to an offer:

```javascript
const answer = await pc.createAnswer(options);
```

**Returns:** Promise that resolves to `RTCSessionDescriptionInit`

#### setLocalDescription()

Sets the local session description:

```javascript
// Modern approach (automatically creates offer or answer)
await pc.setLocalDescription();

// Traditional approach
await pc.setLocalDescription(description);
```

**Parameters:**
- `description` (optional): `RTCSessionDescriptionInit` object

**Returns:** Promise

#### setRemoteDescription()

Sets the remote peer's session description:

```javascript
await pc.setRemoteDescription(description);
```

**Parameters:**
- `description`: `RTCSessionDescriptionInit` object

**Returns:** Promise

### Media Management Methods

#### addTrack()

Adds a media track to the connection:

```javascript
const sender = pc.addTrack(track, stream);
```

**Parameters:**
- `track`: MediaStreamTrack to send
- `stream` (optional): MediaStream the track belongs to

**Returns:** `RTCRtpSender`

**Example:**
```javascript
const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
stream.getTracks().forEach(track => {
  pc.addTrack(track, stream);
});
```

#### removeTrack()

Removes a media track:

```javascript
pc.removeTrack(sender);
```

**Parameters:**
- `sender`: `RTCRtpSender` to remove

#### addTransceiver()

Adds a transceiver (paired sender and receiver):

```javascript
const transceiver = pc.addTransceiver(trackOrKind, init);
```

**Parameters:**
- `trackOrKind`: MediaStreamTrack or string ('audio' or 'video')
- `init` (optional): Configuration object

**Example:**
```javascript
const transceiver = pc.addTransceiver('video', {
  direction: 'sendrecv',  // 'sendrecv', 'sendonly', 'recvonly', 'inactive'
  streams: [stream],
  sendEncodings: [
    { maxBitrate: 1000000 }
  ]
});
```

#### getSenders()

Returns all `RTCRtpSender` objects:

```javascript
const senders = pc.getSenders();
```

**Returns:** Array of `RTCRtpSender`

#### getReceivers()

Returns all `RTCRtpReceiver` objects:

```javascript
const receivers = pc.getReceivers();
```

**Returns:** Array of `RTCRtpReceiver`

#### getTransceivers()

Returns all `RTCRtpTransceiver` objects:

```javascript
const transceivers = pc.getTransceivers();
```

**Returns:** Array of `RTCRtpTransceiver`

### Data Channel Methods

#### createDataChannel()

Creates a data channel:

```javascript
const channel = pc.createDataChannel(label, options);
```

**Parameters:**
- `label`: String identifier for the channel
- `options` (optional): Configuration object

**Options:**
```javascript
{
  ordered: true,              // Guarantee in-order delivery
  maxPacketLifeTime: null,    // Max ms to attempt delivery
  maxRetransmits: null,       // Max retransmit attempts
  protocol: '',               // Sub-protocol name
  negotiated: false,          // Manual negotiation
  id: null                    // Channel ID (required if negotiated: true)
}
```

**Returns:** `RTCDataChannel`

### ICE Methods

#### addIceCandidate()

Adds an ICE candidate received from remote peer:

```javascript
await pc.addIceCandidate(candidate);
```

**Parameters:**
- `candidate`: `RTCIceCandidateInit` object or null

**Example:**
```javascript
await pc.addIceCandidate(new RTCIceCandidate(candidateData));
```

#### restartIce()

Triggers ICE restart on next negotiation:

```javascript
pc.restartIce();
```

### Configuration Methods

#### getConfiguration()

Returns current configuration:

```javascript
const config = pc.getConfiguration();
```

**Returns:** Configuration object

#### setConfiguration()

Updates configuration:

```javascript
pc.setConfiguration(configuration);
```

**Parameters:**
- `configuration`: Configuration object

### Statistics Methods

#### getStats()

Retrieves statistics about the connection:

```javascript
const stats = await pc.getStats(selector);
```

**Parameters:**
- `selector` (optional): MediaStreamTrack to get stats for

**Returns:** Promise that resolves to `RTCStatsReport`

**Example:**
```javascript
const stats = await pc.getStats();
stats.forEach(report => {
  console.log(report.type, report);

  if (report.type === 'inbound-rtp' && report.kind === 'video') {
    console.log('Packets received:', report.packetsReceived);
    console.log('Packets lost:', report.packetsLost);
    console.log('Jitter:', report.jitter);
  }
});
```

### Connection Management

#### close()

Closes the connection:

```javascript
pc.close();
```

**Note:** After calling close(), the connection cannot be reopened.

## Events

### Connection Events

#### connectionstatechange

Fired when overall connection state changes:

```javascript
pc.onconnectionstatechange = () => {
  console.log('Connection state:', pc.connectionState);
};
```

#### iceconnectionstatechange

Fired when ICE connection state changes:

```javascript
pc.oniceconnectionstatechange = () => {
  console.log('ICE connection state:', pc.iceConnectionState);

  if (pc.iceConnectionState === 'failed') {
    pc.restartIce();
  }
};
```

#### icegatheringstatechange

Fired when ICE gathering state changes:

```javascript
pc.onicegatheringstatechange = () => {
  console.log('ICE gathering state:', pc.iceGatheringState);
};
```

#### signalingstatechange

Fired when signaling state changes:

```javascript
pc.onsignalingstatechange = () => {
  console.log('Signaling state:', pc.signalingState);
};
```

### ICE Events

#### icecandidate

Fired when a new ICE candidate is discovered:

```javascript
pc.onicecandidate = (event) => {
  if (event.candidate) {
    // Send candidate to remote peer via signaling
    sendToRemote({
      type: 'candidate',
      candidate: event.candidate
    });
  } else {
    console.log('All ICE candidates gathered');
  }
};
```

#### icecandidateerror

Fired when ICE candidate gathering fails:

```javascript
pc.onicecandidateerror = (event) => {
  console.error('ICE candidate error:', event);
};
```

### Media Events

#### track

Fired when a new track is received:

```javascript
pc.ontrack = (event) => {
  console.log('Track received:', event.track.kind);

  const stream = event.streams[0];
  remoteVideo.srcObject = stream;
};
```

**Event properties:**
- `track`: The `MediaStreamTrack` received
- `streams`: Array of `MediaStream` objects
- `receiver`: The `RTCRtpReceiver`
- `transceiver`: The `RTCRtpTransceiver`

### Negotiation Events

#### negotiationneeded

Fired when renegotiation is required:

```javascript
pc.onnegotiationneeded = async () => {
  try {
    await pc.setLocalDescription();
    sendToRemote({
      type: 'offer',
      offer: pc.localDescription
    });
  } catch (err) {
    console.error('Negotiation failed:', err);
  }
};
```

### Data Channel Events

#### datachannel

Fired when remote peer creates a data channel:

```javascript
pc.ondatachannel = (event) => {
  const channel = event.channel;
  console.log('Data channel received:', channel.label);

  channel.onmessage = (event) => {
    console.log('Message:', event.data);
  };
};
```

## Static Methods

#### generateCertificate()

Generates a certificate for DTLS authentication:

```javascript
const certificate = await RTCPeerConnection.generateCertificate({
  name: 'RSASSA-PKCS1-v1_5',
  modulusLength: 2048,
  publicExponent: new Uint8Array([1, 0, 1]),
  hash: 'SHA-256'
});

const pc = new RTCPeerConnection({
  certificates: [certificate]
});
```

## Common Patterns

### Basic Connection Setup

```javascript
// Initiator
const pc = new RTCPeerConnection(config);

// Add local media
const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
stream.getTracks().forEach(track => pc.addTrack(track, stream));

// Handle ICE candidates
pc.onicecandidate = (event) => {
  if (event.candidate) {
    sendToRemote({ type: 'candidate', candidate: event.candidate });
  }
};

// Handle incoming tracks
pc.ontrack = (event) => {
  remoteVideo.srcObject = event.streams[0];
};

// Create offer
const offer = await pc.createOffer();
await pc.setLocalDescription(offer);
sendToRemote({ type: 'offer', offer: pc.localDescription });

// Handle answer
const answer = await receiveFromRemote();
await pc.setRemoteDescription(answer);
```

### Handling Remote Offer

```javascript
const pc = new RTCPeerConnection(config);

// Receive offer
const offer = await receiveFromRemote();
await pc.setRemoteDescription(offer);

// Add local media
const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
stream.getTracks().forEach(track => pc.addTrack(track, stream));

// Create answer
const answer = await pc.createAnswer();
await pc.setLocalDescription(answer);
sendToRemote({ type: 'answer', answer: pc.localDescription });
```

### Monitoring Connection Quality

```javascript
setInterval(async () => {
  const stats = await pc.getStats();

  stats.forEach(report => {
    if (report.type === 'inbound-rtp' && report.kind === 'video') {
      const packetsLost = report.packetsLost || 0;
      const packetsReceived = report.packetsReceived || 0;
      const lossRate = packetsLost / (packetsLost + packetsReceived);

      console.log('Video packet loss:', (lossRate * 100).toFixed(2) + '%');
      console.log('Video jitter:', report.jitter);
    }
  });
}, 5000);
```

## Best Practices

1. **Always provide ICE servers** - Include both STUN and TURN
2. **Handle all connection states** - Monitor for failures and disconnections
3. **Implement ICE restart** - Handle network changes gracefully
4. **Clean up properly** - Close connections and stop tracks
5. **Use getStats() for monitoring** - Track connection quality
6. **Handle errors** - All async methods can reject
7. **Don't modify SDP manually** - Let WebRTC handle it
8. **Use transceivers for complex scenarios** - Better control than addTrack
9. **Implement renegotiation** - Media can change during a call
10. **Test on real networks** - Development networks are too permissive

## Deprecated Methods

These methods still work but are deprecated:

- `addStream()` → Use `addTrack()` instead
- `removeStream()` → Use `removeTrack()` instead
- `createDTMFSender()` → Use `RTCRtpSender.dtmf` instead

## Related Resources

- [RTCDataChannel](rtcdatachannel.md)
- [MediaStream](mediastream.md)
- [getUserMedia](getusermedia.md)
- [Perfect Negotiation Pattern](../guides/perfect-negotiation.md)
- [Connectivity Guide](../concepts/connectivity.md)

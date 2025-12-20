# WebRTC Connectivity

WebRTC connectivity involves establishing peer-to-peer connections through a multi-step process of signaling, session description exchange, and ICE candidate negotiation.

## Signaling Process

**Signaling** is the mechanism for exchanging connection information between peers before establishing a WebRTC connection.

### Key Points

- WebRTC requires a **signaling channel** but doesn't define how it should work
- You can use any communication method: WebSocket, HTTP polling, email, carrier pigeon, etc.
- The signaling server acts as an intermediary to route messages between peers
- Once the connection is established, media flows peer-to-peer

### Information Exchanged During Signaling

1. **Offers** - Initial connection proposal from the calling peer
2. **Answers** - Response from the receiving peer
3. **ICE candidates** - Network connection methods discovered by each peer

## Session Descriptions (SDP)

Session descriptions are exchanged using the **Session Description Protocol (SDP)** format. They contain:

- Media types and formats (audio, video, data)
- Transfer protocols and ports
- IP addresses and connection information
- Codec information and parameters
- Bandwidth information
- Encryption keys (for DTLS/SRTP)

### Complete Offer/Answer Exchange Flow

```
1. Caller captures local media via MediaDevices.getUserMedia()
2. Caller creates RTCPeerConnection and calls addTrack()
3. Caller creates offer via createOffer()
4. Caller sets local description via setLocalDescription()
5. STUN servers generate ICE candidates
6. Caller sends offer through signaling server
7. Recipient receives offer and calls setRemoteDescription()
8. Recipient captures local media and adds tracks
9. Recipient creates answer via createAnswer()
10. Recipient calls setLocalDescription() with answer
11. Recipient sends answer through signaling server
12. Caller receives answer
13. Caller calls setRemoteDescription() with answer
→ Media begins to flow
```

## ICE Candidates

**ICE (Interactive Connectivity Establishment)** candidates describe available network connection methods. They're exchanged to allow peers to find the optimal connection path.

### Candidate Types

**UDP Candidates:**
- `host` - Direct IP address of remote peer
- `srflx` - Server reflexive (generated via STUN)
- `prflx` - Peer reflexive (from symmetric NAT)
- `relay` - Generated via TURN server

**TCP Candidates:**
- `active` - Initiates outbound connections
- `passive` - Receives incoming connections
- `so` - Simultaneous connection attempt

### ICE Candidate Gathering

ICE candidates are gathered automatically when you set a local description:

```javascript
pc.onicecandidate = (event) => {
  if (event.candidate) {
    // Send candidate to remote peer via signaling
    sendToSignalingServer({
      type: 'ice-candidate',
      candidate: event.candidate
    });
  }
};
```

## Description States

WebRTC maintains two types of descriptions for both local and remote peers:

### Current vs. Pending Descriptions

```javascript
// Current descriptions (active configuration in use)
pc.currentLocalDescription
pc.currentRemoteDescription

// Pending descriptions (proposed configuration under consideration)
pc.pendingLocalDescription
pc.pendingRemoteDescription

// General accessors (return pending if exists, else current)
pc.localDescription
pc.remoteDescription
```

**Current descriptions** represent the agreed-upon configuration currently in use for the connection.

**Pending descriptions** are proposed configurations being evaluated during negotiation or renegotiation.

## Connection States

### Signaling State

The signaling state indicates the state of the offer/answer negotiation process:

- `stable` - No offer/answer exchange in progress
- `have-local-offer` - Local peer has created an offer
- `have-remote-offer` - Remote peer has sent an offer
- `have-local-pranswer` - Local peer has sent a provisional answer
- `have-remote-pranswer` - Remote peer has sent a provisional answer
- `closed` - Connection is closed

### ICE Connection State

- `new` - ICE agent is gathering addresses
- `checking` - ICE agent is checking candidates
- `connected` - ICE agent has found a usable connection
- `completed` - ICE agent has finished gathering and checking
- `failed` - ICE agent failed to find a connection
- `disconnected` - Connection lost (may recover)
- `closed` - ICE agent shut down

### ICE Gathering State

- `new` - No ICE gathering started
- `gathering` - ICE agent is gathering candidates
- `complete` - ICE agent finished gathering

### Overall Connection State

- `new` - At least one transport is in "new" state
- `connecting` - One or more transports are connecting
- `connected` - All transports are connected or closed
- `disconnected` - At least one transport is disconnected
- `failed` - One or more transports failed
- `closed` - Connection is closed

## Error Handling

### ICE Rollback

Restores SDP to the last stable configuration when renegotiation fails:

```javascript
const rollbackDescription = { type: 'rollback' };
await pc.setLocalDescription(rollbackDescription);
```

A rollback automatically occurs when:
- A peer that sent an offer receives an offer from the remote peer
- Connection is in `have-local-offer` state and receives a remote offer

### ICE Restart

When network conditions change, ICE can be restarted while maintaining media flow:

```javascript
pc.oniceconnectionstatechange = () => {
  if (pc.iceConnectionState === "failed") {
    pc.restartIce();
  }
};
```

## End-of-Candidates Notification

Two ways to signal that all ICE candidates have been gathered:

### End of Current Generation

```javascript
const eocCandidate = new RTCIceCandidate({
  candidate: ""  // Empty string
});
await pc.addIceCandidate(eocCandidate);
```

### Complete End (Legacy)

Monitor the `iceGatheringState` instead:

```javascript
pc.onicegatheringstatechange = () => {
  if (pc.iceGatheringState === 'complete') {
    // All candidates gathered
  }
};
```

## Key WebRTC APIs for Connectivity

### Essential Methods

- `MediaDevices.getUserMedia()` - Capture local media
- `RTCPeerConnection.createOffer()` - Create connection offer
- `RTCPeerConnection.createAnswer()` - Create answer response
- `RTCPeerConnection.setLocalDescription()` - Set local SDP
- `RTCPeerConnection.setRemoteDescription()` - Set remote SDP
- `RTCPeerConnection.addTrack()` - Add media track
- `RTCPeerConnection.addIceCandidate()` - Add ICE candidate

### Events to Monitor

- `icecandidate` - New ICE candidate available
- `icegatheringstatechange` - ICE gathering state changed
- `iceconnectionstatechange` - ICE connection state changed
- `connectionstatechange` - Overall connection state changed
- `signalingstatechange` - Signaling state changed
- `negotiationneeded` - Renegotiation required

## Basic Connection Flow

```javascript
// Caller Side
const pc = new RTCPeerConnection(config);

// Add media tracks
const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
stream.getTracks().forEach(track => pc.addTrack(track, stream));

// Handle ICE candidates
pc.onicecandidate = (event) => {
  if (event.candidate) {
    signaling.send({ type: 'candidate', candidate: event.candidate });
  }
};

// Create and send offer
const offer = await pc.createOffer();
await pc.setLocalDescription(offer);
signaling.send({ type: 'offer', offer: pc.localDescription });

// Handle answer
signaling.on('answer', async (answer) => {
  await pc.setRemoteDescription(answer);
});

// Handle remote ICE candidates
signaling.on('candidate', async (candidate) => {
  await pc.addIceCandidate(candidate);
});
```

```javascript
// Callee Side
const pc = new RTCPeerConnection(config);

// Handle incoming offer
signaling.on('offer', async (offer) => {
  await pc.setRemoteDescription(offer);

  const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
  stream.getTracks().forEach(track => pc.addTrack(track, stream));

  const answer = await pc.createAnswer();
  await pc.setLocalDescription(answer);
  signaling.send({ type: 'answer', answer: pc.localDescription });
});

// Handle ICE candidates
pc.onicecandidate = (event) => {
  if (event.candidate) {
    signaling.send({ type: 'candidate', candidate: event.candidate });
  }
};

signaling.on('candidate', async (candidate) => {
  await pc.addIceCandidate(candidate);
});

// Handle incoming tracks
pc.ontrack = (event) => {
  remoteVideo.srcObject = event.streams[0];
};
```

## Best Practices

1. **Always handle errors** - Network conditions can fail at any stage
2. **Monitor connection states** - Implement reconnection logic
3. **Use trickle ICE** - Send candidates as they're discovered, don't wait
4. **Validate signaling messages** - Don't trust remote data
5. **Implement timeouts** - Don't wait forever for candidates or answers
6. **Handle renegotiation** - Media can change during a call
7. **Clean up resources** - Close tracks and connections when done

## Related Resources

- [Perfect Negotiation Pattern](../guides/perfect-negotiation.md)
- [Session Lifecycle](session-lifecycle.md)
- [WebRTC Protocols](protocols.md)

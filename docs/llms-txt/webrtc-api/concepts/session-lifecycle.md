# WebRTC Session Lifecycle

This document describes the complete lifecycle of a WebRTC session, from establishment through maintenance to teardown.

## Overview

A WebRTC session involves multiple stages:
1. Establishing the connection
2. Maintaining the connection
3. Handling network changes (ICE restart)
4. Closing the connection

## Establishing the Connection

### The Signaling Process

WebRTC sessions require **signaling** to exchange control information between peers. Importantly:

- **Signaling is not defined in the WebRTC specification**
- Developers choose their own signaling mechanism (WebSocket, XMPP, SIP, HTTPS with polling, etc.)
- The signaling server only routes messages; it doesn't need to understand WebRTC protocols

### Information Exchanged During Signaling

Three types of information must be exchanged:

1. **Control messages** - Setup, open, close, and error handling
2. **Connection information** - IP addresses and ports needed for peer communication (ICE candidates)
3. **Media capability negotiation** - Agreed-upon codecs and media formats (SDP)

### Signaling Sequence

The complete signaling process follows these steps:

1. Each peer creates an `RTCPeerConnection` object
2. Each peer establishes a handler for `icecandidate` events to send candidates to the other peer
3. Each peer establishes a handler for `track` events to receive remote media tracks
4. The caller creates a unique identifier/token for the session
5. Each peer connects to an agreed-upon signaling server
6. Each peer joins the WebRTC session (identified by the token)
7. Exchange session descriptions (offer/answer)
8. Exchange ICE candidates as they're discovered
9. Media begins flowing once connection is established

### Code Example: Basic Session Establishment

```javascript
// Both peers create a peer connection
const config = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'turn:turn.example.com', username: 'user', credential: 'pass' }
  ]
};
const pc = new RTCPeerConnection(config);

// Handle ICE candidates
pc.onicecandidate = (event) => {
  if (event.candidate) {
    signaling.send({
      type: 'candidate',
      candidate: event.candidate
    });
  }
};

// Handle incoming tracks
pc.ontrack = (event) => {
  remoteVideo.srcObject = event.streams[0];
};

// Caller: Create offer
const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
stream.getTracks().forEach(track => pc.addTrack(track, stream));

const offer = await pc.createOffer();
await pc.setLocalDescription(offer);
signaling.send({ type: 'offer', offer: pc.localDescription });

// Callee: Handle offer and create answer
signaling.on('offer', async (message) => {
  await pc.setRemoteDescription(message.offer);

  const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
  stream.getTracks().forEach(track => pc.addTrack(track, stream));

  const answer = await pc.createAnswer();
  await pc.setLocalDescription(answer);
  signaling.send({ type: 'answer', answer: pc.localDescription });
});

// Caller: Handle answer
signaling.on('answer', async (message) => {
  await pc.setRemoteDescription(message.answer);
});

// Both: Handle ICE candidates
signaling.on('candidate', async (message) => {
  await pc.addIceCandidate(message.candidate);
});
```

## Maintaining the Connection

### Monitoring Connection State

Monitor various state changes to maintain connection health:

```javascript
// Overall connection state
pc.onconnectionstatechange = () => {
  console.log('Connection state:', pc.connectionState);
  switch (pc.connectionState) {
    case 'connected':
      console.log('Peers connected successfully');
      break;
    case 'disconnected':
      console.log('Connection lost, may reconnect');
      break;
    case 'failed':
      console.log('Connection failed');
      handleConnectionFailure();
      break;
    case 'closed':
      console.log('Connection closed');
      break;
  }
};

// ICE connection state
pc.oniceconnectionstatechange = () => {
  console.log('ICE connection state:', pc.iceConnectionState);
  if (pc.iceConnectionState === 'failed') {
    handleIceFailure();
  }
};

// Signaling state
pc.onsignalingstatechange = () => {
  console.log('Signaling state:', pc.signalingState);
};

// ICE gathering state
pc.onicegatheringstatechange = () => {
  console.log('ICE gathering state:', pc.iceGatheringState);
};
```

### Renegotiation

Media characteristics may change during a session (e.g., adding/removing tracks, changing resolution). This requires renegotiation:

```javascript
// Triggered automatically when renegotiation is needed
pc.onnegotiationneeded = async () => {
  try {
    await pc.setLocalDescription(await pc.createOffer());
    signaling.send({
      type: 'offer',
      offer: pc.localDescription
    });
  } catch (err) {
    console.error('Renegotiation failed:', err);
  }
};

// Handle renegotiation offer
signaling.on('offer', async (message) => {
  try {
    await pc.setRemoteDescription(message.offer);
    await pc.setLocalDescription(await pc.createAnswer());
    signaling.send({
      type: 'answer',
      answer: pc.localDescription
    });
  } catch (err) {
    console.error('Failed to handle renegotiation:', err);
  }
});
```

## ICE Restart During Connection

When network conditions change (e.g., switching from cellular to Wi-Fi), the ICE agent may perform an **ICE restart**. This renegotiates the connection while maintaining media flow on the original connection until a new one is established.

### When to Restart ICE

- Connection state becomes `failed`
- ICE connection state becomes `failed` or `disconnected` for extended period
- Network interface changes (mobile to WiFi, VPN connect/disconnect)
- User manually triggers reconnection

### ICE Restart Implementation

```javascript
pc.oniceconnectionstatechange = () => {
  if (pc.iceConnectionState === "failed") {
    // Optionally update configuration
    const restartConfig = {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'turn:turn.example.com', username: 'user', credential: 'newpass' }
      ]
    };
    pc.setConfiguration(restartConfig);

    // Trigger ICE restart
    pc.restartIce();
  }
};
```

### How ICE Restart Works

1. Call `RTCPeerConnection.restartIce()` to trigger restart
2. This adds the `iceRestart` flag to the next `createOffer()` call
3. New ICE username fragment (ufrag) and password are generated
4. The offer is sent to the remote peer via signaling
5. The answerer automatically detects new ufrag/password values and begins ICE restart
6. New ICE candidates are gathered and exchanged
7. Connection switches to new candidate pair when ready
8. Old connection is closed

**Important:** Browser support for ICE restart varies based on network conditions and implementation.

## Closing the Connection

### Graceful Shutdown

Properly clean up resources when closing a connection:

```javascript
function closeConnection() {
  // Stop all local media tracks
  if (localStream) {
    localStream.getTracks().forEach(track => track.stop());
  }

  // Stop all remote media tracks
  if (remoteVideo.srcObject) {
    remoteVideo.srcObject.getTracks().forEach(track => track.stop());
  }

  // Remove event handlers to prevent memory leaks
  pc.onicecandidate = null;
  pc.ontrack = null;
  pc.onnegotiationneeded = null;
  pc.oniceconnectionstatechange = null;
  pc.onconnectionstatechange = null;
  pc.onsignalingstatechange = null;
  pc.onicegatheringstatechange = null;

  // Close data channels if any
  if (dataChannel) {
    dataChannel.close();
  }

  // Close the peer connection
  pc.close();

  // Clear video elements
  localVideo.srcObject = null;
  remoteVideo.srcObject = null;

  // Notify remote peer via signaling
  signaling.send({ type: 'hangup' });
}

// Handle remote hangup
signaling.on('hangup', () => {
  closeConnection();
});
```

### Handling Unexpected Disconnections

```javascript
// Implement reconnection logic
let reconnectAttempts = 0;
const MAX_RECONNECT_ATTEMPTS = 3;

pc.onconnectionstatechange = () => {
  if (pc.connectionState === 'disconnected') {
    if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
      reconnectAttempts++;
      console.log(`Attempting reconnection ${reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS}`);

      // Try ICE restart first
      pc.restartIce();

      // Set timeout for complete renegotiation if ICE restart fails
      setTimeout(() => {
        if (pc.connectionState === 'disconnected') {
          triggerRenegotiation();
        }
      }, 5000);
    } else {
      console.log('Max reconnection attempts reached');
      closeConnection();
      showErrorMessage('Connection lost');
    }
  } else if (pc.connectionState === 'connected') {
    reconnectAttempts = 0; // Reset counter on successful connection
  } else if (pc.connectionState === 'failed') {
    closeConnection();
    showErrorMessage('Connection failed');
  }
};
```

## Session State Diagram

```
[New Session]
     |
     v
[Create PeerConnection] --> Configure ICE servers
     |
     v
[Add Media Tracks]
     |
     v
[Create Offer/Answer] --> Exchange via Signaling
     |
     v
[ICE Gathering] --> Exchange candidates
     |
     v
[ICE Checking] --> Test connectivity
     |
     v
[Connected] <--> [Renegotiation if needed]
     |             ^
     |             |
     v             |
[Network Change] --+ (ICE Restart)
     |
     v
[Disconnected] --> Attempt Recovery
     |
     +---> [Reconnected]
     |
     v
[Failed/Closed]
```

## Best Practices

1. **Always provide both STUN and TURN servers** - Ensures connectivity across all network types
2. **Implement proper cleanup** - Stop tracks and remove event handlers
3. **Handle all connection states** - Don't assume connections stay stable
4. **Implement reconnection logic** - Networks are unreliable
5. **Monitor connection quality** - Use `getStats()` to track metrics
6. **Notify remote peer on close** - Send hangup message via signaling
7. **Set timeouts** - Don't wait indefinitely for connections or candidates
8. **Test on real networks** - Development networks are often too permissive

## Common Issues and Solutions

### Connection Never Establishes

- **Check STUN/TURN configuration** - Incorrect server URLs are common
- **Verify signaling** - Ensure offers/answers/candidates are being exchanged
- **Test ICE candidate gathering** - Log candidates to verify they're being generated
- **Check firewall rules** - Some corporate networks block WebRTC

### Connection Drops Frequently

- **Implement ICE restart** - Handle network changes gracefully
- **Use reliable TURN servers** - Consider running your own
- **Monitor connection stats** - Identify patterns in disconnections
- **Implement heartbeat** - Detect dead connections early

### Media Quality Issues

- **Check bandwidth** - Use bandwidth constraints in SDP
- **Monitor packet loss** - Use `getStats()` to track metrics
- **Implement adaptive bitrate** - Adjust quality based on network conditions
- **Consider using simulcast** - Allow receivers to choose quality

## Related Resources

- [Connectivity Guide](connectivity.md)
- [Perfect Negotiation Pattern](../guides/perfect-negotiation.md)
- [Signaling and Video Calling](../guides/signaling-video-calling.md)

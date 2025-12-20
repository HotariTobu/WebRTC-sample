# Signaling and Video Calling

This comprehensive tutorial demonstrates how to build a two-way video calling application using WebRTC with a signaling server.

## Overview

WebRTC enables peer-to-peer media exchange, but requires a signaling server to help peers discover each other and negotiate connections. This guide covers both server and client implementation.

## Architecture

```
Peer 1 (Browser) ←→ Signaling Server ←→ Peer 2 (Browser)
         ↓                                      ↓
      WebRTC Connection (P2P media after negotiation)
```

### Components

- **Signaling Server**: Routes discovery and negotiation messages between peers
- **WebSocket Connection**: Real-time bidirectional communication channel
- **RTCPeerConnection**: Handles peer-to-peer media exchange
- **Media Streams**: Audio/video captured from user devices

## Signaling Protocol

### Message Types

#### 1. Video Offer/Answer (Session Description Exchange)

```javascript
{
  type: "video-offer" | "video-answer",
  name: "caller_username",
  target: "callee_username",
  sdp: RTCSessionDescription  // SDP object/string
}
```

#### 2. ICE Candidate Exchange

```javascript
{
  type: "new-ice-candidate",
  target: "peer_username",
  candidate: RTCIceCandidate  // ICE candidate object/string
}
```

#### 3. Call Termination

```javascript
{
  type: "hang-up",
  name: "username",
  target: "peer_username"
}
```

## Server Implementation

### Basic WebSocket Signaling Server

```javascript
// Node.js with ws library
const WebSocket = require('ws');
const wss = new WebSocket.Server({ port: 6503 });

const connectionArray = [];

wss.on('connection', (ws) => {
  console.log('Client connected');

  ws.on('message', (message) => {
    const msg = JSON.parse(message);

    // Handle different message types
    switch (msg.type) {
      case 'username':
        // Store username with connection
        ws.username = msg.name;
        connectionArray.push(ws);
        break;

      case 'video-offer':
      case 'video-answer':
      case 'new-ice-candidate':
      case 'hang-up':
        // Forward to target user
        sendToOneUser(msg.target, message);
        break;
    }
  });

  ws.on('close', () => {
    // Remove from connection array
    const index = connectionArray.indexOf(ws);
    if (index > -1) {
      connectionArray.splice(index, 1);
    }
  });
});

function sendToOneUser(target, msgString) {
  const connection = connectionArray.find(conn => conn.username === target);
  if (connection && connection.readyState === WebSocket.OPEN) {
    connection.send(msgString);
  }
}

console.log('Signaling server running on port 6503');
```

### Enhanced Server with Room Support

```javascript
const rooms = new Map(); // roomId -> Set of connections

function joinRoom(ws, roomId, username) {
  if (!rooms.has(roomId)) {
    rooms.set(roomId, new Set());
  }

  ws.roomId = roomId;
  ws.username = username;
  rooms.get(roomId).add(ws);

  // Notify other users in room
  broadcastToRoom(roomId, {
    type: 'user-joined',
    username: username
  }, ws);
}

function broadcastToRoom(roomId, message, excludeWs = null) {
  const room = rooms.get(roomId);
  if (!room) return;

  const msgString = JSON.stringify(message);
  room.forEach(ws => {
    if (ws !== excludeWs && ws.readyState === WebSocket.OPEN) {
      ws.send(msgString);
    }
  });
}
```

## Client Implementation

### HTML Structure

```html
<!DOCTYPE html>
<html>
<head>
  <title>WebRTC Video Call</title>
  <style>
    .camera-box {
      position: relative;
      width: 100%;
      max-width: 800px;
    }

    video {
      width: 100%;
      background: black;
    }

    #received_video {
      width: 100%;
    }

    #local_video {
      position: absolute;
      bottom: 10px;
      right: 10px;
      width: 200px;
      border: 2px solid white;
    }

    #hangup-button {
      margin-top: 10px;
      padding: 10px 20px;
      font-size: 16px;
    }
  </style>
</head>
<body>
  <div class="camera-box">
    <video id="received_video" autoplay></video>
    <video id="local_video" autoplay muted></video>
    <button id="hangup-button" disabled>Hang Up</button>
  </div>

  <div id="user-list"></div>

  <script src="client.js"></script>
</body>
</html>
```

### Client JavaScript

#### 1. Setup and Configuration

```javascript
const myUsername = prompt('Enter your username:');
let targetUsername = null;
let myPeerConnection = null;
let connection = null; // WebSocket connection

const mediaConstraints = {
  audio: true,
  video: true
};

// Connect to signaling server
function connect() {
  connection = new WebSocket('ws://localhost:6503');

  connection.onopen = () => {
    console.log('Connected to signaling server');
    sendToServer({
      type: 'username',
      name: myUsername
    });
  };

  connection.onmessage = (evt) => {
    const msg = JSON.parse(evt.data);
    handleSignalingMessage(msg);
  };

  connection.onerror = (err) => {
    console.error('WebSocket error:', err);
  };
}

function sendToServer(msg) {
  const msgJSON = JSON.stringify(msg);
  connection.send(msgJSON);
}

connect();
```

#### 2. Initiating a Call

```javascript
function invite(targetUser) {
  // Don't start if already in a call
  if (myPeerConnection) {
    alert('You already have an active call!');
    return;
  }

  if (targetUser === myUsername) {
    alert("You can't call yourself!");
    return;
  }

  targetUsername = targetUser;

  console.log(`Inviting ${targetUsername}`);

  // Create peer connection
  createPeerConnection();

  // Get local media
  navigator.mediaDevices.getUserMedia(mediaConstraints)
    .then((localStream) => {
      document.getElementById('local_video').srcObject = localStream;

      // Add tracks to peer connection
      localStream.getTracks().forEach((track) => {
        myPeerConnection.addTrack(track, localStream);
      });
    })
    .catch(handleGetUserMediaError);
}
```

#### 3. Creating the Peer Connection

```javascript
function createPeerConnection() {
  myPeerConnection = new RTCPeerConnection({
    iceServers: [
      {
        urls: 'stun:stun.l.google.com:19302'
      }
    ]
  });

  // Set up event handlers
  myPeerConnection.onicecandidate = handleICECandidateEvent;
  myPeerConnection.ontrack = handleTrackEvent;
  myPeerConnection.onnegotiationneeded = handleNegotiationNeededEvent;
  myPeerConnection.onremovetrack = handleRemoveTrackEvent;
  myPeerConnection.oniceconnectionstatechange = handleICEConnectionStateChangeEvent;
  myPeerConnection.onicegatheringstatechange = handleICEGatheringStateChangeEvent;
  myPeerConnection.onsignalingstatechange = handleSignalingStateChangeEvent;
}
```

#### 4. Negotiation - Creating and Sending Offer

```javascript
function handleNegotiationNeededEvent() {
  console.log('Negotiation needed');

  myPeerConnection.createOffer()
    .then((offer) => {
      return myPeerConnection.setLocalDescription(offer);
    })
    .then(() => {
      sendToServer({
        name: myUsername,
        target: targetUsername,
        type: 'video-offer',
        sdp: myPeerConnection.localDescription
      });
    })
    .catch((err) => {
      console.error('Error during offer creation:', err);
    });
}
```

#### 5. Handling Incoming Video Offer

```javascript
function handleVideoOfferMsg(msg) {
  console.log('Received video offer from', msg.name);

  let localStream = null;
  targetUsername = msg.name;

  // Create peer connection
  createPeerConnection();

  // Set remote description
  const desc = new RTCSessionDescription(msg.sdp);

  myPeerConnection.setRemoteDescription(desc)
    .then(() => {
      return navigator.mediaDevices.getUserMedia(mediaConstraints);
    })
    .then((stream) => {
      localStream = stream;
      document.getElementById('local_video').srcObject = localStream;

      localStream.getTracks().forEach((track) => {
        myPeerConnection.addTrack(track, localStream);
      });
    })
    .then(() => {
      return myPeerConnection.createAnswer();
    })
    .then((answer) => {
      return myPeerConnection.setLocalDescription(answer);
    })
    .then(() => {
      sendToServer({
        name: myUsername,
        target: targetUsername,
        type: 'video-answer',
        sdp: myPeerConnection.localDescription
      });
    })
    .catch(handleGetUserMediaError);
}
```

#### 6. Handling Video Answer

```javascript
function handleVideoAnswerMsg(msg) {
  console.log('Received video answer from', msg.name);

  const desc = new RTCSessionDescription(msg.sdp);
  myPeerConnection.setRemoteDescription(desc)
    .catch((err) => {
      console.error('Error setting remote description:', err);
    });
}
```

#### 7. ICE Candidate Exchange

```javascript
// Send ICE candidates
function handleICECandidateEvent(event) {
  if (event.candidate) {
    console.log('Sending ICE candidate');
    sendToServer({
      type: 'new-ice-candidate',
      target: targetUsername,
      candidate: event.candidate
    });
  }
}

// Receive ICE candidates
function handleNewICECandidateMsg(msg) {
  console.log('Received ICE candidate');

  const candidate = new RTCIceCandidate(msg.candidate);

  myPeerConnection.addIceCandidate(candidate)
    .catch((err) => {
      console.error('Error adding ICE candidate:', err);
    });
}
```

#### 8. Receiving Remote Video

```javascript
function handleTrackEvent(event) {
  console.log('Received remote track');

  const remoteVideo = document.getElementById('received_video');
  remoteVideo.srcObject = event.streams[0];

  document.getElementById('hangup-button').disabled = false;
}
```

#### 9. Handling Track Removal

```javascript
function handleRemoveTrackEvent(event) {
  console.log('Track removed');

  const stream = document.getElementById('received_video').srcObject;
  const trackList = stream.getTracks();

  if (trackList.length === 0) {
    closeVideoCall();
  }
}
```

#### 10. Ending the Call

```javascript
function hangUpCall() {
  console.log('Hanging up call');

  closeVideoCall();

  sendToServer({
    name: myUsername,
    target: targetUsername,
    type: 'hang-up'
  });
}

function closeVideoCall() {
  const remoteVideo = document.getElementById('received_video');
  const localVideo = document.getElementById('local_video');

  if (myPeerConnection) {
    // Remove event handlers
    myPeerConnection.ontrack = null;
    myPeerConnection.onremovetrack = null;
    myPeerConnection.onicecandidate = null;
    myPeerConnection.oniceconnectionstatechange = null;
    myPeerConnection.onsignalingstatechange = null;
    myPeerConnection.onicegatheringstatechange = null;
    myPeerConnection.onnegotiationneeded = null;

    // Stop all remote tracks
    if (remoteVideo.srcObject) {
      remoteVideo.srcObject.getTracks().forEach((track) => track.stop());
    }

    // Stop all local tracks
    if (localVideo.srcObject) {
      localVideo.srcObject.getTracks().forEach((track) => track.stop());
    }

    // Close connection
    myPeerConnection.close();
    myPeerConnection = null;
  }

  // Clear video elements
  remoteVideo.removeAttribute('src');
  remoteVideo.removeAttribute('srcObject');
  localVideo.removeAttribute('src');
  localVideo.removeAttribute('srcObject');

  document.getElementById('hangup-button').disabled = true;
  targetUsername = null;
}

// Handle remote hangup
function handleHangUpMsg(msg) {
  console.log('Remote peer hung up');
  closeVideoCall();
}
```

#### 11. State Change Handlers

```javascript
function handleICEConnectionStateChangeEvent(event) {
  console.log('ICE connection state:', myPeerConnection.iceConnectionState);

  switch (myPeerConnection.iceConnectionState) {
    case 'closed':
    case 'failed':
      closeVideoCall();
      break;
  }
}

function handleSignalingStateChangeEvent(event) {
  console.log('Signaling state:', myPeerConnection.signalingState);

  switch (myPeerConnection.signalingState) {
    case 'closed':
      closeVideoCall();
      break;
  }
}

function handleICEGatheringStateChangeEvent(event) {
  console.log('ICE gathering state:', myPeerConnection.iceGatheringState);
}
```

#### 12. Message Router

```javascript
function handleSignalingMessage(msg) {
  switch (msg.type) {
    case 'video-offer':
      handleVideoOfferMsg(msg);
      break;

    case 'video-answer':
      handleVideoAnswerMsg(msg);
      break;

    case 'new-ice-candidate':
      handleNewICECandidateMsg(msg);
      break;

    case 'hang-up':
      handleHangUpMsg(msg);
      break;

    default:
      console.log('Unknown message type:', msg.type);
  }
}
```

#### 13. Error Handling

```javascript
function handleGetUserMediaError(err) {
  console.error('getUserMedia error:', err);

  switch (err.name) {
    case 'NotFoundError':
      alert('No camera/microphone found on this device.');
      break;

    case 'SecurityError':
    case 'PermissionDeniedError':
      // Do nothing; this is the same as the user canceling
      break;

    case 'NotAllowedError':
      alert('Permission to use camera/microphone was denied.');
      break;

    default:
      alert('Error accessing media devices: ' + err.message);
      break;
  }

  closeVideoCall();
}
```

## Call Flow Diagram

```
Caller Side                 Signaling Server              Callee Side
    |                              |                           |
    |---(1) Click "Call"------→   |                           |
    |     createPeerConnection()   |                           |
    |     getUserMedia()           |                           |
    |                              |                           |
    |---(2) video-offer-------────→|----(2) video-offer----→  |
    |                              |     handleVideoOfferMsg()
    |                              |     setRemoteDescription()
    |                              |     getUserMedia()
    |                              |     createAnswer()
    |                              |                           |
    |←------(3) ICE candidates-----|-←----(3) ICE cands-------|
    |     (exchanged continuously) |     (via server)         |
    |                              |                           |
    |←-----(4) video-answer--------|-←---(4) video-answer-----|
    |     handleVideoAnswerMsg()   |                           |
    |     setRemoteDescription()   |                           |
    |                              |                           |
    |←-------(5) More ICE------→  |-←------(5) More ICE---→  |
    |     Media flows P2P          |    Media flows P2P        |
    |                              |                           |
    |---(6) hang-up-----------────→|----(6) hang-up--------→  |
    |     closeVideoCall()         |     closeVideoCall()      |
```

## Required Event Handlers

| Event | Purpose | Handler |
|-------|---------|---------|
| `onicecandidate` | Send ICE candidates to peer | `handleICECandidateEvent` |
| `ontrack` | Receive remote media streams | `handleTrackEvent` |
| `onnegotiationneeded` | Start offer/answer exchange | `handleNegotiationNeededEvent` |
| `onremovetrack` | Handle track removal | `handleRemoveTrackEvent` |
| `oniceconnectionstatechange` | Monitor connection health | `handleICEConnectionStateChangeEvent` |
| `onicegatheringstatechange` | Monitor ICE gathering | `handleICEGatheringStateChangeEvent` |
| `onsignalingstatechange` | Monitor signaling state | `handleSignalingStateChangeEvent` |

## Best Practices

1. **Order matters**: Always call `setRemoteDescription()` before `addIceCandidate()`
2. **Early media**: You can add tracks before ICE is fully negotiated
3. **Trickle ICE**: Send candidates as discovered, don't wait for all
4. **Don't inspect SDP**: Let WebRTC handle SDP formatting
5. **Use STUN/TURN**: Essential for real-world deployments
6. **Clean up properly**: Stop tracks and close connections
7. **Handle errors**: Network conditions are unpredictable
8. **Validate messages**: Don't trust data from signaling server
9. **Implement timeouts**: Don't wait forever for responses
10. **Test on mobile**: Different constraints and behaviors

## Production Considerations

### Security

```javascript
// Use secure WebSocket in production
const connection = new WebSocket('wss://your-domain.com:443');

// Validate all incoming messages
function validateMessage(msg) {
  if (!msg.type || !msg.name) {
    throw new Error('Invalid message format');
  }
  // Add more validation as needed
}
```

### TURN Server Configuration

```javascript
const config = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    {
      urls: 'turn:turn.example.com:3478',
      username: 'user',
      credential: 'password'
    }
  ],
  iceCandidatePoolSize: 10
};
```

### Connection Quality Monitoring

```javascript
async function monitorConnectionQuality() {
  const stats = await myPeerConnection.getStats();

  stats.forEach(report => {
    if (report.type === 'inbound-rtp' && report.kind === 'video') {
      console.log('Packets lost:', report.packetsLost);
      console.log('Jitter:', report.jitter);
      console.log('Bytes received:', report.bytesReceived);
    }
  });
}

setInterval(monitorConnectionQuality, 5000);
```

## Resources

- **Live Demo**: https://webrtc-from-chat.onrender.com
- **Full Source Code**: https://github.com/bsmth/examples/tree/main/webrtc-from-chat
- **RFC 8445**: ICE Protocol Specification

## Related Guides

- [Perfect Negotiation Pattern](perfect-negotiation.md)
- [Session Lifecycle](../concepts/session-lifecycle.md)
- [Connectivity](../concepts/connectivity.md)

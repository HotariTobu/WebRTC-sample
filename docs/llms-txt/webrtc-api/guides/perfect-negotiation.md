# Perfect Negotiation Pattern

## Overview

Perfect negotiation is a recommended design pattern for WebRTC peer connection negotiation that simplifies the implementation by separating negotiation logic from the rest of your application. The same code works for both the caller and callee, eliminating the need for role-specific logic.

## Key Concepts

Perfect negotiation assigns each peer a **polite/impolite role** that is independent of the WebRTC connection state:

### Polite Peer
- Uses ICE rollback to prevent collisions
- Drops its own offers if colliding offers arrive from the other peer
- Always defers to the impolite peer during conflicts

### Impolite Peer
- Always ignores incoming offers that collide with its own
- Wins any collision scenario
- Never performs rollback

This role assignment prevents deadlocks and makes error conditions predictable.

## Advantages of Perfect Negotiation

1. **Identical code for both peers** - No caller/callee distinction in application logic
2. **Prevents race conditions** - Uses `makingOffer` flag instead of relying on `signalingState`
3. **Handles collisions automatically** - Polite/impolite roles eliminate deadlocks
4. **Simplified error handling** - Predictable behavior when offers collide
5. **Clean separation** - Negotiation logic is independent from application code
6. **Robust renegotiation** - Works seamlessly for adding/removing tracks

## Complete Implementation

### 1. Create Signaling and Peer Connections

```javascript
const config = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
};

const signaler = new SignalingChannel(); // Your signaling implementation
const pc = new RTCPeerConnection(config);

// Determine if this peer is polite
const polite = /* determine based on your logic (e.g., user ID comparison) */;
```

### 2. Connect to Remote Peer

```javascript
const constraints = { audio: true, video: true };
const selfVideo = document.querySelector("video.self-view");
const remoteVideo = document.querySelector("video.remote-view");

async function start() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia(constraints);

    // Add tracks to peer connection
    for (const track of stream.getTracks()) {
      pc.addTrack(track, stream);
    }

    // Display local video
    selfVideo.srcObject = stream;
  } catch (err) {
    console.error('Failed to get media:', err);
  }
}
```

### 3. Handle Incoming Tracks

```javascript
pc.ontrack = ({ track, streams }) => {
  // Wait for track to unmute before displaying
  track.onunmute = () => {
    // Avoid setting srcObject multiple times
    if (remoteVideo.srcObject) {
      return;
    }
    remoteVideo.srcObject = streams[0];
  };
};
```

### 4. Perfect Negotiation Logic

#### Handle `negotiationneeded` Event

```javascript
let makingOffer = false;

pc.onnegotiationneeded = async () => {
  try {
    makingOffer = true;
    await pc.setLocalDescription(); // Creates offer automatically
    signaler.send({ description: pc.localDescription });
  } catch (err) {
    console.error('Negotiation failed:', err);
  } finally {
    makingOffer = false;
  }
};
```

**Key points:**
- `setLocalDescription()` without arguments creates an offer automatically
- `makingOffer` flag prevents race conditions
- Always set flag in `finally` block to ensure cleanup

#### Handle Outgoing ICE Candidates

```javascript
pc.onicecandidate = ({ candidate }) => {
  signaler.send({ candidate });
};
```

#### Handle Incoming Signaling Messages

This is the core of perfect negotiation:

```javascript
let ignoreOffer = false;
let isSettingRemoteAnswerPending = false;

signaler.onmessage = async ({ data: { description, candidate } }) => {
  try {
    if (description) {
      // Determine if we can accept an offer
      const readyForOffer =
        !makingOffer &&
        (pc.signalingState === "stable" || isSettingRemoteAnswerPending);

      const offerCollision = description.type === "offer" && !readyForOffer;

      // Impolite peer ignores collision offers
      ignoreOffer = !polite && offerCollision;
      if (ignoreOffer) {
        return;
      }

      // Track if we're setting a remote answer
      isSettingRemoteAnswerPending = description.type === "answer";
      await pc.setRemoteDescription(description);
      isSettingRemoteAnswerPending = false;

      // If we received an offer, create and send answer
      if (description.type === "offer") {
        await pc.setLocalDescription(); // Creates answer automatically
        signaler.send({ description: pc.localDescription });
      }
    } else if (candidate) {
      try {
        await pc.addIceCandidate(candidate);
      } catch (err) {
        // Ignore errors from candidates that belong to ignored offers
        if (!ignoreOffer) {
          throw err;
        }
      }
    }
  } catch (err) {
    console.error('Signaling message handling failed:', err);
  }
};
```

**Critical logic explained:**

1. **`readyForOffer`**: True when we're in a stable state and not making an offer
2. **`offerCollision`**: Detected when we receive an offer but aren't ready for one
3. **`ignoreOffer`**: Impolite peer ignores colliding offers; polite peer accepts them
4. **`isSettingRemoteAnswerPending`**: Prevents race conditions during answer processing
5. **ICE candidate error handling**: Ignore errors for candidates from ignored offers

## How Collision Handling Works

### Scenario: Both Peers Send Offers Simultaneously

**Without perfect negotiation:**
```
Peer A sends offer →
                     ← Peer B sends offer
Both receive offers while already having sent offers
Result: Deadlock or unpredictable behavior
```

**With perfect negotiation:**
```
Polite peer sends offer →
                        ← Impolite peer sends offer
Polite peer: "I see a collision. Rolling back my offer, accepting theirs."
Impolite peer: "I see a collision. Ignoring their offer, keeping mine."
Result: Impolite peer's offer wins, negotiation proceeds cleanly
```

### State Flow During Collision

**Polite Peer:**
1. Makes offer, sets `makingOffer = true`
2. Receives remote offer while `makingOffer = true`
3. Detects collision (`offerCollision = true`)
4. Accepts remote offer anyway (`ignoreOffer = false` because polite)
5. Implicit rollback occurs via `setRemoteDescription()`
6. Creates answer to remote offer
7. Negotiation completes successfully

**Impolite Peer:**
1. Makes offer, sets `makingOffer = true`
2. Receives remote offer while `makingOffer = true`
3. Detects collision (`offerCollision = true`)
4. Ignores remote offer (`ignoreOffer = true` because impolite)
5. Waits for remote peer's answer to its offer
6. Receives answer, completes negotiation

## Determining Polite/Impolite Roles

Choose roles based on some consistent, predetermined criteria:

```javascript
// Method 1: Based on user ID comparison
const polite = myUserId < remoteUserId;

// Method 2: Based on who initiated the call
const polite = !isCaller;

// Method 3: Random but communicated via signaling
const polite = await signaler.negotiateRole();

// Method 4: Server assigns roles
const polite = signalingServer.assignedRole === 'polite';
```

**Important:** Both peers must agree on who is polite and who is impolite. This should be determined before any offer/answer exchange.

## Complete Example with Error Handling

```javascript
class PerfectNegotiationPeer {
  constructor(signaler, polite) {
    this.pc = new RTCPeerConnection({
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }]
    });
    this.signaler = signaler;
    this.polite = polite;
    this.makingOffer = false;
    this.ignoreOffer = false;
    this.isSettingRemoteAnswerPending = false;

    this.setupEventHandlers();
  }

  setupEventHandlers() {
    // Handle negotiation
    this.pc.onnegotiationneeded = async () => {
      try {
        this.makingOffer = true;
        await this.pc.setLocalDescription();
        this.signaler.send({ description: this.pc.localDescription });
      } catch (err) {
        console.error('Negotiation error:', err);
      } finally {
        this.makingOffer = false;
      }
    };

    // Handle ICE candidates
    this.pc.onicecandidate = ({ candidate }) => {
      this.signaler.send({ candidate });
    };

    // Handle incoming tracks
    this.pc.ontrack = ({ track, streams }) => {
      track.onunmute = () => {
        if (!remoteVideo.srcObject) {
          remoteVideo.srcObject = streams[0];
        }
      };
    };

    // Handle incoming messages
    this.signaler.onmessage = async ({ data: { description, candidate } }) => {
      try {
        if (description) {
          const readyForOffer =
            !this.makingOffer &&
            (this.pc.signalingState === "stable" ||
             this.isSettingRemoteAnswerPending);

          const offerCollision = description.type === "offer" && !readyForOffer;

          this.ignoreOffer = !this.polite && offerCollision;
          if (this.ignoreOffer) {
            return;
          }

          this.isSettingRemoteAnswerPending = description.type === "answer";
          await this.pc.setRemoteDescription(description);
          this.isSettingRemoteAnswerPending = false;

          if (description.type === "offer") {
            await this.pc.setLocalDescription();
            this.signaler.send({ description: this.pc.localDescription });
          }
        } else if (candidate) {
          try {
            await this.pc.addIceCandidate(candidate);
          } catch (err) {
            if (!this.ignoreOffer) {
              throw err;
            }
          }
        }
      } catch (err) {
        console.error('Message handling error:', err);
      }
    };
  }

  async start(constraints) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      stream.getTracks().forEach(track => this.pc.addTrack(track, stream));
      selfVideo.srcObject = stream;
    } catch (err) {
      console.error('Failed to start media:', err);
    }
  }

  close() {
    this.pc.close();
  }
}

// Usage
const signaler = new SignalingChannel();
const peer = new PerfectNegotiationPeer(signaler, myUserId < remoteUserId);
await peer.start({ audio: true, video: true });
```

## Comparison: Traditional vs. Perfect Negotiation

### Traditional Approach

```javascript
// Caller code
async function callUser(userId) {
  const offer = await pc.createOffer();
  await pc.setLocalDescription(offer);
  sendOffer(offer, userId);
}

// Callee code
async function handleOffer(offer) {
  await pc.setRemoteDescription(offer);
  const answer = await pc.createAnswer();
  await pc.setLocalDescription(answer);
  sendAnswer(answer);
}

// Problem: Different code paths, collision handling is complex
```

### Perfect Negotiation Approach

```javascript
// Same code for both peers
pc.onnegotiationneeded = async () => {
  await pc.setLocalDescription();
  sendDescription(pc.localDescription);
};

signaler.onmessage = async ({ description }) => {
  if (description.type === "offer" && offerCollision) {
    if (polite) {
      await pc.setRemoteDescription(description);
      await pc.setLocalDescription();
      sendDescription(pc.localDescription);
    } else {
      return; // Ignore
    }
  } else {
    await pc.setRemoteDescription(description);
    if (description.type === "offer") {
      await pc.setLocalDescription();
      sendDescription(pc.localDescription);
    }
  }
};

// Benefit: Single code path, automatic collision handling
```

## Testing Perfect Negotiation

Test scenarios to verify implementation:

1. **Normal case**: Sequential offer/answer exchange
2. **Collision case**: Both peers send offers simultaneously
3. **Renegotiation**: Add/remove tracks after connection established
4. **Multiple renegotiations**: Rapid changes triggering multiple negotiations
5. **ICE restart**: Verify handling during network changes
6. **Connection failure**: Ensure proper cleanup and error handling

## Common Pitfalls

1. **Not setting `makingOffer` correctly** - Always use try/finally
2. **Wrong polite/impolite assignment** - Peers must agree on roles
3. **Inspecting `signalingState` directly** - Use `readyForOffer` pattern instead
4. **Forgetting `isSettingRemoteAnswerPending`** - Needed for race condition prevention
5. **Not handling ICE candidate errors** - Ignored offers should also ignore their candidates

## Best Practices

1. **Determine roles early** - Before any negotiation begins
2. **Use consistent role assignment** - Based on deterministic criteria
3. **Log negotiation events** - Helps debug collision scenarios
4. **Test with artificial delays** - Expose race conditions
5. **Handle all promise rejections** - Network errors are common
6. **Implement connection state monitoring** - Detect when negotiation fails

## Related Resources

- [Connectivity Guide](../concepts/connectivity.md)
- [Session Lifecycle](../concepts/session-lifecycle.md)
- [Signaling and Video Calling](signaling-video-calling.md)

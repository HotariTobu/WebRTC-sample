# Track Lifecycle

Understanding the MediaStreamTrack lifecycle is essential for properly managing media capture in web applications. This guide covers track states, transitions, and best practices for track management.

## Track States

A MediaStreamTrack can be in one of two states:

### live

The track is active and providing (or ready to provide) data.

```javascript
const track = stream.getVideoTracks()[0];
console.log(track.readyState); // "live"
console.log(track.muted); // false (can provide data)
```

Characteristics:
- Track can provide media data
- May be enabled or disabled
- May be muted or unmuted
- Can transition to "ended"

### ended

The track has permanently stopped and cannot be restarted.

```javascript
track.stop();
console.log(track.readyState); // "ended"
// Track is now permanently dead
```

Characteristics:
- Track cannot provide media data
- Cannot transition back to "live"
- Must create new track via getUserMedia

## State Diagram

```
                getUserMedia()
                      |
                      v
               +------------+
               |    live    |
               +------------+
                      |
                      | stop() / permission revoked /
                      | device removed / source ended
                      v
               +------------+
               |   ended    | (permanent)
               +------------+
```

## Track Properties

### enabled

Controls whether the track outputs media (application-controlled).

```javascript
const track = stream.getVideoTracks()[0];

// Enable (default)
track.enabled = true;  // Track produces video/audio

// Disable
track.enabled = false; // Track produces black frames/silence
```

**When enabled = false:**
- Video tracks output black frames
- Audio tracks output silence
- Source continues capturing (camera LED stays on)
- Can be re-enabled at any time
- Does not fire any events

**Use cases:**
- Mute/unmute functionality
- Temporary pause without stopping device
- Privacy controls

### muted

Indicates whether the source can provide data (read-only, source-controlled).

```javascript
console.log(track.muted); // true or false

// Application CANNOT change this
// track.muted = true;  // This does nothing!

// Listen for changes
track.addEventListener('mute', () => {
  console.log('Source cannot provide data');
});

track.addEventListener('unmute', () => {
  console.log('Source can provide data again');
});
```

**Causes of muting:**
- Camera lens physically blocked
- OS-level mute
- Hardware temporarily unavailable
- Network issues (remote tracks)
- Device in use by another application

**Important:** muted is about source capability, enabled is about output control.

## enabled vs muted

Key differences between these commonly confused properties:

| Property | Controlled By | Can Change | Effect | Events |
|----------|--------------|------------|---------|---------|
| enabled | Application | Yes (read/write) | Controls output | None |
| muted | Source/OS | No (read-only) | Indicates input | mute/unmute |

```javascript
// Application controls enabled
track.enabled = false;  // Stop output
track.enabled = true;   // Resume output

// Source controls muted (read-only)
console.log(track.muted);  // Can only read
// track.muted = true;      // This does NOTHING

track.addEventListener('mute', () => {
  // Source can't provide data
});
```

### Common Scenario Matrix

| enabled | muted | readyState | Result |
|---------|-------|------------|---------|
| true | false | live | Normal operation, producing media |
| false | false | live | Black frames/silence (user disabled) |
| true | true | live | Black frames/silence (source blocked) |
| false | true | live | Black frames/silence (both disabled) |
| any | any | ended | No output (track ended) |

## Lifecycle Events

### Creation

```javascript
// Track starts in "live" state
const stream = await navigator.mediaDevices.getUserMedia({ video: true });
const track = stream.getVideoTracks()[0];

console.log(track.readyState); // "live"
console.log(track.enabled);    // true
console.log(track.muted);      // false
```

### Muting

```javascript
track.addEventListener('mute', () => {
  console.log('Track muted - source unavailable');
  console.log('Still live:', track.readyState === 'live'); // true
  console.log('Muted:', track.muted); // true

  // Show warning to user
  showWarning('Camera is blocked or unavailable');
});
```

### Unmuting

```javascript
track.addEventListener('unmute', () => {
  console.log('Track unmuted - source available');
  console.log('Still live:', track.readyState === 'live'); // true
  console.log('Muted:', track.muted); // false

  // Hide warning
  hideWarning();
});
```

### Ending

```javascript
track.addEventListener('ended', () => {
  console.log('Track ended permanently');
  console.log('State:', track.readyState); // "ended"

  // Clean up
  removeTrackFromUI(track);

  // Request new track if needed
  requestNewMediaAccess();
});

// Causes of ending:
// 1. Application stops track
track.stop();

// 2. User revokes permission
// (browser UI)

// 3. Device disconnected
// (hardware event)

// 4. Remote peer stops track
// (WebRTC)
```

## Track Management Patterns

### Toggling Video

```javascript
class VideoToggle {
  constructor(stream) {
    this.track = stream.getVideoTracks()[0];
    this.isVideoOn = true;
  }

  toggle() {
    this.isVideoOn = !this.isVideoOn;
    this.track.enabled = this.isVideoOn;

    console.log('Video:', this.isVideoOn ? 'ON' : 'OFF');
    return this.isVideoOn;
  }

  isOn() {
    return this.isVideoOn && this.track.readyState === 'live';
  }

  isMuted() {
    return this.track.muted;
  }
}

// Usage
const toggle = new VideoToggle(stream);
toggle.toggle(); // Turn off
toggle.toggle(); // Turn on
```

### Monitoring Track Health

```javascript
class TrackMonitor {
  constructor(track) {
    this.track = track;
    this.setupListeners();
  }

  setupListeners() {
    this.track.addEventListener('mute', () => {
      console.warn('Track muted');
      this.onMuted();
    });

    this.track.addEventListener('unmute', () => {
      console.log('Track unmuted');
      this.onUnmuted();
    });

    this.track.addEventListener('ended', () => {
      console.error('Track ended');
      this.onEnded();
    });
  }

  onMuted() {
    // Show warning UI
    this.showStatus('warning', 'Camera temporarily unavailable');
  }

  onUnmuted() {
    // Clear warning
    this.showStatus('success', 'Camera active');
  }

  onEnded() {
    // Show error and cleanup
    this.showStatus('error', 'Camera access ended');
    this.cleanup();
  }

  showStatus(level, message) {
    console.log(`[${level}] ${message}`);
  }

  cleanup() {
    // Remove listeners, update UI, etc.
  }

  getStatus() {
    if (this.track.readyState === 'ended') {
      return 'ended';
    }
    if (this.track.muted) {
      return 'muted';
    }
    if (!this.track.enabled) {
      return 'disabled';
    }
    return 'active';
  }
}

// Usage
const monitor = new TrackMonitor(track);
console.log('Status:', monitor.getStatus());
```

### Automatic Recovery

```javascript
class AutoRecoveringStream {
  constructor(constraints) {
    this.constraints = constraints;
    this.stream = null;
    this.reconnecting = false;
  }

  async start() {
    this.stream = await navigator.mediaDevices.getUserMedia(this.constraints);
    this.setupRecovery();
    return this.stream;
  }

  setupRecovery() {
    this.stream.getTracks().forEach(track => {
      track.addEventListener('ended', async () => {
        if (!this.reconnecting) {
          await this.recover();
        }
      });
    });
  }

  async recover() {
    this.reconnecting = true;
    console.log('Track ended, attempting recovery...');

    try {
      // Wait a bit before retrying
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Try to get new stream
      const newStream = await navigator.mediaDevices.getUserMedia(this.constraints);

      // Replace tracks
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = newStream;

      // Setup recovery for new tracks
      this.setupRecovery();

      console.log('Recovery successful');
      this.reconnecting = false;

      return this.stream;
    } catch (error) {
      console.error('Recovery failed:', error);
      this.reconnecting = false;
      throw error;
    }
  }

  stop() {
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
    }
  }
}

// Usage
const recoverable = new AutoRecoveringStream({ video: true, audio: true });
const stream = await recoverable.start();
```

### Track Replacement

```javascript
async function replaceTrack(stream, kind, newConstraints) {
  // Get current track
  const tracks = kind === 'video'
    ? stream.getVideoTracks()
    : stream.getAudioTracks();

  if (tracks.length === 0) {
    throw new Error(`No ${kind} track to replace`);
  }

  const oldTrack = tracks[0];

  // Get new track
  const constraints = { [kind]: newConstraints };
  const newStream = await navigator.mediaDevices.getUserMedia(constraints);
  const newTrack = kind === 'video'
    ? newStream.getVideoTracks()[0]
    : newStream.getAudioTracks()[0];

  // Replace in stream
  stream.removeTrack(oldTrack);
  stream.addTrack(newTrack);

  // Stop old track
  oldTrack.stop();

  console.log(`Replaced ${kind} track:`, newTrack.label);
  return newTrack;
}

// Usage - switch to rear camera
await replaceTrack(stream, 'video', {
  facingMode: 'environment'
});
```

## Cloning Lifecycle

Cloned tracks share the same source lifecycle:

```javascript
const original = stream.getVideoTracks()[0];
const clone = original.clone();

console.log(original.id !== clone.id); // true - different IDs
console.log(original.label === clone.label); // true - same source

// Independent enabled state
original.enabled = false;
console.log(clone.enabled); // true - independent

// Shared lifecycle
original.stop(); // Stop source

console.log(original.readyState); // "ended"
console.log(clone.readyState);    // "ended" - clone also ended!
```

**Important:** When the source ends, ALL tracks from that source end, including clones.

## Best Practices

### 1. Always Handle ended Event

```javascript
track.addEventListener('ended', () => {
  // ALWAYS handle this
  cleanup();
  notifyUser('Camera access ended');
});
```

### 2. Stop Tracks When Done

```javascript
// Release device resources
function cleanup(stream) {
  stream.getTracks().forEach(track => {
    track.stop();
  });
}

// Call when leaving page, closing modal, etc.
window.addEventListener('beforeunload', () => {
  cleanup(stream);
});
```

### 3. Check State Before Operations

```javascript
function useTrack(track) {
  if (track.readyState !== 'live') {
    console.error('Track is not live');
    return;
  }

  if (track.muted) {
    console.warn('Track is muted');
    return;
  }

  // Proceed with track usage
  processTrack(track);
}
```

### 4. Distinguish enabled and muted

```javascript
// For user mute/unmute button
function toggleUserMute(track) {
  track.enabled = !track.enabled;
  updateMuteButton(track.enabled);
}

// For showing source status
function showSourceStatus(track) {
  if (track.muted) {
    showWarning('Camera blocked or unavailable');
  } else {
    hideWarning();
  }
}
```

### 5. Handle All Lifecycle Events

```javascript
function setupFullMonitoring(track) {
  // Track creation
  console.log('Track created:', track.label);

  // Muting
  track.addEventListener('mute', () => {
    console.log('Track muted');
    updateUI('muted');
  });

  // Unmuting
  track.addEventListener('unmute', () => {
    console.log('Track unmuted');
    updateUI('active');
  });

  // Ending
  track.addEventListener('ended', () => {
    console.log('Track ended');
    updateUI('ended');
    cleanup();
  });
}
```

## Common Pitfalls

### Confusing enabled and muted

```javascript
// WRONG: Trying to "unmute" by setting enabled
if (track.muted) {
  track.enabled = true; // This doesn't unmute!
}

// RIGHT: They are independent
if (track.muted) {
  // Source is blocked, show warning
  showWarning('Camera blocked');
}

if (!track.enabled) {
  // User disabled, enable it
  track.enabled = true;
}
```

### Assuming stop() is Reversible

```javascript
// WRONG: Trying to restart
track.stop();
track.enabled = true; // Doesn't restart!

// RIGHT: Must get new track
track.stop();
const newStream = await navigator.mediaDevices.getUserMedia({ video: true });
const newTrack = newStream.getVideoTracks()[0];
```

### Not Cleaning Up

```javascript
// WRONG: Leaving tracks running
function closeModal() {
  modal.hide();
  // Tracks still running! Camera LED still on!
}

// RIGHT: Stop tracks
function closeModal() {
  stream.getTracks().forEach(track => track.stop());
  modal.hide();
}
```

### Ignoring Clone Lifecycle

```javascript
// WRONG: Assuming clones are independent
const clone = track.clone();
track.stop();
// clone is also ended now!

// RIGHT: Understand shared lifecycle
const clone = track.clone();
// Use clone while original is live
// When original stops, clone also stops
```

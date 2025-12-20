# MediaStreamTrack Interface

The MediaStreamTrack interface represents individual audio or video content from a single source. Tracks are the fundamental unit of media in the Media Capture and Streams API.

## Interface Definition

```javascript
interface MediaStreamTrack : EventTarget {
  readonly attribute DOMString kind;
  readonly attribute DOMString id;
  readonly attribute DOMString label;
  attribute boolean enabled;
  readonly attribute boolean muted;
  attribute EventHandler onmute;
  attribute EventHandler onunmute;
  readonly attribute MediaStreamTrackState readyState;
  attribute EventHandler onended;
  MediaStreamTrack clone();
  undefined stop();
  MediaTrackCapabilities getCapabilities();
  MediaTrackConstraints getConstraints();
  MediaTrackSettings getSettings();
  Promise<undefined> applyConstraints(optional MediaTrackConstraints constraints = {});
};

enum MediaStreamTrackState { "live", "ended" };
```

## Properties

### kind (read-only)

Type of track, either "audio" or "video":

```javascript
const track = stream.getVideoTracks()[0];
console.log(track.kind); // "video"

const audioTrack = stream.getAudioTracks()[0];
console.log(audioTrack.kind); // "audio"
```

### id (read-only)

Unique identifier for this track:

```javascript
console.log(track.id); // "7f3d4e5f-6a7b-8c9d-0e1f-2a3b4c5d6e7f"
```

The ID is a globally unique identifier (GUID) created when the track is created. Cloned tracks get new IDs.

### label (read-only)

Human-readable description of the track source:

```javascript
console.log(track.label); // "FaceTime HD Camera (Built-in)"
```

The label is provided by the user agent and typically includes the device name. Empty string if no permission has been granted.

### enabled

Controls whether the track outputs media:

```javascript
// Enable track
track.enabled = true;  // Track produces output

// Disable track
track.enabled = false; // Track produces silence/black frames

console.log(track.enabled); // true or false
```

When disabled:
- Video tracks output black frames
- Audio tracks output silence
- The source continues capturing (device LED may stay on)
- Can be re-enabled at any time

This is application-controlled (unlike `muted`, which is read-only).

### muted (read-only)

Indicates whether the source is temporarily unable to provide data:

```javascript
console.log(track.muted); // true or false

track.addEventListener('mute', () => {
  console.log('Track muted - source temporarily unavailable');
});

track.addEventListener('unmute', () => {
  console.log('Track unmuted - source available again');
});
```

**Causes of muting:**
- Camera physically blocked
- OS-level mute in effect
- Temporary hardware issues
- Network issues (for remote tracks)

Applications cannot change the muted state directly - it reflects the source condition.

### readyState (read-only)

Current state of the track:

```javascript
console.log(track.readyState); // "live" or "ended"

if (track.readyState === "live") {
  console.log('Track is active');
} else {
  console.log('Track has permanently ended');
}
```

**States:**
- `"live"`: Track is active and can provide data
- `"ended"`: Track has permanently stopped and cannot be restarted

Once a track reaches "ended" state, it cannot return to "live".

## Methods

### clone()

Creates a copy of the track:

```javascript
const original = stream.getVideoTracks()[0];
const cloned = original.clone();

console.log(original.id !== cloned.id); // true - different IDs
console.log(original.label === cloned.label); // true - same source
console.log(original !== cloned); // true - different objects

// Independent control
original.enabled = false;
cloned.enabled = true; // Clone still outputs
```

The cloned track:
- Has a new unique ID
- Shares the same source
- Has independent `enabled` state
- Can have independent constraints
- Shares the same lifecycle (when source ends, both end)

### stop()

Permanently ends the track:

```javascript
track.stop();

console.log(track.readyState); // "ended"
console.log(track.enabled); // Still true, but has no effect

// Cannot be restarted
// Must call getUserMedia again for new track
```

Stopping a track:
- Releases the device (camera LED turns off)
- Changes `readyState` to "ended"
- Fires the `ended` event
- Is permanent and irreversible

### getCapabilities()

Returns what the source can produce:

```javascript
const capabilities = track.getCapabilities();

console.log(capabilities);
// {
//   width: { min: 640, max: 1920 },
//   height: { min: 480, max: 1080 },
//   aspectRatio: { min: 0.5, max: 2.0 },
//   frameRate: { min: 1, max: 60 },
//   facingMode: ["user", "environment"],
//   resizeMode: ["none", "crop-and-scale"],
//   deviceId: "unique-device-id",
//   groupId: "device-group-id"
// }
```

Capabilities represent the full range of what the device supports. Not all capabilities are available for all sources.

### getConstraints()

Returns the constraints most recently applied:

```javascript
const constraints = track.getConstraints();

console.log(constraints);
// {
//   width: { min: 640, ideal: 1280 },
//   height: { min: 480, ideal: 720 },
//   frameRate: { ideal: 30 }
// }
```

Returns the constraints from:
1. The `getUserMedia()` call that created the track, or
2. The most recent `applyConstraints()` call

Returns an empty object if no constraints were specified.

### getSettings()

Returns the current actual values:

```javascript
const settings = track.getSettings();

console.log(settings);
// {
//   width: 1280,
//   height: 720,
//   aspectRatio: 1.777777778,
//   frameRate: 30,
//   facingMode: "user",
//   resizeMode: "none",
//   deviceId: "unique-device-id",
//   groupId: "device-group-id"
// }
```

Settings represent what the source is currently producing. These are concrete values, not ranges.

### applyConstraints(constraints)

Changes track constraints at runtime:

```javascript
// Apply new constraints
await track.applyConstraints({
  width: { min: 1280, ideal: 1920 },
  height: { min: 720, ideal: 1080 },
  frameRate: { ideal: 60 }
});

console.log('Constraints applied');
const settings = track.getSettings();
console.log('New resolution:', settings.width, 'x', settings.height);
```

Returns a promise that:
- Resolves when constraints successfully applied
- Rejects with `OverconstrainedError` if constraints cannot be satisfied

```javascript
try {
  await track.applyConstraints({
    width: { exact: 4000 }, // Not supported
    height: { exact: 3000 }
  });
} catch (error) {
  if (error.name === 'OverconstrainedError') {
    console.log('Cannot satisfy constraint:', error.constraint);
    // Try with relaxed constraints
    await track.applyConstraints({
      width: { ideal: 1920 },
      height: { ideal: 1080 }
    });
  }
}
```

## Events

### mute

Fired when the track becomes unable to provide data:

```javascript
track.addEventListener('mute', event => {
  console.log('Track muted');
  console.log('Muted state:', track.muted); // true
  // Show "Camera blocked" indicator to user
});
```

### unmute

Fired when the track recovers and can provide data again:

```javascript
track.addEventListener('unmute', event => {
  console.log('Track unmuted');
  console.log('Muted state:', track.muted); // false
  // Hide "Camera blocked" indicator
});
```

### ended

Fired when the track permanently stops:

```javascript
track.addEventListener('ended', event => {
  console.log('Track ended');
  console.log('State:', track.readyState); // "ended"
  // Clean up and possibly request new track
});
```

**Causes of ending:**
- User calls `stop()`
- User revokes permission
- Device disconnected/ejected
- Source exhausted (for non-live sources)
- Remote peer stopped (for remote tracks)

## Usage Patterns

### Toggling Video On/Off

```javascript
let videoEnabled = true;

function toggleVideo() {
  const track = stream.getVideoTracks()[0];
  videoEnabled = !videoEnabled;
  track.enabled = videoEnabled;
  console.log('Video:', videoEnabled ? 'ON' : 'OFF');
}
```

### Mute/Unmute Audio

```javascript
let audioEnabled = true;

function toggleAudio() {
  const track = stream.getAudioTracks()[0];
  audioEnabled = !audioEnabled;
  track.enabled = audioEnabled;
  console.log('Audio:', audioEnabled ? 'ON' : 'OFF');
}
```

### Monitoring Track Health

```javascript
function monitorTrack(track) {
  console.log('Monitoring:', track.label);

  track.addEventListener('mute', () => {
    console.warn('Track muted - check device');
    showWarning('Camera/microphone temporarily unavailable');
  });

  track.addEventListener('unmute', () => {
    console.log('Track recovered');
    hideWarning();
  });

  track.addEventListener('ended', () => {
    console.error('Track ended permanently');
    handleTrackEnded();
  });
}
```

### Dynamic Constraint Adjustment

```javascript
async function adjustQuality(quality) {
  const track = stream.getVideoTracks()[0];

  const settings = {
    high: { width: 1920, height: 1080, frameRate: 60 },
    medium: { width: 1280, height: 720, frameRate: 30 },
    low: { width: 640, height: 480, frameRate: 15 }
  };

  const { width, height, frameRate } = settings[quality];

  try {
    await track.applyConstraints({
      width: { ideal: width },
      height: { ideal: height },
      frameRate: { ideal: frameRate }
    });
    console.log('Quality set to', quality);
  } catch (error) {
    console.error('Failed to adjust quality:', error);
  }
}
```

### Getting Track Information

```javascript
function logTrackInfo(track) {
  console.log('Track Information:');
  console.log('  Kind:', track.kind);
  console.log('  ID:', track.id);
  console.log('  Label:', track.label);
  console.log('  Enabled:', track.enabled);
  console.log('  Muted:', track.muted);
  console.log('  State:', track.readyState);

  const settings = track.getSettings();
  console.log('Current Settings:', settings);

  const capabilities = track.getCapabilities();
  console.log('Capabilities:', capabilities);
}
```

### Switching Between Tracks

```javascript
async function switchCamera(stream) {
  const currentTrack = stream.getVideoTracks()[0];
  const currentFacing = currentTrack.getSettings().facingMode;

  // Determine new facing mode
  const newFacing = currentFacing === 'user' ? 'environment' : 'user';

  try {
    // Get new track
    const newStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: newFacing }
    });
    const newTrack = newStream.getVideoTracks()[0];

    // Replace in stream
    stream.removeTrack(currentTrack);
    stream.addTrack(newTrack);

    // Stop old track
    currentTrack.stop();

    console.log('Switched to', newFacing, 'camera');
    return newTrack;
  } catch (error) {
    console.error('Failed to switch camera:', error);
    throw error;
  }
}
```

## Track States Diagram

```
         getUserMedia()
                |
                v
           +--------+
           |  live  | <--- Can provide media
           +--------+
                |
                | stop() / user revokes / device removed
                v
           +--------+
           | ended  | <--- Permanently stopped
           +--------+
                |
          (no return)
```

## Common Pitfalls

### Confusing enabled and muted

```javascript
// enabled: Application controls output
track.enabled = false; // You control this

// muted: Source controls input (read-only)
console.log(track.muted); // You can only read this
```

### Assuming stop() is reversible

```javascript
track.stop();
track.enabled = true; // This won't restart the track!

// Must call getUserMedia again
const newStream = await navigator.mediaDevices.getUserMedia({ video: true });
```

### Not handling ended event

```javascript
// Bad: assuming track is always live
setInterval(() => {
  processFrame(track); // May fail if track ended
}, 100);

// Good: monitor track state
track.addEventListener('ended', () => {
  clearInterval(intervalId);
  requestNewTrack();
});
```

### Clones share lifecycle

```javascript
const clone = track.clone();
track.stop(); // This also ends the clone!

console.log(clone.readyState); // "ended"
```

# MediaStream Interface

The MediaStream interface represents a container grouping multiple synchronized media tracks for playback or recording. Streams can contain zero or more audio and video tracks.

## Interface Definition

```javascript
interface MediaStream : EventTarget {
  constructor();
  constructor(MediaStream stream);
  constructor(sequence<MediaStreamTrack> tracks);

  readonly attribute DOMString id;
  sequence<MediaStreamTrack> getAudioTracks();
  sequence<MediaStreamTrack> getVideoTracks();
  sequence<MediaStreamTrack> getTracks();
  MediaStreamTrack? getTrackById(DOMString trackId);
  undefined addTrack(MediaStreamTrack track);
  undefined removeTrack(MediaStreamTrack track);
  MediaStream clone();
  readonly attribute boolean active;

  attribute EventHandler onaddtrack;
  attribute EventHandler onremovetrack;
};
```

## Constructors

### MediaStream()

Creates an empty MediaStream:

```javascript
const stream = new MediaStream();
console.log(stream.id); // Unique identifier
console.log(stream.getTracks()); // []
```

### MediaStream(stream)

Creates a new MediaStream from an existing one:

```javascript
const original = await navigator.mediaDevices.getUserMedia({ video: true });
const copy = new MediaStream(original);

// Both contain references to the same tracks
console.log(copy.getVideoTracks()[0] === original.getVideoTracks()[0]); // true
```

### MediaStream(tracks)

Creates a MediaStream from an array of tracks:

```javascript
const videoTrack = stream1.getVideoTracks()[0];
const audioTrack = stream2.getAudioTracks()[0];
const combined = new MediaStream([videoTrack, audioTrack]);
```

## Properties

### id (read-only)

Unique identifier for this stream:

```javascript
const stream = new MediaStream();
console.log(stream.id); // "d8c8f7f4-4e3a-4b5a-8c7d-5e6f7g8h9i0j"
```

The ID is a globally unique identifier (GUID) created when the stream is constructed.

### active (read-only)

Indicates whether the stream is currently active:

```javascript
console.log(stream.active); // true if any track is live and not ended

stream.getTracks().forEach(track => track.stop());
console.log(stream.active); // false after all tracks stopped
```

A stream is active when it contains at least one MediaStreamTrack whose `readyState` is "live". When all tracks end, the stream becomes inactive.

## Methods

### getAudioTracks()

Returns sequence of all audio tracks:

```javascript
const audioTracks = stream.getAudioTracks();
console.log('Audio tracks:', audioTracks.length);

audioTracks.forEach(track => {
  console.log('Audio:', track.label, track.enabled);
});
```

Returns a new sequence each time called (not a live collection).

### getVideoTracks()

Returns sequence of all video tracks:

```javascript
const videoTracks = stream.getVideoTracks();
console.log('Video tracks:', videoTracks.length);

if (videoTracks.length > 0) {
  const settings = videoTracks[0].getSettings();
  console.log('Video resolution:', settings.width, 'x', settings.height);
}
```

### getTracks()

Returns all tracks (both audio and video):

```javascript
const allTracks = stream.getTracks();
console.log('Total tracks:', allTracks.length);

allTracks.forEach(track => {
  console.log(track.kind, track.label, track.readyState);
});
```

Equivalent to `[...stream.getAudioTracks(), ...stream.getVideoTracks()]`.

### getTrackById(trackId)

Finds a track by its ID:

```javascript
const trackId = stream.getVideoTracks()[0].id;
const track = stream.getTrackById(trackId);

if (track) {
  console.log('Found track:', track.label);
} else {
  console.log('Track not found');
}
```

Returns the track if found, or `null` if no track with that ID exists in the stream.

### addTrack(track)

Adds a track to the stream:

```javascript
const stream = new MediaStream();
const videoTrack = otherStream.getVideoTracks()[0];

stream.addTrack(videoTrack);
console.log('Tracks:', stream.getTracks().length); // 1
```

If the track is already in the stream, this method does nothing. Does not fire the `addtrack` event (that's only for user agent-initiated additions).

### removeTrack(track)

Removes a track from the stream:

```javascript
const track = stream.getVideoTracks()[0];
stream.removeTrack(track);

console.log('Tracks remaining:', stream.getTracks().length);
```

If the track is not in the stream, this method does nothing. Does not fire the `removetrack` event (that's only for user agent-initiated removals).

### clone()

Creates a deep copy of the stream with cloned tracks:

```javascript
const original = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
const cloned = original.clone();

// Different stream ID
console.log(original.id !== cloned.id); // true

// Different track instances
console.log(original.getVideoTracks()[0] !== cloned.getVideoTracks()[0]); // true

// But tracks have same source
const origTrack = original.getVideoTracks()[0];
const clonedTrack = cloned.getVideoTracks()[0];
console.log(origTrack.label === clonedTrack.label); // true
```

Creates a new MediaStream with a new ID, containing clones of all original tracks. Cloned tracks share the same source but are independent objects that can have different enabled states and constraints.

## Events

### addtrack

Fired when a track is added by the user agent (not by script):

```javascript
stream.addEventListener('addtrack', event => {
  console.log('Track added:', event.track.kind);
  console.log('Track label:', event.track.label);
});
```

**Event properties:**
- `track`: The MediaStreamTrack that was added

**Note:** This event is NOT fired when script calls `addTrack()`. It's only for user agent-initiated additions (e.g., when a peer connection adds a remote track).

### removetrack

Fired when a track is removed by the user agent (not by script):

```javascript
stream.addEventListener('removetrack', event => {
  console.log('Track removed:', event.track.kind);
  if (stream.getTracks().length === 0) {
    console.log('Stream is now empty');
  }
});
```

**Event properties:**
- `track`: The MediaStreamTrack that was removed

**Note:** This event is NOT fired when script calls `removeTrack()`. It's only for user agent-initiated removals.

## Usage Patterns

### Combining Multiple Streams

Merge audio from one stream with video from another:

```javascript
const videoStream = await navigator.mediaDevices.getUserMedia({ video: true });
const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });

const combined = new MediaStream([
  ...videoStream.getVideoTracks(),
  ...audioStream.getAudioTracks()
]);

videoElement.srcObject = combined;
```

### Replacing Tracks

Switch from one camera to another:

```javascript
const oldTrack = stream.getVideoTracks()[0];
const newStream = await navigator.mediaDevices.getUserMedia({
  video: { facingMode: "environment" }
});
const newTrack = newStream.getVideoTracks()[0];

stream.removeTrack(oldTrack);
stream.addTrack(newTrack);
oldTrack.stop();
```

### Monitoring Stream State

Detect when stream becomes inactive:

```javascript
function monitorStream(stream) {
  console.log('Initial state:', stream.active);

  stream.getTracks().forEach(track => {
    track.addEventListener('ended', () => {
      console.log('Track ended:', track.kind);
      console.log('Stream active:', stream.active);
    });
  });
}
```

### Creating Audio-Only or Video-Only Streams

Extract specific track types:

```javascript
const fullStream = await navigator.mediaDevices.getUserMedia({
  video: true,
  audio: true
});

// Video only
const videoOnly = new MediaStream(fullStream.getVideoTracks());

// Audio only
const audioOnly = new MediaStream(fullStream.getAudioTracks());
```

### Sharing Stream Across Multiple Sinks

Use the same stream in multiple contexts:

```javascript
const stream = await navigator.mediaDevices.getUserMedia({ video: true });

// Display in video element
document.getElementById('preview').srcObject = stream;

// Send via WebRTC
peerConnection.addTrack(stream.getVideoTracks()[0], stream);

// Record to file
const recorder = new MediaRecorder(stream);
recorder.start();
```

## Integration with HTML Media Elements

MediaStreams can be assigned to `<video>` and `<audio>` elements:

```javascript
const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
const video = document.querySelector('video');

video.srcObject = stream;
video.play();
```

When a MediaStream is assigned to a media element:
- The timeline advances in real-time
- Seeking is not possible (`seekable.length === 0`)
- Duration is infinity
- playbackRate is always 1.0
- defaultPlaybackRate is always 1.0

## Cleanup

Always stop tracks when done to release devices:

```javascript
function stopStream(stream) {
  stream.getTracks().forEach(track => {
    console.log('Stopping track:', track.label);
    track.stop();
  });
  console.log('Stream active:', stream.active); // false
}

// Usage
const stream = await navigator.mediaDevices.getUserMedia({ video: true });
// ... use stream ...
stopStream(stream);
```

## Common Pitfalls

### Stream vs Track Lifetime

Stopping a track doesn't remove it from the stream:

```javascript
const track = stream.getVideoTracks()[0];
track.stop();

console.log(stream.getTracks().length); // Still contains the track
console.log(track.readyState); // "ended"
console.log(stream.active); // false (because track is ended)
```

### Clone Independence

Cloned tracks can be controlled independently:

```javascript
const stream = await navigator.mediaDevices.getUserMedia({ video: true });
const clone = stream.clone();

stream.getVideoTracks()[0].enabled = false; // Disable original
clone.getVideoTracks()[0].enabled = true;   // Clone still enabled
```

### Event Timing

The `addtrack`/`removetrack` events don't fire for script-initiated changes:

```javascript
stream.addEventListener('addtrack', () => {
  console.log('This will NOT fire');
});

const track = otherStream.getVideoTracks()[0];
stream.addTrack(track); // No event fired
```

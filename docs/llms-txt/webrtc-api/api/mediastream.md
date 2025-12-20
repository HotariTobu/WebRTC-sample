# MediaStream API Reference

## Overview

The `MediaStream` interface represents a stream of media content consisting of multiple tracks (audio, video, or text). It's part of the Media Capture and Streams API and is fundamental to WebRTC.

**Browser Support:** Baseline widely available since September 2017

## Constructor

### MediaStream()

Creates a new `MediaStream` object:

```javascript
// Empty stream
const stream = new MediaStream();

// Clone existing stream
const clone = new MediaStream(existingStream);

// From array of tracks
const stream = new MediaStream([track1, track2]);
```

## Obtaining MediaStream

### From getUserMedia

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  audio: true,
  video: true
});
```

### From getDisplayMedia

```javascript
const stream = await navigator.mediaDevices.getDisplayMedia({
  video: true,
  audio: true
});
```

### From Canvas

```javascript
const canvas = document.querySelector('canvas');
const stream = canvas.captureStream(30); // 30 fps
```

### From Video/Audio Element

```javascript
const video = document.querySelector('video');
const stream = video.captureStream();
```

## Instance Properties

| Property | Type | Description |
|----------|------|-------------|
| `id` | string (read-only) | 36-character UUID uniquely identifying the stream |
| `active` | boolean (read-only) | `true` if at least one track is not in `ended` state |

## Instance Methods

### Track Management

#### addTrack()

Adds a track to the stream:

```javascript
stream.addTrack(track);
```

**Parameters:**
- `track`: `MediaStreamTrack` to add

**Notes:**
- If track is already in the stream, nothing happens
- Adds a copy of the track, not a reference

**Example:**
```javascript
const audioTrack = audioStream.getAudioTracks()[0];
videoStream.addTrack(audioTrack);
```

#### removeTrack()

Removes a track from the stream:

```javascript
stream.removeTrack(track);
```

**Parameters:**
- `track`: `MediaStreamTrack` to remove

**Example:**
```javascript
const tracks = stream.getTracks();
tracks.forEach(track => stream.removeTrack(track));
```

#### getTracks()

Returns all tracks (audio and video):

```javascript
const tracks = stream.getTracks();
```

**Returns:** Array of `MediaStreamTrack`

**Example:**
```javascript
stream.getTracks().forEach(track => {
  console.log('Track:', track.kind, track.label);
});
```

#### getAudioTracks()

Returns only audio tracks:

```javascript
const audioTracks = stream.getAudioTracks();
```

**Returns:** Array of `MediaStreamTrack` with `kind === "audio"`

#### getVideoTracks()

Returns only video tracks:

```javascript
const videoTracks = stream.getVideoTracks();
```

**Returns:** Array of `MediaStreamTrack` with `kind === "video"`

#### getTrackById()

Finds a track by ID:

```javascript
const track = stream.getTrackById(trackId);
```

**Parameters:**
- `trackId`: String ID of the track

**Returns:** `MediaStreamTrack` or `null` if not found

### Stream Manipulation

#### clone()

Creates a clone of the stream:

```javascript
const clonedStream = stream.clone();
```

**Returns:** New `MediaStream` with:
- New unique `id`
- Clones of all tracks (independent)

**Example:**
```javascript
const original = await navigator.mediaDevices.getUserMedia({ video: true });
const clone = original.clone();

// Stop clone without affecting original
clone.getTracks().forEach(track => track.stop());
```

## Events

### addtrack

Fired when a track is added:

```javascript
stream.addEventListener('addtrack', (event) => {
  console.log('Track added:', event.track.kind);
});

stream.onaddtrack = (event) => {
  console.log('New track:', event.track);
};
```

**Event properties:**
- `track`: The `MediaStreamTrack` that was added

### removetrack

Fired when a track is removed:

```javascript
stream.addEventListener('removetrack', (event) => {
  console.log('Track removed:', event.track.kind);
});

stream.onremovetrack = (event) => {
  console.log('Removed track:', event.track);
};
```

**Event properties:**
- `track`: The `MediaStreamTrack` that was removed

### active (Non-standard)

Fired when the stream becomes active:

```javascript
stream.addEventListener('active', () => {
  console.log('Stream is now active');
});
```

### inactive (Non-standard)

Fired when the stream becomes inactive:

```javascript
stream.addEventListener('inactive', () => {
  console.log('Stream is now inactive');
});
```

## Common Patterns

### Displaying Stream in Video Element

```javascript
const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
const video = document.querySelector('video');

video.srcObject = stream;
video.onloadedmetadata = () => {
  video.play();
};
```

### Stopping All Tracks

```javascript
function stopStream(stream) {
  stream.getTracks().forEach(track => {
    track.stop();
  });
}

// Usage
stopStream(localStream);
```

### Muting Audio

```javascript
function muteAudio(stream, muted) {
  stream.getAudioTracks().forEach(track => {
    track.enabled = !muted;
  });
}

// Usage
muteAudio(stream, true);  // Mute
muteAudio(stream, false); // Unmute
```

### Disabling Video

```javascript
function disableVideo(stream, disabled) {
  stream.getVideoTracks().forEach(track => {
    track.enabled = !disabled;
  });
}

// Usage
disableVideo(stream, true);  // Disable
disableVideo(stream, false); // Enable
```

### Replacing Video Track

```javascript
async function switchCamera(stream, useFrontCamera) {
  const constraints = {
    video: {
      facingMode: useFrontCamera ? 'user' : 'environment'
    }
  };

  // Get new stream
  const newStream = await navigator.mediaDevices.getUserMedia(constraints);
  const newVideoTrack = newStream.getVideoTracks()[0];

  // Replace old track
  const oldVideoTrack = stream.getVideoTracks()[0];
  stream.removeTrack(oldVideoTrack);
  oldVideoTrack.stop();
  stream.addTrack(newVideoTrack);

  return stream;
}
```

### Combining Streams

```javascript
// Combine audio from one source and video from another
const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
const videoStream = await navigator.mediaDevices.getDisplayMedia({ video: true });

const combined = new MediaStream([
  ...audioStream.getAudioTracks(),
  ...videoStream.getVideoTracks()
]);
```

### Adding Stream to RTCPeerConnection

```javascript
const pc = new RTCPeerConnection(config);
const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });

// Add all tracks
stream.getTracks().forEach(track => {
  pc.addTrack(track, stream);
});
```

### Receiving Stream from RTCPeerConnection

```javascript
pc.ontrack = (event) => {
  const stream = event.streams[0];
  const video = document.querySelector('#remote-video');
  video.srcObject = stream;
};
```

### Monitoring Stream State

```javascript
function monitorStream(stream) {
  console.log('Stream ID:', stream.id);
  console.log('Active:', stream.active);

  stream.getTracks().forEach(track => {
    console.log(`Track ${track.kind}:`, track.label);
    console.log('  Enabled:', track.enabled);
    console.log('  Muted:', track.muted);
    console.log('  ReadyState:', track.readyState);

    track.onended = () => {
      console.log('Track ended:', track.kind);
    };
  });

  stream.onremovetrack = (event) => {
    console.log('Track removed:', event.track.kind);
    console.log('Stream still active:', stream.active);
  };
}
```

### Creating Preview Stream

```javascript
async function createPreview() {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: true,
    video: true
  });

  const preview = document.querySelector('#preview');
  preview.srcObject = stream;
  preview.muted = true; // Prevent feedback
  preview.play();

  return stream;
}
```

### Screen Sharing with Audio

```javascript
async function shareScreenWithAudio() {
  try {
    const screenStream = await navigator.mediaDevices.getDisplayMedia({
      video: true,
      audio: true
    });

    const audioStream = await navigator.mediaDevices.getUserMedia({
      audio: true
    });

    // Combine screen video with microphone audio
    const combined = new MediaStream([
      ...screenStream.getVideoTracks(),
      ...audioStream.getAudioTracks()
    ]);

    return combined;
  } catch (err) {
    console.error('Error sharing screen:', err);
  }
}
```

## Advanced Usage

### Recording a Stream

```javascript
function recordStream(stream) {
  const recorder = new MediaRecorder(stream);
  const chunks = [];

  recorder.ondataavailable = (event) => {
    chunks.push(event.data);
  };

  recorder.onstop = () => {
    const blob = new Blob(chunks, { type: 'video/webm' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = 'recording.webm';
    a.click();

    URL.revokeObjectURL(url);
  };

  recorder.start();

  // Stop after 10 seconds
  setTimeout(() => recorder.stop(), 10000);
}
```

### Applying Video Filters

```javascript
function applyFilter(stream) {
  const video = document.createElement('video');
  video.srcObject = stream;
  video.play();

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  canvas.width = 640;
  canvas.height = 480;

  function draw() {
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Apply filter (grayscale example)
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;

    for (let i = 0; i < data.length; i += 4) {
      const avg = (data[i] + data[i + 1] + data[i + 2]) / 3;
      data[i] = avg;     // Red
      data[i + 1] = avg; // Green
      data[i + 2] = avg; // Blue
    }

    ctx.putImageData(imageData, 0, 0);
    requestAnimationFrame(draw);
  }

  draw();

  return canvas.captureStream(30);
}
```

### Track Constraints

```javascript
async function getConstrainedStream() {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true
    },
    video: {
      width: { ideal: 1920 },
      height: { ideal: 1080 },
      frameRate: { ideal: 30 },
      facingMode: 'user'
    }
  });

  return stream;
}
```

## Best Practices

1. **Always stop tracks** when done to release hardware
2. **Handle errors** when requesting media
3. **Check `active` property** before using stream
4. **Use `clone()`** when you need independent copies
5. **Monitor track events** to detect changes
6. **Set `muted` on preview videos** to prevent audio feedback
7. **Clean up properly** by stopping tracks and clearing srcObject
8. **Test track constraints** on target devices
9. **Handle track ending** gracefully
10. **Use appropriate constraints** for your use case

## Common Issues

### Tracks Not Stopping

```javascript
// Wrong - doesn't stop the camera
video.srcObject = null;

// Correct - stops the camera
stream.getTracks().forEach(track => track.stop());
video.srcObject = null;
```

### Audio Feedback

```javascript
// Prevent feedback on local preview
localVideo.muted = true;
localVideo.srcObject = localStream;
```

### Track Constraints Not Applied

```javascript
// Check what was actually applied
const track = stream.getVideoTracks()[0];
const settings = track.getSettings();
console.log('Actual resolution:', settings.width, 'x', settings.height);
```

## Related Resources

- [MediaStreamTrack API](https://developer.mozilla.org/en-US/docs/Web/API/MediaStreamTrack)
- [getUserMedia](getusermedia.md)
- [MediaRecorder API](https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder)
- [RTCPeerConnection](rtcpeerconnection.md)

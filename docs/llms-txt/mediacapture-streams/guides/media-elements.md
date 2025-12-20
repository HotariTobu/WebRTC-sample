# Media Elements Integration

Guide to using MediaStreams with HTML `<video>` and `<audio>` elements for playback and preview.

## Basic Usage

### Video Preview

Display camera feed in video element:

```html
<video id="preview" autoplay playsinline></video>
```

```javascript
const stream = await navigator.mediaDevices.getUserMedia({ video: true });
const videoElement = document.getElementById('preview');

// Assign stream to video element
videoElement.srcObject = stream;
```

**Important attributes:**
- `autoplay`: Start playing automatically
- `playsinline`: Prevent fullscreen on mobile (iOS)
- `muted`: Mute audio (important for local preview to avoid feedback)

### Audio Playback

```html
<audio id="audio" autoplay></audio>
```

```javascript
const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
const audioElement = document.getElementById('audio');

audioElement.srcObject = stream;
```

## Complete Video Preview Example

```html
<!DOCTYPE html>
<html>
<head>
  <title>Camera Preview</title>
  <style>
    video {
      width: 100%;
      max-width: 640px;
      background: #000;
    }
  </style>
</head>
<body>
  <video id="preview" autoplay playsinline muted></video>
  <button id="start">Start Camera</button>
  <button id="stop">Stop Camera</button>

  <script>
    const video = document.getElementById('preview');
    const startBtn = document.getElementById('start');
    const stopBtn = document.getElementById('stop');
    let stream = null;

    startBtn.addEventListener('click', async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true
        });

        video.srcObject = stream;
        startBtn.disabled = true;
        stopBtn.disabled = false;

        console.log('Camera started');
      } catch (error) {
        console.error('Failed to start camera:', error);
        alert('Failed to access camera: ' + error.message);
      }
    });

    stopBtn.addEventListener('click', () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
        video.srcObject = null;
        stream = null;

        startBtn.disabled = false;
        stopBtn.disabled = true;

        console.log('Camera stopped');
      }
    });
  </script>
</body>
</html>
```

## MediaStream Properties

When a MediaStream is assigned to a media element, certain properties behave differently:

### Timeline

MediaStreams have real-time timelines:

```javascript
video.srcObject = stream;

// These always return specific values for MediaStreams:
console.log(video.duration);        // Infinity
console.log(video.currentTime);     // Elapsed time in stream
console.log(video.seekable.length); // 0 (cannot seek)
console.log(video.buffered.length); // 0 (no buffering)
```

### Playback Rate

Playback rate is fixed for MediaStreams:

```javascript
console.log(video.playbackRate);        // 1.0 (always)
console.log(video.defaultPlaybackRate); // 1.0 (always)

// Attempting to change has no effect
video.playbackRate = 2.0;
console.log(video.playbackRate); // Still 1.0
```

### Seeking

Seeking is not possible with MediaStreams:

```javascript
// These have no effect
video.currentTime = 10;  // Ignored
video.fastSeek(5);       // No-op
```

## Media Element Events

### loadedmetadata

Fired when stream metadata is available:

```javascript
video.addEventListener('loadedmetadata', () => {
  console.log('Video dimensions:', video.videoWidth, 'x', video.videoHeight);
});

video.srcObject = stream;
```

### playing

Fired when playback has started:

```javascript
video.addEventListener('playing', () => {
  console.log('Video is playing');
});
```

### pause / ended

These behave differently for MediaStreams:

```javascript
// pause event fires when stream becomes inactive
video.addEventListener('pause', () => {
  console.log('Stream paused or ended');
});

// ended event fires when stream ends
video.addEventListener('ended', () => {
  console.log('Stream ended');
});
```

## Common Patterns

### Self-View with Mirroring

Mirror video for selfie camera (CSS):

```html
<video id="selfie" autoplay playsinline muted style="transform: scaleX(-1);"></video>
```

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  video: { facingMode: 'user' }
});

document.getElementById('selfie').srcObject = stream;
```

### Responsive Video

Make video responsive while maintaining aspect ratio:

```css
.video-container {
  position: relative;
  width: 100%;
  padding-bottom: 56.25%; /* 16:9 aspect ratio */
}

.video-container video {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  object-fit: cover; /* or 'contain' */
}
```

```html
<div class="video-container">
  <video id="preview" autoplay playsinline muted></video>
</div>
```

### Picture-in-Picture

Enable picture-in-picture mode:

```javascript
const video = document.getElementById('preview');
video.srcObject = stream;

// Enter PiP
document.getElementById('pipBtn').addEventListener('click', async () => {
  try {
    if (document.pictureInPictureElement) {
      await document.exitPictureInPicture();
    } else {
      await video.requestPictureInPicture();
    }
  } catch (error) {
    console.error('PiP failed:', error);
  }
});

// Listen for PiP events
video.addEventListener('enterpictureinpicture', () => {
  console.log('Entered PiP mode');
});

video.addEventListener('leavepictureinpicture', () => {
  console.log('Left PiP mode');
});
```

### Multiple Video Sources

Display multiple cameras simultaneously:

```html
<div class="camera-grid">
  <video id="camera1" autoplay playsinline muted></video>
  <video id="camera2" autoplay playsinline muted></video>
</div>
```

```javascript
async function setupMultipleCameras() {
  const devices = await navigator.mediaDevices.enumerateDevices();
  const cameras = devices.filter(d => d.kind === 'videoinput');

  if (cameras.length >= 2) {
    // Camera 1
    const stream1 = await navigator.mediaDevices.getUserMedia({
      video: { deviceId: { exact: cameras[0].deviceId } }
    });
    document.getElementById('camera1').srcObject = stream1;

    // Camera 2
    const stream2 = await navigator.mediaDevices.getUserMedia({
      video: { deviceId: { exact: cameras[1].deviceId } }
    });
    document.getElementById('camera2').srcObject = stream2;
  }
}
```

### Canvas Integration

Draw video frames to canvas for processing:

```html
<video id="source" autoplay playsinline muted style="display: none;"></video>
<canvas id="output"></canvas>
```

```javascript
const video = document.getElementById('source');
const canvas = document.getElementById('output');
const ctx = canvas.getContext('2d');

const stream = await navigator.mediaDevices.getUserMedia({ video: true });
video.srcObject = stream;

// Wait for video to be ready
video.addEventListener('loadedmetadata', () => {
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;

  // Draw video frames to canvas
  function draw() {
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Apply effects
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    // ... process imageData ...
    ctx.putImageData(imageData, 0, 0);

    requestAnimationFrame(draw);
  }

  draw();
});
```

### Screenshot Capture

Capture still frame from video:

```javascript
function takeScreenshot(video) {
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;

  const ctx = canvas.getContext('2d');
  ctx.drawImage(video, 0, 0);

  // Get as data URL
  const dataURL = canvas.toDataURL('image/png');
  return dataURL;

  // Or get as blob
  // canvas.toBlob(blob => {
  //   // Use blob
  // }, 'image/png');
}

// Usage
document.getElementById('screenshot').addEventListener('click', () => {
  const video = document.getElementById('preview');
  const screenshot = takeScreenshot(video);

  // Display screenshot
  const img = document.createElement('img');
  img.src = screenshot;
  document.body.appendChild(img);

  // Or download
  const a = document.createElement('a');
  a.href = screenshot;
  a.download = 'screenshot.png';
  a.click();
});
```

### Volume Control

Control audio output volume:

```html
<video id="preview" autoplay playsinline></video>
<input type="range" id="volume" min="0" max="1" step="0.1" value="1">
```

```javascript
const video = document.getElementById('preview');
const volumeControl = document.getElementById('volume');

volumeControl.addEventListener('input', (e) => {
  video.volume = e.target.value;
});
```

**Note:** Volume control affects output playback, not the captured audio in the stream.

## Avoiding Audio Feedback

When displaying local camera with audio:

```javascript
// Bad: Will cause audio feedback
const stream = await navigator.mediaDevices.getUserMedia({
  video: true,
  audio: true
});
video.srcObject = stream;
// Microphone picks up speaker output = feedback loop!

// Good: Mute video element for local preview
const stream = await navigator.mediaDevices.getUserMedia({
  video: true,
  audio: true
});
video.srcObject = stream;
video.muted = true;  // No feedback
// Audio still captured in stream for transmission/recording
```

## Track Replacement in Video Element

When replacing tracks in a stream, video element updates automatically:

```javascript
const video = document.getElementById('preview');
video.srcObject = stream;

// Replace video track
async function switchCamera() {
  const oldTrack = stream.getVideoTracks()[0];
  const newStream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: 'environment' }
  });
  const newTrack = newStream.getVideoTracks()[0];

  stream.removeTrack(oldTrack);
  stream.addTrack(newTrack);
  oldTrack.stop();

  // Video element automatically updates!
}
```

## Fullscreen Support

Enter fullscreen mode:

```javascript
const video = document.getElementById('preview');

document.getElementById('fullscreen').addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await video.requestFullscreen();
    }
  } catch (error) {
    console.error('Fullscreen failed:', error);
  }
});

// Monitor fullscreen changes
document.addEventListener('fullscreenchange', () => {
  if (document.fullscreenElement) {
    console.log('Entered fullscreen');
  } else {
    console.log('Exited fullscreen');
  }
});
```

## Object-Fit

Control how video fills its container:

```css
/* Cover: Fill container, may crop */
video {
  object-fit: cover;
}

/* Contain: Fit inside container, may have letterboxing */
video {
  object-fit: contain;
}

/* Fill: Stretch to fill container (distortion) */
video {
  object-fit: fill;
}

/* None: Original size */
video {
  object-fit: none;
}

/* Scale-down: Smaller of 'none' or 'contain' */
video {
  object-fit: scale-down;
}
```

## Best Practices

### 1. Always Use autoplay

```html
<!-- MediaStreams need autoplay to start playing -->
<video autoplay playsinline muted></video>
```

### 2. Use playsinline on Mobile

```html
<!-- Prevents fullscreen on iOS -->
<video autoplay playsinline></video>
```

### 3. Mute Local Preview

```html
<!-- Avoid audio feedback -->
<video autoplay playsinline muted></video>
```

### 4. Clean Up srcObject

```javascript
// Clean up when done
function cleanup() {
  video.srcObject = null;
  stream.getTracks().forEach(track => track.stop());
}

window.addEventListener('beforeunload', cleanup);
```

### 5. Handle Dimensions

```javascript
// Wait for metadata before using dimensions
video.addEventListener('loadedmetadata', () => {
  console.log('Dimensions:', video.videoWidth, 'x', video.videoHeight);
  // Now safe to use dimensions
});
```

### 6. Consider Object-Fit

```css
/* Usually want cover or contain */
video {
  object-fit: cover; /* or contain */
}
```

## Common Issues

### Black Video

```javascript
// Issue: Video shows black
video.srcObject = stream;

// Solution 1: Add autoplay
<video autoplay></video>

// Solution 2: Call play() explicitly
video.srcObject = stream;
video.play().catch(error => {
  console.error('Play failed:', error);
});
```

### iOS Fullscreen

```javascript
// Issue: iOS forces fullscreen

// Solution: Use playsinline attribute
<video playsinline></video>
```

### Audio Feedback

```javascript
// Issue: Loud feedback loop

// Solution: Mute video element for local preview
video.muted = true;
```

### Dimensions Unknown

```javascript
// Issue: videoWidth/videoHeight are 0

// Solution: Wait for loadedmetadata
video.addEventListener('loadedmetadata', () => {
  console.log(video.videoWidth, video.videoHeight);
});
```

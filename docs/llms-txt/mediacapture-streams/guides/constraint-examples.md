# Constraint Examples

Practical examples of common constraint patterns for various use cases.

## Basic Constraints

### Video Only

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  video: true
});
```

### Audio Only

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  audio: true
});
```

### Both Video and Audio

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  video: true,
  audio: true
});
```

## Resolution Constraints

### Exact Resolution

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    width: { exact: 1280 },
    height: { exact: 720 }
  }
});
```

### Ideal Resolution

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    width: { ideal: 1920 },
    height: { ideal: 1080 }
  }
});
```

### Resolution Range

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    width: { min: 640, ideal: 1280, max: 1920 },
    height: { min: 480, ideal: 720, max: 1080 }
  }
});
```

### Minimum Quality

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    width: { min: 1280 },
    height: { min: 720 }
  }
});
```

### Maximum Quality

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    width: { max: 1920 },
    height: { max: 1080 }
  }
});
```

## Frame Rate Constraints

### Ideal Frame Rate

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    frameRate: { ideal: 60 }
  }
});
```

### Minimum Frame Rate

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    frameRate: { min: 30 }
  }
});
```

### Frame Rate Range

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    frameRate: { min: 24, ideal: 30, max: 60 }
  }
});
```

### Exact Frame Rate

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    frameRate: { exact: 30 }
  }
});
```

## Facing Mode Constraints

### Front Camera (Selfie)

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    facingMode: 'user'
  }
});
```

### Rear Camera (Environment)

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    facingMode: 'environment'
  }
});
```

### Prefer Front Camera

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    facingMode: { ideal: 'user' }
  }
});
```

### Require Rear Camera

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    facingMode: { exact: 'environment' }
  }
});
```

## Audio Constraints

### Echo Cancellation

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  audio: {
    echoCancellation: true
  }
});
```

### Noise Suppression

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  audio: {
    noiseSuppression: true
  }
});
```

### Auto Gain Control

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  audio: {
    autoGainControl: true
  }
});
```

### All Audio Processing

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  audio: {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true
  }
});
```

### Sample Rate

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  audio: {
    sampleRate: { ideal: 48000 }
  }
});
```

### Channel Count (Stereo)

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  audio: {
    channelCount: { ideal: 2 }
  }
});
```

## Device Selection

### Specific Device

```javascript
// First enumerate devices
const devices = await navigator.mediaDevices.enumerateDevices();
const camera = devices.find(d => d.kind === 'videoinput');

// Then select specific device
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    deviceId: { exact: camera.deviceId }
  }
});
```

### Prefer Specific Device

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    deviceId: { ideal: 'abc123...' }
  }
});
```

## Use Case Examples

### High-Quality Video Call

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    width: { ideal: 1920 },
    height: { ideal: 1080 },
    frameRate: { ideal: 30 },
    facingMode: 'user'
  },
  audio: {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
    sampleRate: { ideal: 48000 }
  }
});
```

### Low-Bandwidth Video Call

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    width: { ideal: 640 },
    height: { ideal: 480 },
    frameRate: { ideal: 15 }
  },
  audio: {
    echoCancellation: true,
    noiseSuppression: true,
    sampleRate: { ideal: 16000 }
  }
});
```

### Screen Recording Quality

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    width: { ideal: 1920 },
    height: { ideal: 1080 },
    frameRate: { ideal: 60 }
  }
});
```

### Mobile Selfie

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    width: { ideal: 1280 },
    height: { ideal: 720 },
    facingMode: 'user',
    frameRate: { ideal: 30 }
  }
});
```

### Mobile Photo Capture

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    width: { ideal: 1920 },
    height: { ideal: 1080 },
    facingMode: 'environment'
  }
});
```

### Voice-Only Recording

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  audio: {
    echoCancellation: false,  // Preserve original audio
    noiseSuppression: false,
    autoGainControl: false,
    sampleRate: { ideal: 44100 },
    sampleSize: { ideal: 16 }
  }
});
```

### Professional Audio

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  audio: {
    echoCancellation: false,
    noiseSuppression: false,
    autoGainControl: false,
    sampleRate: { ideal: 48000 },
    sampleSize: { ideal: 16 },
    channelCount: { ideal: 2 }
  }
});
```

## Advanced Constraints

### Aspect Ratio

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    aspectRatio: { ideal: 16/9 }
  }
});
```

### Specific Aspect Ratio

```javascript
// 16:9
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    aspectRatio: { exact: 1.777777778 }
  }
});

// 4:3
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    aspectRatio: { exact: 1.333333333 }
  }
});

// 1:1 (square)
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    aspectRatio: { exact: 1.0 }
  }
});
```

### Advanced Constraint Sets

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    width: { ideal: 1920 },
    height: { ideal: 1080 },
    advanced: [
      { aspectRatio: 16/9, frameRate: 60 },    // Try 16:9 at 60fps
      { aspectRatio: 16/9, frameRate: 30 },    // Then 16:9 at 30fps
      { aspectRatio: 4/3, frameRate: 30 },     // Then 4:3 at 30fps
      { frameRate: 30 }                         // Finally just 30fps
    ]
  }
});
```

## Progressive Fallback

### Quality Fallback

```javascript
async function getVideoWithFallback() {
  const attempts = [
    // Attempt 1: 4K
    {
      video: {
        width: { ideal: 3840 },
        height: { ideal: 2160 },
        frameRate: { ideal: 60 }
      }
    },
    // Attempt 2: 1080p
    {
      video: {
        width: { ideal: 1920 },
        height: { ideal: 1080 },
        frameRate: { ideal: 30 }
      }
    },
    // Attempt 3: 720p
    {
      video: {
        width: { ideal: 1280 },
        height: { ideal: 720 },
        frameRate: { ideal: 30 }
      }
    },
    // Attempt 4: Any
    {
      video: true
    }
  ];

  for (const constraints of attempts) {
    try {
      return await navigator.mediaDevices.getUserMedia(constraints);
    } catch (error) {
      if (error.name !== 'OverconstrainedError') {
        throw error;
      }
      // Try next fallback
    }
  }

  throw new Error('All attempts failed');
}
```

## Conditional Constraints

### Feature Detection

```javascript
const supported = navigator.mediaDevices.getSupportedConstraints();
const constraints = { video: {} };

// Add constraints only if supported
if (supported.width && supported.height) {
  constraints.video.width = { ideal: 1920 };
  constraints.video.height = { ideal: 1080 };
}

if (supported.frameRate) {
  constraints.video.frameRate = { ideal: 60 };
}

if (supported.facingMode) {
  constraints.video.facingMode = 'user';
}

const stream = await navigator.mediaDevices.getUserMedia(constraints);
```

### Platform-Specific Constraints

```javascript
function getPlatformConstraints() {
  const isMobile = /iPhone|iPad|Android/i.test(navigator.userAgent);

  if (isMobile) {
    return {
      video: {
        width: { ideal: 1280 },
        height: { ideal: 720 },
        facingMode: 'user',
        frameRate: { ideal: 30 }
      },
      audio: {
        echoCancellation: true,
        noiseSuppression: true
      }
    };
  } else {
    return {
      video: {
        width: { ideal: 1920 },
        height: { ideal: 1080 },
        frameRate: { ideal: 60 }
      },
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true
      }
    };
  }
}

const stream = await navigator.mediaDevices.getUserMedia(
  getPlatformConstraints()
);
```

## Runtime Constraint Changes

### Adjust Quality

```javascript
const track = stream.getVideoTracks()[0];

// Reduce quality
await track.applyConstraints({
  width: { ideal: 640 },
  height: { ideal: 480 },
  frameRate: { ideal: 15 }
});

// Increase quality
await track.applyConstraints({
  width: { ideal: 1920 },
  height: { ideal: 1080 },
  frameRate: { ideal: 30 }
});
```

### Toggle Processing

```javascript
const audioTrack = stream.getAudioTracks()[0];

// Enable noise suppression
await audioTrack.applyConstraints({
  noiseSuppression: true
});

// Disable noise suppression
await audioTrack.applyConstraints({
  noiseSuppression: false
});
```

## Querying Applied Settings

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    width: { ideal: 1920 },
    height: { ideal: 1080 },
    frameRate: { ideal: 60 }
  }
});

const track = stream.getVideoTracks()[0];

// Check what was actually applied
const settings = track.getSettings();
console.log('Actual resolution:', settings.width, 'x', settings.height);
console.log('Actual frame rate:', settings.frameRate);
console.log('Device:', settings.deviceId);

// Check constraints
const constraints = track.getConstraints();
console.log('Applied constraints:', constraints);

// Check capabilities
const capabilities = track.getCapabilities();
console.log('Device capabilities:', capabilities);
```

## Best Practices

### Use ideal Instead of exact

```javascript
// Bad: May fail on many devices
{
  video: {
    width: { exact: 1920 },
    height: { exact: 1080 }
  }
}

// Good: More compatible
{
  video: {
    width: { ideal: 1920 },
    height: { ideal: 1080 }
  }
}
```

### Provide Ranges

```javascript
// Good: Flexible but bounded
{
  video: {
    width: { min: 640, ideal: 1920, max: 1920 },
    height: { min: 480, ideal: 1080, max: 1080 }
  }
}
```

### Check Supported Constraints

```javascript
const supported = navigator.mediaDevices.getSupportedConstraints();

if (supported.backgroundBlur) {
  constraints.video.backgroundBlur = true;
}
```

### Handle OverconstrainedError

```javascript
try {
  const stream = await navigator.mediaDevices.getUserMedia(constraints);
} catch (error) {
  if (error.name === 'OverconstrainedError') {
    console.log('Failed constraint:', error.constraint);
    // Try with relaxed constraints
    const relaxed = { video: true, audio: true };
    const stream = await navigator.mediaDevices.getUserMedia(relaxed);
  }
}
```

# getUserMedia Guide

The `getUserMedia()` method is the primary API for capturing local media from cameras and microphones. It requests user permission and returns a promise resolving to a MediaStream containing the requested tracks.

## Basic Usage

```javascript
navigator.mediaDevices.getUserMedia({ video: true, audio: true })
  .then(stream => {
    // Use the stream
    console.log('Got stream with', stream.getTracks().length, 'tracks');

    // Display in video element
    const videoElement = document.querySelector('video');
    videoElement.srcObject = stream;
  })
  .catch(error => {
    console.error('Error accessing media devices:', error);
  });
```

## Syntax

```javascript
navigator.mediaDevices.getUserMedia(constraints)
```

**Parameters:**
- `constraints` (optional): MediaStreamConstraints object specifying requirements

**Returns:**
- Promise that resolves to MediaStream or rejects with error

## Constraint Types

### Boolean Constraints

Simple true/false to request a media type:

```javascript
// Request both audio and video
getUserMedia({ video: true, audio: true })

// Video only
getUserMedia({ video: true })

// Audio only
getUserMedia({ audio: true })
```

### Object Constraints

Specify detailed requirements:

```javascript
getUserMedia({
  video: {
    width: 1280,
    height: 720,
    facingMode: "user"
  },
  audio: {
    echoCancellation: true,
    noiseSuppression: true
  }
})
```

### Constraint Ranges

Use min, max, ideal, and exact:

```javascript
getUserMedia({
  video: {
    width: { min: 640, ideal: 1280, max: 1920 },
    height: { min: 480, ideal: 720 },
    frameRate: { min: 15, ideal: 30 }
  }
})
```

**Constraint modifiers:**
- `min`: Minimum acceptable value (required constraint)
- `max`: Maximum acceptable value (required constraint)
- `ideal`: Preferred value (optional, best effort)
- `exact`: Must match exactly (required constraint)

### Advanced Constraints

Provide fallback options with `advanced` array:

```javascript
getUserMedia({
  video: {
    width: { ideal: 1920 },
    height: { ideal: 1080 },
    advanced: [
      { aspectRatio: 16/9 },      // Try 16:9 first
      { aspectRatio: 4/3 },       // Fall back to 4:3
      { frameRate: { min: 30 } }  // Then try high frame rate
    ]
  }
})
```

The browser attempts each advanced constraint set in order, skipping any that cannot be satisfied.

## Process Flow

1. **Validation**: Browser validates constraint structure
2. **Permission Check**: Checks existing permissions for the origin
3. **User Prompt**: If no permission, shows permission UI to user
4. **Device Selection**: Browser selects best matching device(s)
5. **Configuration**: Configures device to satisfy constraints
6. **Stream Creation**: Creates MediaStream with configured tracks
7. **Promise Resolution**: Resolves with stream or rejects with error

```javascript
navigator.mediaDevices.getUserMedia({ video: true })
  .then(stream => {
    // Permission granted, stream created successfully
    const track = stream.getVideoTracks()[0];
    console.log('Using device:', track.label);
    console.log('Settings:', track.getSettings());
  })
  .catch(error => {
    // Permission denied or configuration failed
    if (error.name === 'NotAllowedError') {
      console.log('User denied permission');
    } else if (error.name === 'NotFoundError') {
      console.log('No camera found');
    } else if (error.name === 'OverconstrainedError') {
      console.log('Constraints cannot be satisfied:', error.constraint);
    }
  });
```

## Common Patterns

### Video Preview

Display camera feed in video element:

```javascript
async function startPreview() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    document.getElementById('preview').srcObject = stream;
  } catch (error) {
    console.error('Camera access failed:', error);
  }
}
```

### Audio-Only Capture

For voice recording or audio chat:

```javascript
getUserMedia({
  audio: {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true
  }
})
.then(stream => {
  // Use audio stream for recording or transmission
})
```

### High-Quality Video

Request highest quality available:

```javascript
getUserMedia({
  video: {
    width: { ideal: 1920 },
    height: { ideal: 1080 },
    frameRate: { ideal: 60 },
    facingMode: "user"
  }
})
```

### Front/Rear Camera Selection

Use `facingMode` constraint on mobile:

```javascript
// Front camera (selfie)
getUserMedia({
  video: { facingMode: "user" }
})

// Rear camera (environment)
getUserMedia({
  video: { facingMode: "environment" }
})

// Prefer rear camera but accept any
getUserMedia({
  video: { facingMode: { ideal: "environment" } }
})

// Require rear camera (reject if not available)
getUserMedia({
  video: { facingMode: { exact: "environment" } }
})
```

### Specific Device Selection

Select device by ID (after enumeration):

```javascript
// First enumerate devices
const devices = await navigator.mediaDevices.enumerateDevices();
const camera = devices.find(d => d.kind === 'videoinput');

// Then request specific device
const stream = await getUserMedia({
  video: { deviceId: { exact: camera.deviceId } }
});
```

### Screen Size Optimization

Match video size to display:

```javascript
const displayWidth = window.innerWidth;
const displayHeight = window.innerHeight;

getUserMedia({
  video: {
    width: { ideal: displayWidth },
    height: { ideal: displayHeight }
  }
})
```

## Error Handling

Common errors and how to handle them:

```javascript
getUserMedia({ video: true, audio: true })
  .catch(error => {
    switch (error.name) {
      case 'NotAllowedError':
        // User denied permission
        showMessage('Please allow camera/microphone access');
        break;

      case 'NotFoundError':
        // No devices available
        showMessage('No camera or microphone found');
        break;

      case 'NotReadableError':
        // Device in use or hardware error
        showMessage('Camera/microphone already in use');
        break;

      case 'OverconstrainedError':
        // Constraints cannot be satisfied
        console.log('Failed constraint:', error.constraint);
        // Try again with relaxed constraints
        getUserMedia({ video: true, audio: true });
        break;

      case 'TypeError':
        // Invalid constraints
        console.error('Invalid constraint structure');
        break;

      case 'SecurityError':
        // Called from insecure context
        showMessage('HTTPS required for camera access');
        break;

      default:
        console.error('Unexpected error:', error);
    }
  });
```

## Best Practices

### 1. Request Only What You Need

Don't request both audio and video if you only need one:

```javascript
// Bad: requesting unnecessary audio
getUserMedia({ video: true, audio: true })

// Good: request only video if that's all you need
getUserMedia({ video: true })
```

### 2. Use Ideal Instead of Exact

Prefer `ideal` over `exact` for better compatibility:

```javascript
// Bad: may fail on devices without 1080p
getUserMedia({
  video: { width: { exact: 1920 }, height: { exact: 1080 } }
})

// Good: works on more devices
getUserMedia({
  video: { width: { ideal: 1920 }, height: { ideal: 1080 } }
})
```

### 3. Handle Permission Denial Gracefully

Provide clear feedback and alternative options:

```javascript
getUserMedia({ video: true })
  .then(useStream)
  .catch(error => {
    if (error.name === 'NotAllowedError') {
      // Show instructions for granting permission
      showPermissionInstructions();
    }
  });
```

### 4. Stop Tracks When Done

Release devices to free resources:

```javascript
// Stop all tracks when finished
stream.getTracks().forEach(track => track.stop());
```

### 5. Check for HTTPS

getUserMedia requires secure context (HTTPS or localhost):

```javascript
if (location.protocol !== 'https:' && location.hostname !== 'localhost') {
  console.error('getUserMedia requires HTTPS');
}
```

## Compatibility Considerations

### Check for API Support

```javascript
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
  console.error('getUserMedia not supported');
  // Provide fallback or error message
}
```

### Progressive Enhancement

Start with basic constraints, add advanced features if supported:

```javascript
const constraints = { video: true, audio: true };

// Add advanced constraints if supported
const supportedConstraints = navigator.mediaDevices.getSupportedConstraints();
if (supportedConstraints.facingMode) {
  constraints.video = { facingMode: 'user' };
}
if (supportedConstraints.echoCancellation) {
  constraints.audio = { echoCancellation: true };
}

getUserMedia(constraints);
```

## Async/Await Pattern

Modern syntax for cleaner code:

```javascript
async function startCapture() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 1280, height: 720 },
      audio: true
    });

    console.log('Capture started');
    return stream;
  } catch (error) {
    console.error('Capture failed:', error);
    throw error;
  }
}

// Usage
startCapture()
  .then(stream => useStream(stream))
  .catch(error => handleError(error));
```

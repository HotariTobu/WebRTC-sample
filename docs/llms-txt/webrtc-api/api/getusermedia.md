# getUserMedia() API Reference

## Overview

The `getUserMedia()` method of the `MediaDevices` interface prompts users for permission to use media input devices (camera, microphone, screen) and returns a `Promise` that resolves to a `MediaStream` object containing the requested media tracks.

**Browser Support:** Baseline widely available since September 2017

## Syntax

```javascript
const stream = await navigator.mediaDevices.getUserMedia(constraints);
```

## Parameters

### constraints (Object)

Specifies the types of media to request and requirements for each:

```javascript
{
  audio: boolean | MediaTrackConstraints,
  video: boolean | MediaTrackConstraints
}
```

**Values:**
- `true` - Media track is required
- `false` - Media track must not be included (default)
- Object - Treated as `MediaTrackConstraints`

**Note:** At least one of `audio` or `video` must be `true`

## Return Value

Returns a `Promise` that:
- **Resolves** to `MediaStream` when media is successfully obtained
- **Rejects** with `DOMException` if access fails

## Security Requirements

### Secure Context Required

`getUserMedia()` only works in secure contexts:
- HTTPS pages
- `localhost` (for development)
- `file:///` URLs

### User Permission Required

- Always prompts user for permission
- Permission can be remembered for the domain
- Users can revoke permission at any time

## Basic Examples

### Audio and Video

```javascript
async function startMediaCapture() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: true
    });

    const video = document.querySelector('video');
    video.srcObject = stream;
    await video.play();
  } catch (err) {
    console.error('Error accessing media:', err);
  }
}
```

### Audio Only

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  audio: true,
  video: false
});
```

### Video Only

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  audio: false,
  video: true
});
```

## Video Constraints

### Resolution

```javascript
// Preferred resolution
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    width: 1280,
    height: 720
  }
});

// Minimum resolution required
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    width: { min: 1280 },
    height: { min: 720 }
  }
});

// Ideal with range
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    width: { min: 1024, ideal: 1280, max: 1920 },
    height: { min: 576, ideal: 720, max: 1080 }
  }
});

// Exact resolution (will fail if not available)
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    width: { exact: 1920 },
    height: { exact: 1080 }
  }
});
```

### Frame Rate

```javascript
// Preferred frame rate
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    frameRate: 30
  }
});

// Frame rate range
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    frameRate: { min: 15, ideal: 30, max: 60 }
  }
});

// Exact frame rate
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    frameRate: { exact: 30 }
  }
});
```

### Camera Selection

```javascript
// Prefer front camera
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    facingMode: 'user'
  }
});

// Require rear camera
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    facingMode: { exact: 'environment' }
  }
});

// Facing mode options: 'user', 'environment', 'left', 'right'
```

### Device ID

```javascript
// Get list of devices
const devices = await navigator.mediaDevices.enumerateDevices();
const videoDevices = devices.filter(device => device.kind === 'videoinput');

// Use specific camera
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    deviceId: videoDevices[0].deviceId
  }
});

// Require exact device (will fail if not available)
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    deviceId: { exact: specificDeviceId }
  }
});
```

### Aspect Ratio

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    aspectRatio: 16/9
  }
});

// Or with ideal
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    aspectRatio: { ideal: 16/9 }
  }
});
```

## Audio Constraints

### Basic Audio Processing

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  audio: {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true
  }
});
```

### Sample Rate and Channels

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  audio: {
    sampleRate: 48000,
    channelCount: 2,
    echoCancellation: true
  }
});
```

### Microphone Selection

```javascript
// Get audio devices
const devices = await navigator.mediaDevices.enumerateDevices();
const audioDevices = devices.filter(device => device.kind === 'audioinput');

// Use specific microphone
const stream = await navigator.mediaDevices.getUserMedia({
  audio: {
    deviceId: audioDevices[0].deviceId
  }
});
```

### Advanced Audio Constraints

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  audio: {
    echoCancellation: { exact: true },
    noiseSuppression: { exact: true },
    autoGainControl: { exact: true },
    sampleRate: { ideal: 48000 },
    channelCount: { ideal: 2 }
  }
});
```

## Combined Constraints

```javascript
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
```

## Error Handling

### Exception Types

| Exception | Reason |
|-----------|--------|
| `NotAllowedError` | User denied permission or page is not in secure context |
| `NotFoundError` | No matching media devices found |
| `NotReadableError` | Hardware access denied at OS level (device in use) |
| `OverconstrainedError` | Constraints cannot be satisfied |
| `TypeError` | Empty constraints or all are `false` |
| `AbortError` | Hardware or permission problem |
| `SecurityError` | User media support disabled by feature policy |

### Handling Errors

```javascript
async function startMedia() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: true
    });

    // Success - use the stream
    handleStream(stream);

  } catch (err) {
    console.error('Error:', err.name, err.message);

    switch (err.name) {
      case 'NotAllowedError':
        alert('Permission denied. Please allow camera/microphone access.');
        break;

      case 'NotFoundError':
        alert('No camera or microphone found on this device.');
        break;

      case 'NotReadableError':
        alert('Camera/microphone is already in use by another application.');
        break;

      case 'OverconstrainedError':
        alert('The requested media constraints cannot be satisfied.');
        console.log('Constraint:', err.constraint);
        break;

      case 'TypeError':
        alert('No media types were specified.');
        break;

      case 'SecurityError':
        alert('Media access is blocked by security policy.');
        break;

      default:
        alert('An error occurred: ' + err.message);
        break;
    }
  }
}
```

### Handling OverconstrainedError

```javascript
async function getVideoWithFallback() {
  try {
    // Try high resolution first
    return await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: 1920 },
        height: { ideal: 1080 }
      }
    });
  } catch (err) {
    if (err.name === 'OverconstrainedError') {
      console.log('High resolution not available, trying lower...');

      // Fallback to lower resolution
      return await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      });
    }
    throw err;
  }
}
```

## Complete Examples

### Video Chat Setup

```javascript
async function setupVideoChat() {
  const localVideo = document.querySelector('#local-video');
  const remoteVideo = document.querySelector('#remote-video');

  try {
    // Get local media
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true
      },
      video: {
        width: { ideal: 1280 },
        height: { ideal: 720 },
        frameRate: { ideal: 30 }
      }
    });

    // Display local video
    localVideo.srcObject = stream;
    localVideo.muted = true; // Prevent feedback

    // Add tracks to peer connection
    const pc = new RTCPeerConnection(config);
    stream.getTracks().forEach(track => {
      pc.addTrack(track, stream);
    });

    // Handle remote tracks
    pc.ontrack = (event) => {
      remoteVideo.srcObject = event.streams[0];
    };

    return { stream, pc };

  } catch (err) {
    console.error('Setup failed:', err);
    throw err;
  }
}
```

### Screen Sharing Alternative

For screen capture, use `getDisplayMedia()` instead:

```javascript
const stream = await navigator.mediaDevices.getDisplayMedia({
  video: {
    cursor: 'always'
  },
  audio: true
});
```

### Enumerating Devices

```javascript
async function listDevices() {
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();

    const audioInputs = devices.filter(d => d.kind === 'audioinput');
    const audioOutputs = devices.filter(d => d.kind === 'audiooutput');
    const videoInputs = devices.filter(d => d.kind === 'videoinput');

    console.log('Audio inputs:', audioInputs);
    console.log('Audio outputs:', audioOutputs);
    console.log('Video inputs:', videoInputs);

    return { audioInputs, audioOutputs, videoInputs };
  } catch (err) {
    console.error('Error enumerating devices:', err);
  }
}
```

### Device Selector

```javascript
async function createDeviceSelector() {
  const devices = await navigator.mediaDevices.enumerateDevices();
  const videoDevices = devices.filter(d => d.kind === 'videoinput');

  const select = document.createElement('select');

  videoDevices.forEach(device => {
    const option = document.createElement('option');
    option.value = device.deviceId;
    option.text = device.label || `Camera ${select.length + 1}`;
    select.appendChild(option);
  });

  select.onchange = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { deviceId: select.value }
    });

    document.querySelector('video').srcObject = stream;
  };

  return select;
}
```

### Monitoring Track State

```javascript
async function monitorStream() {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: true,
    video: true
  });

  stream.getTracks().forEach(track => {
    console.log('Track:', track.kind);
    console.log('  Label:', track.label);
    console.log('  Enabled:', track.enabled);
    console.log('  Muted:', track.muted);

    // Get actual settings
    const settings = track.getSettings();
    console.log('  Settings:', settings);

    // Get capabilities
    const capabilities = track.getCapabilities();
    console.log('  Capabilities:', capabilities);

    // Monitor events
    track.onended = () => {
      console.log('Track ended:', track.kind);
    };

    track.onmute = () => {
      console.log('Track muted:', track.kind);
    };

    track.onunmute = () => {
      console.log('Track unmuted:', track.kind);
    };
  });

  return stream;
}
```

## Permissions API

Check permission status before requesting:

```javascript
async function checkPermission() {
  try {
    const result = await navigator.permissions.query({ name: 'camera' });
    console.log('Camera permission:', result.state);
    // 'granted', 'denied', or 'prompt'

    result.onchange = () => {
      console.log('Permission changed:', result.state);
    };
  } catch (err) {
    console.log('Permissions API not supported');
  }
}
```

## Best Practices

1. **Always use HTTPS** in production
2. **Handle all error cases** gracefully
3. **Request only needed media** to increase user trust
4. **Provide clear UI feedback** when requesting permissions
5. **Stop tracks when done** to release hardware
6. **Use constraints appropriately** - prefer `ideal` over `exact`
7. **Test on target devices** - capabilities vary
8. **Provide fallback options** for different constraint levels
9. **Monitor track state** for unexpected changes
10. **Respect user privacy** - explain why you need access

## Browser Compatibility Notes

- **Safari**: May require user interaction before calling `getUserMedia()`
- **Mobile browsers**: `facingMode` support varies
- **Firefox**: Some constraints not supported on older versions
- **Chrome**: Full constraint support since v53

## Related APIs

- `navigator.mediaDevices.getDisplayMedia()` - Screen capture
- `navigator.mediaDevices.enumerateDevices()` - List available devices
- `MediaStream` - Working with media streams
- `MediaStreamTrack` - Individual track control
- `navigator.permissions.query()` - Check permission status

## Related Resources

- [MediaStream API](mediastream.md)
- [RTCPeerConnection](rtcpeerconnection.md)
- [Media Capture and Streams API](https://developer.mozilla.org/en-US/docs/Web/API/Media_Capture_and_Streams_API)

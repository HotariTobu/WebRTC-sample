# Browser Support

Browser implementation status and compatibility information for the Media Capture and Streams API.

## Overall Support

The Media Capture and Streams API is widely supported across modern browsers:

### Desktop Browsers

- **Chrome**: 53+ (Full support)
- **Firefox**: 36+ (Full support)
- **Safari**: 11+ (Full support)
- **Edge**: 12+ (Full support)
- **Opera**: 40+ (Full support)

### Mobile Browsers

- **Chrome for Android**: 141+
- **Firefox for Android**: 143+
- **Safari iOS**: 11+
- **Samsung Internet**: 6.2+

## Core API Support

### getUserMedia

**Status:** Widely supported

```javascript
// Supported in all modern browsers
const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
```

**Legacy API:**
```javascript
// Old WebKit prefix (deprecated, avoid)
navigator.webkitGetUserMedia({ video: true }, success, error);

// Old Mozilla prefix (deprecated, avoid)
navigator.mozGetUserMedia({ video: true }, success, error);

// Always use modern API
navigator.mediaDevices.getUserMedia({ video: true });
```

### enumerateDevices

**Status:** Widely supported

```javascript
const devices = await navigator.mediaDevices.enumerateDevices();
```

**Browser notes:**
- Chrome 53+: Full support
- Firefox 63+: Full support
- Safari 11+: Full support
- Edge 12+: Full support

### MediaStream

**Status:** Widely supported

All major browsers support MediaStream interface and methods.

### MediaStreamTrack

**Status:** Widely supported

All major browsers support MediaStreamTrack interface, methods, and events.

## Constraint Support

### Basic Constraints

**Widely supported:**
- width, height
- frameRate
- deviceId
- groupId
- facingMode (mobile)
- echoCancellation
- noiseSuppression
- autoGainControl

### Check Supported Constraints

```javascript
const supported = navigator.mediaDevices.getSupportedConstraints();

console.log('Supported constraints:');
console.log('  width:', supported.width);
console.log('  height:', supported.height);
console.log('  frameRate:', supported.frameRate);
console.log('  facingMode:', supported.facingMode);
console.log('  aspectRatio:', supported.aspectRatio);
console.log('  echoCancellation:', supported.echoCancellation);
console.log('  noiseSuppression:', supported.noiseSuppression);
console.log('  autoGainControl:', supported.autoGainControl);
console.log('  backgroundBlur:', supported.backgroundBlur);
```

### Advanced Constraints

**Limited support:**

- **backgroundBlur**: Chrome 94+, experimental
- **resizeMode**: Chrome 87+, Firefox (partial)
- **latency**: Limited support
- **sampleRate**: Partial support
- **sampleSize**: Partial support

## Feature Availability by Browser

### Chrome/Edge (Chromium)

**Strong support:**
- All basic video/audio constraints
- applyConstraints()
- getCapabilities()
- getSettings()
- getConstraints()
- Device enumeration
- Background blur (experimental)

**Experimental:**
- Background blur
- Additional processing features

### Firefox

**Strong support:**
- All basic video/audio constraints
- applyConstraints()
- getCapabilities()
- getSettings()
- Device enumeration

**Notes:**
- Excellent standards compliance
- Some constraints have different behavior

### Safari

**Good support:**
- Basic video/audio constraints
- applyConstraints()
- Device enumeration

**Limitations:**
- Some advanced constraints not supported
- Mobile Safari has iOS-specific restrictions

**iOS-specific:**
- Requires `playsinline` attribute for inline video
- Camera access restrictions in non-Safari browsers
- Different permission model

## Permissions API Integration

### Support Status

**Chrome/Edge:** Full support
```javascript
const permission = await navigator.permissions.query({ name: 'camera' });
```

**Firefox:** Full support (Firefox 46+)

**Safari:** Partial support
- iOS Safari: Limited support
- macOS Safari: Partial support

### Fallback

```javascript
async function checkPermissionWithFallback() {
  try {
    const permission = await navigator.permissions.query({ name: 'camera' });
    return permission.state;
  } catch (error) {
    console.warn('Permissions API not supported');
    return 'unknown';
  }
}
```

## Permissions Policy Support

**Chrome/Edge:** Full support (as Permissions-Policy)
**Firefox:** Partial support (as Feature-Policy)
**Safari:** Partial support

```http
# Modern (Chrome/Edge)
Permissions-Policy: camera=(self), microphone=(self)

# Legacy (Firefox, older browsers)
Feature-Policy: camera 'self'; microphone 'self'
```

## Mobile-Specific Considerations

### iOS Safari

**Requirements:**
```html
<!-- Required for inline playback -->
<video playsinline autoplay muted></video>
```

**Limitations:**
- Only Safari can access camera/microphone (iOS restriction)
- Chrome/Firefox on iOS cannot use getUserMedia
- Different permission UX

### Android

**Chrome for Android:**
- Full support for getUserMedia
- Good constraint support
- facingMode works well

**Firefox for Android:**
- Full support for getUserMedia
- Good constraint support

## Feature Detection

Always check for feature support:

```javascript
// Check for getUserMedia support
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
  console.error('getUserMedia not supported');
  showUnsupportedBrowserMessage();
  return;
}

// Check for specific constraints
const supported = navigator.mediaDevices.getSupportedConstraints();

if (!supported.facingMode) {
  console.warn('facingMode not supported');
  // Use deviceId selection instead
}

// Check for Permissions API
if ('permissions' in navigator) {
  const permission = await navigator.permissions.query({ name: 'camera' });
  console.log('Permission state:', permission.state);
} else {
  console.warn('Permissions API not supported');
}

// Check for applyConstraints
const track = stream.getVideoTracks()[0];
if (typeof track.applyConstraints === 'function') {
  await track.applyConstraints({ width: { ideal: 1280 } });
} else {
  console.warn('applyConstraints not supported');
}
```

## Polyfills and Adapters

### adapter.js

Normalize browser differences:

```html
<script src="https://webrtc.github.io/adapter/adapter-latest.js"></script>
```

```javascript
// adapter.js handles:
// - Browser prefixes
// - API differences
// - Constraint normalization
// - Error handling differences

const stream = await navigator.mediaDevices.getUserMedia({ video: true });
// Works consistently across browsers
```

## Compatibility Patterns

### Safe Constraint Building

```javascript
function buildSafeConstraints() {
  const supported = navigator.mediaDevices.getSupportedConstraints();
  const constraints = { video: {}, audio: {} };

  if (supported.width && supported.height) {
    constraints.video.width = { ideal: 1280 };
    constraints.video.height = { ideal: 720 };
  }

  if (supported.frameRate) {
    constraints.video.frameRate = { ideal: 30 };
  }

  if (supported.facingMode) {
    constraints.video.facingMode = 'user';
  }

  if (supported.echoCancellation) {
    constraints.audio.echoCancellation = true;
  }

  if (supported.noiseSuppression) {
    constraints.audio.noiseSuppression = true;
  }

  return constraints;
}

const stream = await navigator.mediaDevices.getUserMedia(
  buildSafeConstraints()
);
```

### Progressive Enhancement

```javascript
async function getMediaProgressively() {
  try {
    // Try modern API
    return await navigator.mediaDevices.getUserMedia({ video: true });
  } catch (error) {
    console.error('Modern API failed:', error);

    // Fallback for very old browsers (avoid in new code)
    if (navigator.getUserMedia) {
      return new Promise((resolve, reject) => {
        navigator.getUserMedia(
          { video: true },
          resolve,
          reject
        );
      });
    }

    throw new Error('getUserMedia not supported');
  }
}
```

## Testing Across Browsers

### Recommended Testing

1. **Desktop:**
   - Chrome (latest)
   - Firefox (latest)
   - Safari (latest)
   - Edge (latest)

2. **Mobile:**
   - iOS Safari (latest)
   - Chrome for Android (latest)
   - Samsung Internet (latest)

3. **Specific scenarios:**
   - Different camera/microphone configurations
   - Permission denied/granted states
   - Device switching
   - Constraint variations

## Known Issues

### Safari-Specific

- Some constraints may be ignored
- Different permission persistence behavior
- iOS Safari: Only Safari can access camera

### Firefox-Specific

- Different constraint priority handling in some cases
- Permission UI differs from Chrome

### Mobile-Specific

- iOS: Requires `playsinline` attribute
- Android: Different permission UX per browser
- Battery/performance considerations

## Future Features

Features in development or early adoption:

- **Background blur**: Chrome (experimental)
- **Background replacement**: In development
- **Eye contact correction**: Future feature
- **Additional processing**: Various browsers

## Recommendations

### For Maximum Compatibility

1. **Use feature detection:**
   ```javascript
   const supported = navigator.mediaDevices.getSupportedConstraints();
   ```

2. **Prefer ideal over exact:**
   ```javascript
   { width: { ideal: 1920 } }  // Not exact
   ```

3. **Provide fallbacks:**
   ```javascript
   try { /* high quality */ }
   catch { /* lower quality */ }
   ```

4. **Test on real devices:**
   - Desktop and mobile
   - Different browsers
   - Various hardware

5. **Handle errors gracefully:**
   ```javascript
   try {
     const stream = await getUserMedia(constraints);
   } catch (error) {
     handleError(error);
   }
   ```

## Resources

- [MDN Web Docs](https://developer.mozilla.org/en-US/docs/Web/API/Media_Streams_API)
- [Can I Use](https://caniuse.com/stream)
- [WebRTC adapter.js](https://github.com/webrtc/adapter)
- [W3C Specification](https://www.w3.org/TR/mediacapture-streams/)

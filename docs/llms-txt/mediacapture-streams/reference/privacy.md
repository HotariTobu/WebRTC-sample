# Privacy and Security Framework

Comprehensive guide to the privacy and security model of the Media Capture and Streams API.

## Permission Model

### Explicit User Consent

The API requires explicit user permission before accessing any media device:

```javascript
// User must grant permission via browser UI
const stream = await navigator.mediaDevices.getUserMedia({ video: true });
// Promise resolves only after user clicks "Allow"
// Promise rejects if user clicks "Deny/Block"
```

**Key principles:**
- No silent access to cameras/microphones
- User must interact with permission prompt
- Permissions are origin-specific
- Can be revoked at any time

### Permission Persistence

Permissions persist based on user agent policy:

```javascript
// First visit: prompts user
const stream1 = await navigator.mediaDevices.getUserMedia({ video: true });

// Later visit (if permission granted): no prompt
const stream2 = await navigator.mediaDevices.getUserMedia({ video: true });
```

**Persistence varies by:**
- Browser configuration
- User choice (allow once vs. always)
- Origin (HTTPS vs. localhost)

### Permissions API Integration

Check permission status without triggering prompt:

```javascript
const cameraPermission = await navigator.permissions.query({ name: 'camera' });
console.log('Camera permission:', cameraPermission.state);
// "granted", "denied", or "prompt"

const micPermission = await navigator.permissions.query({ name: 'microphone' });
console.log('Microphone permission:', micPermission.state);

// Listen for permission changes
cameraPermission.addEventListener('change', () => {
  console.log('Camera permission changed to:', cameraPermission.state);
});
```

## Device Information Exposure

Device enumeration is carefully controlled to prevent fingerprinting:

### Without Active Capture

Limited exposure before getUserMedia permission:

```javascript
// Before permission
const devices = await navigator.mediaDevices.enumerateDevices();

// Returns:
// - At most 1 camera and 1 microphone
// - Empty/generic labels
// - Empty deviceId and groupId
// - Provides ~2 bits of information (has camera/mic or not)

console.log(devices);
// [
//   { kind: 'videoinput', label: '', deviceId: '', groupId: '' },
//   { kind: 'audioinput', label: '', deviceId: '', groupId: '' }
// ]
```

**Privacy protection:**
- Cannot enumerate all devices
- Cannot get device labels
- Cannot get persistent identifiers
- Minimal fingerprinting surface

### With Active Capture

Full exposure after getUserMedia permission granted:

```javascript
// After permission
const stream = await navigator.mediaDevices.getUserMedia({ video: true });
const devices = await navigator.mediaDevices.enumerateDevices();

// Returns:
// - All available devices
// - Real device labels
// - Persistent deviceId (origin-specific)
// - groupId for related devices

console.log(devices);
// [
//   { kind: 'videoinput', label: 'FaceTime HD Camera', deviceId: 'abc123...', groupId: 'xyz...' },
//   { kind: 'videoinput', label: 'USB Camera', deviceId: 'def456...', groupId: 'uvw...' },
//   ...
// ]

// deviceId is persistent per-origin
// Same device, different origin = different deviceId
```

## Privacy Indicators

User agents must provide visible indicators when media is being captured:

### Indicator Requirements

1. **Permission State**: When any capture is accessible (permission granted)
2. **Active Capture**: When any capture is actively live
3. **Minimum Duration**: Indicators for transitions must be visible for at least 3 seconds

**Examples:**
- Camera LED light on physical device
- Browser UI indicators (icon in address bar)
- Operating system notifications
- Tab indicators

### Implementation

```javascript
const stream = await navigator.mediaDevices.getUserMedia({ video: true });
// Browser shows:
// - Permission dialog
// - Camera indicator (LED light, browser icon, etc.)

stream.getTracks().forEach(track => track.stop());
// Browser shows:
// - Camera indicator disappears
// - Must remain visible for >= 3 seconds during transition
```

## Device Relinquishment

User agents should release devices when not in use:

```javascript
const track = stream.getVideoTracks()[0];

// Track disabled: should release device
track.enabled = false;
// Camera LED should turn off

// Track muted: should maintain hold
track.addEventListener('mute', () => {
  // Camera may still show indicator
});

// Track stopped: must release device
track.stop();
// Camera LED must turn off
```

**Guidance:**
- When all tracks are disabled/muted: consider releasing device
- When track stopped: must release device
- Physical indicators (LED) should accurately reflect capture state

## Same-Origin Policy

Media capture follows same-origin security:

```javascript
// HTTPS required (except localhost)
if (location.protocol !== 'https:' && location.hostname !== 'localhost') {
  // getUserMedia will fail with SecurityError
}

// Each origin has separate permissions
// https://example.com !== https://other.com
```

## Cross-Origin Considerations

### iframes

Embedded iframes need explicit permission:

```html
<!-- Parent page must grant permission via allow attribute -->
<iframe
  allow="camera; microphone"
  src="https://example.com/video-chat">
</iframe>
```

```javascript
// Inside iframe
try {
  const stream = await navigator.mediaDevices.getUserMedia({ video: true });
} catch (error) {
  if (error.name === 'SecurityError') {
    console.error('iframe not allowed to access camera');
  }
}
```

### Permissions Policy

Control feature access via HTTP headers:

```http
Permissions-Policy: camera=(self "https://trusted.com"), microphone=(self)
```

Or via iframe allow attribute:

```html
<iframe allow="camera 'src'; microphone 'none'"></iframe>
```

**Default policy:** `camera=(self), microphone=(self)`
- Only same-origin can access by default
- Must explicitly allow cross-origin access

## Security Considerations

### Secure Context Required

getUserMedia requires secure context (HTTPS or localhost):

```javascript
if (!window.isSecureContext) {
  console.error('Secure context required for getUserMedia');
  // Will fail with SecurityError
}

// Secure contexts:
// - https://
// - http://localhost
// - http://127.0.0.1
// - file://
```

### Permission Revocation

Users can revoke permissions at any time:

```javascript
const track = stream.getVideoTracks()[0];

track.addEventListener('ended', () => {
  console.log('Track ended');
  // Could be due to:
  // - User revoked permission
  // - Device disconnected
  // - Application called stop()
});

// User revokes permission:
// 1. All tracks from that device end
// 2. ended event fires
// 3. Future getUserMedia prompts again
```

### Preventing Fingerprinting

Multiple protections against device fingerprinting:

1. **Limited enumeration without permission**
   - Max 2 bits of information (has camera/mic)

2. **Origin-specific deviceIds**
   - Same device = different ID per origin
   - Cannot track across websites

3. **Empty labels without permission**
   - No device names without consent

4. **Controlled groupId exposure**
   - Only available after permission

## Privacy Best Practices

### 1. Request Minimal Permissions

```javascript
// Bad: requesting unnecessary permissions
getUserMedia({ video: true, audio: true })  // when only need video

// Good: request only what you need
getUserMedia({ video: true })
```

### 2. Release Devices When Done

```javascript
// Always stop tracks when finished
function cleanup(stream) {
  stream.getTracks().forEach(track => track.stop());
}

// On page unload
window.addEventListener('beforeunload', () => {
  cleanup(stream);
});

// On modal close
closeButton.addEventListener('click', () => {
  cleanup(stream);
  closeModal();
});
```

### 3. Explain Why Permission Needed

```javascript
async function requestCameraWithExplanation() {
  // Show explanation before requesting
  await showDialog(
    'Camera Access',
    'We need access to your camera to enable video calls.'
  );

  try {
    return await navigator.mediaDevices.getUserMedia({ video: true });
  } catch (error) {
    if (error.name === 'NotAllowedError') {
      showDialog(
        'Permission Denied',
        'Camera access is required for video calls. Please allow access in browser settings.'
      );
    }
    throw error;
  }
}
```

### 4. Check Permission Status First

```javascript
async function smartRequestCamera() {
  // Check current permission
  const permission = await navigator.permissions.query({ name: 'camera' });

  if (permission.state === 'denied') {
    showDialog(
      'Permission Denied',
      'Camera access was previously denied. Please enable it in browser settings.'
    );
    return null;
  }

  if (permission.state === 'granted') {
    // Already have permission, request directly
    return await navigator.mediaDevices.getUserMedia({ video: true });
  }

  // Will prompt user
  return await navigator.mediaDevices.getUserMedia({ video: true });
}
```

### 5. Respect User Privacy Preferences

```javascript
class PrivacyAwareCapture {
  constructor() {
    this.userPreferences = this.loadPreferences();
  }

  loadPreferences() {
    return {
      allowCamera: localStorage.getItem('allowCamera') !== 'false',
      allowMicrophone: localStorage.getItem('allowMicrophone') !== 'false'
    };
  }

  async requestAccess() {
    const constraints = {};

    if (this.userPreferences.allowCamera) {
      constraints.video = true;
    }

    if (this.userPreferences.allowMicrophone) {
      constraints.audio = true;
    }

    if (!constraints.video && !constraints.audio) {
      throw new Error('User has disabled all media access');
    }

    return await navigator.mediaDevices.getUserMedia(constraints);
  }

  updatePreference(type, allowed) {
    localStorage.setItem(`allow${type}`, allowed);
    this.userPreferences[`allow${type}`] = allowed;
  }
}
```

## User Trust

### Clear Communication

```javascript
// Show what's being captured
async function transparentCapture() {
  showMessage('Requesting camera access for video preview');

  const stream = await navigator.mediaDevices.getUserMedia({ video: true });

  // Show preview so user knows camera is active
  videoElement.srcObject = stream;
  showMessage('Camera is active - you should see preview above');

  return stream;
}
```

### Visible Feedback

```javascript
// Show clear indicators
class CaptureIndicator {
  start() {
    // Add visual indicator
    document.body.classList.add('camera-active');

    // Show notification
    this.showNotification('Camera is active');
  }

  stop() {
    // Remove indicator
    document.body.classList.remove('camera-active');

    // Show notification
    this.showNotification('Camera stopped');
  }

  showNotification(message) {
    const notification = document.createElement('div');
    notification.className = 'capture-notification';
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => notification.remove(), 3000);
  }
}
```

### Data Handling Transparency

```javascript
// Explain data handling
const agreement = await showConsentDialog({
  title: 'Camera Access',
  message: 'We need camera access for video calls.',
  details: [
    'Video is transmitted directly to other participants',
    'No recording is made without your explicit consent',
    'You can disable camera at any time'
  ],
  buttons: ['Allow', 'Deny']
});

if (agreement === 'Allow') {
  const stream = await navigator.mediaDevices.getUserMedia({ video: true });
}
```

## Compliance Considerations

### GDPR

- Obtain explicit consent before accessing camera/microphone
- Provide clear privacy policy
- Allow users to withdraw consent
- Implement data minimization (only request needed permissions)

### California Consumer Privacy Act (CCPA)

- Disclose what data is collected
- Provide opt-out mechanisms
- Respond to user data requests

### Implementation

```javascript
class ComplianceAwareCapture {
  async requestWithConsent() {
    // Show privacy policy and obtain consent
    const consent = await this.showConsentForm();

    if (!consent.granted) {
      throw new Error('User did not consent');
    }

    // Log consent
    await this.logConsent(consent);

    // Request media
    return await navigator.mediaDevices.getUserMedia({
      video: consent.allowCamera,
      audio: consent.allowMicrophone
    });
  }

  async showConsentForm() {
    // Implementation of consent form
    return {
      granted: true,
      allowCamera: true,
      allowMicrophone: true,
      timestamp: new Date().toISOString()
    };
  }

  async logConsent(consent) {
    // Log for compliance purposes
    console.log('Consent logged:', consent);
  }
}
```

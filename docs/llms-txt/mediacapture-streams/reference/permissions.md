# Permissions Integration

Guide to integrating the Media Capture and Streams API with the Permissions API and Permissions Policy (Feature Policy).

## Permissions API

The Permissions API allows querying and monitoring permission state without triggering a permission prompt.

### Permission Names

- `"camera"`: Video device access (getUserMedia video)
- `"microphone"`: Audio device access (getUserMedia audio)

### Querying Permission State

```javascript
// Check camera permission
const cameraPermission = await navigator.permissions.query({ name: 'camera' });
console.log('Camera permission:', cameraPermission.state);

// Check microphone permission
const micPermission = await navigator.permissions.query({ name: 'microphone' });
console.log('Microphone permission:', micPermission.state);
```

### Permission States

**granted**: Permission has been granted

```javascript
if (permission.state === 'granted') {
  // Can call getUserMedia without prompt
  const stream = await navigator.mediaDevices.getUserMedia({ video: true });
}
```

**denied**: Permission has been denied

```javascript
if (permission.state === 'denied') {
  // getUserMedia will fail immediately
  // Show instructions to enable in browser settings
  showPermissionDeniedInstructions();
}
```

**prompt**: Permission will be requested

```javascript
if (permission.state === 'prompt') {
  // getUserMedia will show permission dialog
  // User has not yet made a decision
  showPermissionExplanation();
}
```

### Monitoring Permission Changes

```javascript
const permission = await navigator.permissions.query({ name: 'camera' });

permission.addEventListener('change', () => {
  console.log('Camera permission changed to:', permission.state);

  switch (permission.state) {
    case 'granted':
      onPermissionGranted();
      break;
    case 'denied':
      onPermissionDenied();
      break;
    case 'prompt':
      onPermissionReset();
      break;
  }
});
```

## Permission Management Patterns

### Check Before Request

```javascript
async function smartRequestCamera() {
  try {
    const permission = await navigator.permissions.query({ name: 'camera' });

    switch (permission.state) {
      case 'granted':
        console.log('Permission already granted');
        return await navigator.mediaDevices.getUserMedia({ video: true });

      case 'denied':
        console.log('Permission denied');
        showPermissionDeniedMessage();
        return null;

      case 'prompt':
        console.log('Will prompt user');
        showPermissionExplanation();
        return await navigator.mediaDevices.getUserMedia({ video: true });
    }
  } catch (error) {
    console.error('Failed to request camera:', error);
    throw error;
  }
}
```

### Progressive Permission Request

Request permissions one at a time:

```javascript
async function requestPermissionsProgressively() {
  // First check camera
  const cameraPermission = await navigator.permissions.query({ name: 'camera' });

  if (cameraPermission.state === 'denied') {
    showMessage('Camera access is required');
    return null;
  }

  // Request camera
  const videoStream = await navigator.mediaDevices.getUserMedia({ video: true });
  console.log('Camera access granted');

  // Then ask about microphone
  const micPermission = await navigator.permissions.query({ name: 'microphone' });

  if (micPermission.state === 'prompt') {
    const addAudio = await confirm('Enable microphone for audio?');
    if (addAudio) {
      const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const audioTrack = audioStream.getAudioTracks()[0];
      videoStream.addTrack(audioTrack);
    }
  }

  return videoStream;
}
```

### Permission Status Monitor

```javascript
class PermissionMonitor {
  constructor() {
    this.permissions = new Map();
    this.init();
  }

  async init() {
    await this.registerPermission('camera');
    await this.registerPermission('microphone');
  }

  async registerPermission(name) {
    try {
      const permission = await navigator.permissions.query({ name });

      this.permissions.set(name, permission);

      console.log(`${name} permission:`, permission.state);

      permission.addEventListener('change', () => {
        console.log(`${name} permission changed to:`, permission.state);
        this.onPermissionChange(name, permission.state);
      });
    } catch (error) {
      console.warn(`Failed to query ${name} permission:`, error);
    }
  }

  onPermissionChange(name, state) {
    console.log(`Permission ${name} changed to ${state}`);

    switch (state) {
      case 'granted':
        this.notifyUser(`${name} access granted`);
        break;
      case 'denied':
        this.notifyUser(`${name} access denied`);
        break;
      case 'prompt':
        this.notifyUser(`${name} permission reset`);
        break;
    }
  }

  getState(name) {
    const permission = this.permissions.get(name);
    return permission ? permission.state : null;
  }

  notifyUser(message) {
    console.log('Notification:', message);
  }
}

// Usage
const monitor = new PermissionMonitor();
```

## Permissions Policy (Feature Policy)

Permissions Policy controls which features can be used in a document and its iframes.

### Default Allowlist

By default, camera and microphone are restricted to same-origin:

```
camera: (self)
microphone: (self)
```

### HTTP Header

Control via HTTP response header:

```http
Permissions-Policy: camera=(self "https://trusted.com"), microphone=(self)
```

**Syntax:**
- `self`: Same origin
- `*`: All origins
- `()` (empty): No origins (disabled)
- `("origin1" "origin2")`: Specific origins

### Examples

**Allow same-origin only:**
```http
Permissions-Policy: camera=(self), microphone=(self)
```

**Allow specific trusted origin:**
```http
Permissions-Policy: camera=(self "https://video-provider.com")
```

**Disable completely:**
```http
Permissions-Policy: camera=(), microphone=()
```

**Allow all origins (not recommended):**
```http
Permissions-Policy: camera=*, microphone=*
```

### iframe allow Attribute

Control permissions for embedded iframes:

```html
<!-- Allow camera and microphone -->
<iframe
  src="https://example.com/video-chat"
  allow="camera; microphone">
</iframe>
```

```html
<!-- Allow camera from specific origin -->
<iframe
  src="https://example.com"
  allow="camera https://video.example.com">
</iframe>
```

```html
<!-- Deny all permissions -->
<iframe
  src="https://example.com"
  allow="">
</iframe>
```

```html
<!-- Allow self (iframe's own origin) -->
<iframe
  src="https://example.com"
  allow="camera 'src'; microphone 'src'">
</iframe>
```

**Special values:**
- `'src'`: iframe's src origin
- `'self'`: Document's origin
- `'none'`: No origins

### Checking Policy

Check if feature is allowed:

```javascript
if (document.featurePolicy.allowsFeature('camera')) {
  console.log('Camera feature is allowed');
} else {
  console.log('Camera feature is blocked by policy');
}

// Check for specific origin
const allowed = document.featurePolicy.allowsFeature(
  'camera',
  'https://example.com'
);
```

### Handling Policy Violations

```javascript
async function requestCameraWithPolicyCheck() {
  // Check if feature is allowed
  if (!document.featurePolicy.allowsFeature('camera')) {
    showError('Camera access is disabled by security policy');
    return null;
  }

  try {
    return await navigator.mediaDevices.getUserMedia({ video: true });
  } catch (error) {
    if (error.name === 'SecurityError') {
      showError('Camera access blocked by security policy');
    }
    throw error;
  }
}
```

## Cross-Origin Scenarios

### Embedded Widget

Parent page embeds video chat widget:

**Parent page (https://example.com):**
```html
<!DOCTYPE html>
<html>
<head>
  <title>My Site</title>
</head>
<body>
  <!-- Grant camera and microphone to widget -->
  <iframe
    src="https://video-chat.com/widget"
    allow="camera; microphone"
    width="640"
    height="480">
  </iframe>
</body>
</html>
```

**Widget (https://video-chat.com/widget):**
```javascript
// Inside iframe
async function startVideoChat() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true
    });

    console.log('Camera and microphone access granted');
    return stream;
  } catch (error) {
    if (error.name === 'SecurityError') {
      // Parent didn't grant permission via allow attribute
      showError('Widget needs camera/microphone permission from parent page');
    } else if (error.name === 'NotAllowedError') {
      // User denied permission
      showError('Please allow camera/microphone access');
    }
    throw error;
  }
}
```

### Nested iframes

Permissions must be delegated through the chain:

```html
<!-- Main page -->
<iframe
  src="https://middle.com"
  allow="camera; microphone">
</iframe>
```

```html
<!-- middle.com -->
<iframe
  src="https://inner.com"
  allow="camera 'src'; microphone 'src'">
</iframe>
```

```javascript
// inner.com
const stream = await navigator.mediaDevices.getUserMedia({ video: true });
// Works if all ancestors granted permission
```

## Best Practices

### 1. Check Permissions Before Requesting

```javascript
async function checkThenRequest() {
  const permission = await navigator.permissions.query({ name: 'camera' });

  if (permission.state === 'denied') {
    // Don't try to request, show instructions instead
    showPermissionInstructions();
    return null;
  }

  return await navigator.mediaDevices.getUserMedia({ video: true });
}
```

### 2. Monitor Permission Changes

```javascript
async function setupPermissionMonitoring() {
  const permission = await navigator.permissions.query({ name: 'camera' });

  permission.addEventListener('change', () => {
    handlePermissionChange(permission.state);
  });
}
```

### 3. Use Permissions Policy for Security

```http
# Restrict to same-origin by default
Permissions-Policy: camera=(self), microphone=(self)
```

### 4. Explicit iframe Permissions

```html
<!-- Always be explicit about iframe permissions -->
<iframe
  src="https://trusted.com"
  allow="camera; microphone">
</iframe>
```

### 5. Handle Policy Errors Gracefully

```javascript
try {
  const stream = await navigator.mediaDevices.getUserMedia({ video: true });
} catch (error) {
  if (error.name === 'SecurityError') {
    // Check if policy issue
    if (!document.featurePolicy.allowsFeature('camera')) {
      showError('Camera blocked by security policy');
    } else {
      showError('Security error occurred');
    }
  }
}
```

## Complete Permission Manager

```javascript
class MediaPermissionManager {
  constructor() {
    this.permissions = new Map();
  }

  async initialize() {
    await this.checkPermissions();
    await this.checkPolicy();
  }

  async checkPermissions() {
    const features = ['camera', 'microphone'];

    for (const feature of features) {
      try {
        const permission = await navigator.permissions.query({ name: feature });

        this.permissions.set(feature, permission);

        console.log(`${feature}:`, permission.state);

        permission.addEventListener('change', () => {
          console.log(`${feature} changed to:`, permission.state);
          this.onPermissionChange(feature, permission.state);
        });
      } catch (error) {
        console.warn(`Failed to query ${feature}:`, error);
      }
    }
  }

  checkPolicy() {
    const features = ['camera', 'microphone'];

    for (const feature of features) {
      const allowed = document.featurePolicy?.allowsFeature(feature);
      console.log(`${feature} allowed by policy:`, allowed ?? 'unknown');

      if (allowed === false) {
        console.warn(`${feature} blocked by Permissions Policy`);
      }
    }
  }

  getPermissionState(feature) {
    const permission = this.permissions.get(feature);
    return permission ? permission.state : null;
  }

  isPolicyAllowed(feature) {
    return document.featurePolicy?.allowsFeature(feature) ?? true;
  }

  async requestMedia(constraints) {
    // Check policy first
    if (constraints.video && !this.isPolicyAllowed('camera')) {
      throw new Error('Camera blocked by Permissions Policy');
    }

    if (constraints.audio && !this.isPolicyAllowed('microphone')) {
      throw new Error('Microphone blocked by Permissions Policy');
    }

    // Check permission state
    if (constraints.video) {
      const state = this.getPermissionState('camera');
      if (state === 'denied') {
        throw new Error('Camera permission denied');
      }
    }

    if (constraints.audio) {
      const state = this.getPermissionState('microphone');
      if (state === 'denied') {
        throw new Error('Microphone permission denied');
      }
    }

    // Request media
    return await navigator.mediaDevices.getUserMedia(constraints);
  }

  onPermissionChange(feature, state) {
    console.log(`Permission ${feature} changed to ${state}`);
    // Handle permission changes
  }
}

// Usage
const manager = new MediaPermissionManager();
await manager.initialize();

try {
  const stream = await manager.requestMedia({ video: true, audio: true });
} catch (error) {
  console.error('Failed to get media:', error);
}
```

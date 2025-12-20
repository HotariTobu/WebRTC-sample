# Error Handling

Comprehensive guide to handling errors in the Media Capture and Streams API, including common error types, causes, and recovery strategies.

## Error Types

### NotAllowedError

User denied permission to access media devices.

**Causes:**
- User clicked "Deny" or "Block" in permission dialog
- Permission was previously denied
- Permissions Policy blocks access
- Insecure context (HTTP instead of HTTPS)

```javascript
try {
  const stream = await navigator.mediaDevices.getUserMedia({ video: true });
} catch (error) {
  if (error.name === 'NotAllowedError') {
    console.error('User denied camera access');
    showPermissionDeniedMessage();
  }
}
```

**Recovery:**
- Show clear instructions on how to grant permission
- Provide alternative functionality
- Explain why permission is needed

### NotFoundError

No devices available or matching constraints.

**Causes:**
- No camera or microphone connected
- All devices are disabled in system settings
- No device matches the exact constraints

```javascript
try {
  const stream = await navigator.mediaDevices.getUserMedia({ video: true });
} catch (error) {
  if (error.name === 'NotFoundError') {
    console.error('No camera found');
    showNoDeviceMessage();
  }
}
```

**Recovery:**
- Ask user to connect a device
- Relax constraints and try again
- Offer alternative input method

### NotReadableError

Device is in use or hardware error occurred.

**Causes:**
- Another application is using the device
- Hardware malfunction
- OS-level device lock
- Device permissions at OS level

```javascript
try {
  const stream = await navigator.mediaDevices.getUserMedia({ video: true });
} catch (error) {
  if (error.name === 'NotReadableError') {
    console.error('Camera is in use or not accessible');
    showDeviceInUseMessage();
  }
}
```

**Recovery:**
- Ask user to close other applications using the device
- Try again after a delay
- Switch to different device

### OverconstrainedError

Constraints cannot be satisfied by any device.

**Causes:**
- Resolution too high for available cameras
- Exact constraint value not supported
- Conflicting constraints
- Specific device not available

```javascript
try {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: {
      width: { exact: 4000 },
      height: { exact: 3000 }
    }
  });
} catch (error) {
  if (error.name === 'OverconstrainedError') {
    console.error('Constraints cannot be satisfied');
    console.log('Failed constraint:', error.constraint);

    // Try with relaxed constraints
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: 4000 },
        height: { ideal: 3000 }
      }
    });
  }
}
```

**Properties:**
- `constraint`: Name of the constraint that could not be satisfied

**Recovery:**
- Use `ideal` instead of `exact`
- Reduce quality requirements
- Remove problematic constraints

### TypeError

Invalid constraints or parameters.

**Causes:**
- Malformed constraint object
- Invalid constraint values
- Missing required parameters

```javascript
try {
  // Invalid constraint structure
  const stream = await navigator.mediaDevices.getUserMedia({
    video: "not a valid constraint"  // Should be boolean or object
  });
} catch (error) {
  if (error.name === 'TypeError') {
    console.error('Invalid constraints');
    fixConstraintsAndRetry();
  }
}
```

**Recovery:**
- Validate constraint structure
- Use proper constraint format
- Check API documentation

### SecurityError

API called from insecure context.

**Causes:**
- Page loaded over HTTP instead of HTTPS
- Cross-origin iframe without proper permissions
- Feature disabled by Permissions Policy

```javascript
if (location.protocol !== 'https:' && location.hostname !== 'localhost') {
  console.error('getUserMedia requires HTTPS');
  showSecurityError();
}

try {
  const stream = await navigator.mediaDevices.getUserMedia({ video: true });
} catch (error) {
  if (error.name === 'SecurityError') {
    console.error('Security error - check HTTPS and permissions');
  }
}
```

**Recovery:**
- Use HTTPS
- Fix Permissions Policy
- Ensure proper iframe permissions

### AbortError

Operation was aborted.

**Causes:**
- Multiple simultaneous getUserMedia calls
- Page navigation during request
- User agent aborted the operation

```javascript
try {
  const stream = await navigator.mediaDevices.getUserMedia({ video: true });
} catch (error) {
  if (error.name === 'AbortError') {
    console.error('Operation was aborted');
    // Retry if appropriate
  }
}
```

## Complete Error Handler

```javascript
async function requestUserMedia(constraints) {
  try {
    const stream = await navigator.mediaDevices.getUserMedia(constraints);
    console.log('Media access granted');
    return stream;

  } catch (error) {
    console.error('getUserMedia error:', error.name, error.message);

    switch (error.name) {
      case 'NotAllowedError':
        handlePermissionDenied();
        break;

      case 'NotFoundError':
        handleNoDevice();
        break;

      case 'NotReadableError':
        handleDeviceInUse();
        break;

      case 'OverconstrainedError':
        return handleOverconstrained(error, constraints);

      case 'TypeError':
        handleInvalidConstraints();
        break;

      case 'SecurityError':
        handleSecurityError();
        break;

      case 'AbortError':
        handleAborted();
        break;

      default:
        handleUnknownError(error);
    }

    throw error;
  }
}

function handlePermissionDenied() {
  showMessage(
    'Camera/Microphone Access Denied',
    'Please allow access in your browser settings.',
    'error'
  );
}

function handleNoDevice() {
  showMessage(
    'No Camera/Microphone Found',
    'Please connect a camera or microphone and try again.',
    'warning'
  );
}

function handleDeviceInUse() {
  showMessage(
    'Device In Use',
    'Please close other applications using your camera/microphone.',
    'warning'
  );
}

async function handleOverconstrained(error, originalConstraints) {
  console.log('Failed constraint:', error.constraint);

  showMessage(
    'Quality Not Available',
    'Trying with lower quality settings...',
    'info'
  );

  // Try with relaxed constraints
  const relaxed = relaxConstraints(originalConstraints);
  return await navigator.mediaDevices.getUserMedia(relaxed);
}

function handleInvalidConstraints() {
  showMessage(
    'Configuration Error',
    'Invalid media settings. Using defaults.',
    'error'
  );
}

function handleSecurityError() {
  showMessage(
    'Security Error',
    'This feature requires HTTPS. Please use a secure connection.',
    'error'
  );
}

function handleAborted() {
  showMessage(
    'Request Aborted',
    'Media request was cancelled. Please try again.',
    'warning'
  );
}

function handleUnknownError(error) {
  showMessage(
    'Unexpected Error',
    `An error occurred: ${error.message}`,
    'error'
  );
}
```

## Constraint Relaxation

Handle overconstrained errors by progressively relaxing constraints:

```javascript
function relaxConstraints(constraints) {
  const relaxed = JSON.parse(JSON.stringify(constraints));

  // Convert exact to ideal
  if (relaxed.video) {
    Object.keys(relaxed.video).forEach(key => {
      if (relaxed.video[key].exact !== undefined) {
        relaxed.video[key] = { ideal: relaxed.video[key].exact };
      }
    });
  }

  if (relaxed.audio) {
    Object.keys(relaxed.audio).forEach(key => {
      if (relaxed.audio[key].exact !== undefined) {
        relaxed.audio[key] = { ideal: relaxed.audio[key].exact };
      }
    });
  }

  return relaxed;
}

// Progressive fallback
async function getUserMediaWithFallback() {
  const attempts = [
    // Attempt 1: High quality
    {
      video: {
        width: { ideal: 1920 },
        height: { ideal: 1080 },
        frameRate: { ideal: 60 }
      },
      audio: true
    },
    // Attempt 2: Medium quality
    {
      video: {
        width: { ideal: 1280 },
        height: { ideal: 720 },
        frameRate: { ideal: 30 }
      },
      audio: true
    },
    // Attempt 3: Low quality
    {
      video: {
        width: { ideal: 640 },
        height: { ideal: 480 }
      },
      audio: true
    },
    // Attempt 4: Any video
    {
      video: true,
      audio: true
    }
  ];

  for (const constraints of attempts) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      console.log('Success with constraints:', constraints);
      return stream;
    } catch (error) {
      if (error.name === 'OverconstrainedError') {
        console.log('Constraints too high, trying next fallback...');
        continue;
      }
      // Other errors, don't retry
      throw error;
    }
  }

  throw new Error('All getUserMedia attempts failed');
}
```

## Retry Logic

Implement smart retry logic for transient errors:

```javascript
async function getUserMediaWithRetry(constraints, maxRetries = 3, delayMs = 1000) {
  let lastError;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`Attempt ${attempt} of ${maxRetries}`);
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      console.log('Success!');
      return stream;

    } catch (error) {
      lastError = error;
      console.error(`Attempt ${attempt} failed:`, error.name);

      // Don't retry these errors
      if (['NotAllowedError', 'TypeError', 'SecurityError'].includes(error.name)) {
        throw error;
      }

      // Retry for these errors
      if (['NotReadableError', 'AbortError'].includes(error.name)) {
        if (attempt < maxRetries) {
          console.log(`Waiting ${delayMs}ms before retry...`);
          await new Promise(resolve => setTimeout(resolve, delayMs));
          continue;
        }
      }

      // Don't retry other errors
      throw error;
    }
  }

  throw lastError;
}

// Usage
try {
  const stream = await getUserMediaWithRetry({ video: true, audio: true });
} catch (error) {
  console.error('All retry attempts failed:', error);
}
```

## Permission Status Checking

Check permission status before requesting:

```javascript
async function checkPermissionAndRequest(name) {
  try {
    // Check current permission status
    const result = await navigator.permissions.query({ name });

    console.log(`${name} permission:`, result.state);
    // "granted", "denied", or "prompt"

    if (result.state === 'denied') {
      showMessage(
        'Permission Denied',
        `${name} access was previously denied. Please enable it in browser settings.`,
        'error'
      );
      return null;
    }

    if (result.state === 'granted') {
      console.log('Permission already granted');
    } else {
      console.log('Will prompt user for permission');
    }

    // Request media
    const stream = await navigator.mediaDevices.getUserMedia({
      [name === 'camera' ? 'video' : 'audio']: true
    });

    return stream;

  } catch (error) {
    console.error('Permission check or request failed:', error);
    throw error;
  }
}

// Usage
const stream = await checkPermissionAndRequest('camera');
```

## User-Friendly Error Messages

Provide clear, actionable error messages:

```javascript
const errorMessages = {
  NotAllowedError: {
    title: 'Permission Denied',
    message: 'Please click the camera icon in your browser address bar and allow access.',
    action: 'Show Instructions'
  },
  NotFoundError: {
    title: 'No Camera Found',
    message: 'Please connect a camera and refresh the page.',
    action: 'Refresh'
  },
  NotReadableError: {
    title: 'Camera In Use',
    message: 'Your camera might be in use by another application. Please close other apps and try again.',
    action: 'Try Again'
  },
  OverconstrainedError: {
    title: 'Camera Settings Not Supported',
    message: 'Your camera doesn\'t support the requested quality. Using available settings.',
    action: 'Continue'
  },
  SecurityError: {
    title: 'Secure Connection Required',
    message: 'Camera access requires HTTPS. Please use https:// in the URL.',
    action: 'Learn More'
  }
};

function showUserFriendlyError(error) {
  const info = errorMessages[error.name] || {
    title: 'Unexpected Error',
    message: error.message,
    action: 'OK'
  };

  showErrorDialog(info.title, info.message, info.action);
}
```

## Error Recovery Strategies

### Device Switching

Switch to alternative device if current fails:

```javascript
async function getStreamWithFallbackDevice(kind) {
  const devices = await navigator.mediaDevices.enumerateDevices();
  const targetDevices = devices.filter(d => d.kind === `${kind}input`);

  for (const device of targetDevices) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        [kind]: { deviceId: { exact: device.deviceId } }
      });
      console.log('Using device:', device.label);
      return stream;
    } catch (error) {
      console.warn('Device failed:', device.label, error.name);
      continue;
    }
  }

  throw new Error(`No working ${kind} device found`);
}

// Usage
try {
  const stream = await getStreamWithFallbackDevice('video');
} catch (error) {
  console.error('All cameras failed');
}
```

### Graceful Degradation

Start with video+audio, fall back to video-only or audio-only:

```javascript
async function getStreamGracefully() {
  try {
    // Try video + audio
    return await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true
    });
  } catch (error) {
    console.warn('Video+audio failed, trying video only');

    try {
      // Try video only
      return await navigator.mediaDevices.getUserMedia({
        video: true
      });
    } catch (error) {
      console.warn('Video failed, trying audio only');

      // Try audio only
      return await navigator.mediaDevices.getUserMedia({
        audio: true
      });
    }
  }
}
```

## Best Practices

### 1. Always Handle Errors

```javascript
// Bad: No error handling
const stream = await navigator.mediaDevices.getUserMedia({ video: true });

// Good: Comprehensive error handling
try {
  const stream = await navigator.mediaDevices.getUserMedia({ video: true });
  handleSuccess(stream);
} catch (error) {
  handleError(error);
}
```

### 2. Provide Clear User Feedback

```javascript
try {
  showLoading('Requesting camera access...');
  const stream = await navigator.mediaDevices.getUserMedia({ video: true });
  hideLoading();
  showSuccess('Camera access granted!');
} catch (error) {
  hideLoading();
  showUserFriendlyError(error);
}
```

### 3. Check Prerequisites

```javascript
// Check for API support
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
  showError('Your browser doesn\'t support camera access');
  return;
}

// Check for secure context
if (location.protocol !== 'https:' && location.hostname !== 'localhost') {
  showError('Camera access requires HTTPS');
  return;
}

// Then request media
const stream = await requestUserMedia({ video: true });
```

### 4. Log for Debugging

```javascript
try {
  const stream = await navigator.mediaDevices.getUserMedia(constraints);
  console.log('Success:', {
    videoTracks: stream.getVideoTracks().length,
    audioTracks: stream.getAudioTracks().length
  });
} catch (error) {
  console.error('getUserMedia failed:', {
    name: error.name,
    message: error.message,
    constraint: error.constraint,
    constraints: constraints
  });
}
```

### 5. Use Fallbacks

```javascript
async function robustGetUserMedia(constraints) {
  try {
    return await navigator.mediaDevices.getUserMedia(constraints);
  } catch (error) {
    if (error.name === 'OverconstrainedError') {
      // Relax constraints
      return await navigator.mediaDevices.getUserMedia(
        relaxConstraints(constraints)
      );
    }
    throw error;
  }
}
```

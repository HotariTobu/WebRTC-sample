# MediaDevices Interface

The MediaDevices interface provides access to connected media input devices like cameras and microphones. It is the main entry point for requesting user media and enumerating available devices.

## Interface Definition

```javascript
interface MediaDevices : EventTarget {
  attribute EventHandler ondevicechange;
  Promise<sequence<MediaDeviceInfo>> enumerateDevices();
  MediaTrackSupportedConstraints getSupportedConstraints();
  Promise<MediaStream> getUserMedia(optional MediaStreamConstraints constraints = {});
};
```

## Accessing MediaDevices

The MediaDevices interface is accessed through `navigator.mediaDevices`:

```javascript
const mediaDevices = navigator.mediaDevices;

// Check if available
if (!navigator.mediaDevices) {
  console.error('MediaDevices not supported');
}
```

## Methods

### getUserMedia(constraints)

Requests access to media devices and returns a MediaStream:

```javascript
const stream = await navigator.mediaDevices.getUserMedia({
  video: true,
  audio: true
});

console.log('Got stream with tracks:', stream.getTracks().length);
```

**Parameters:**
- `constraints` (optional): MediaStreamConstraints object

**Returns:**
- Promise that resolves to MediaStream or rejects with error

**See:** [getUserMedia Guide](../guides/getusermedia.md) for detailed usage

### enumerateDevices()

Lists available media input and output devices:

```javascript
const devices = await navigator.mediaDevices.enumerateDevices();

devices.forEach(device => {
  console.log(device.kind, ':', device.label);
  console.log('  Device ID:', device.deviceId);
  console.log('  Group ID:', device.groupId);
});
```

**Returns:**
- Promise that resolves to array of MediaDeviceInfo objects

**Device kinds:**
- `"audioinput"`: Microphones
- `"audiooutput"`: Speakers/headphones
- `"videoinput"`: Cameras

**Privacy considerations:**

Without active capture (no getUserMedia granted):
```javascript
// Limited information
// - Generic labels like "camera" or "microphone"
// - Empty string for deviceId and groupId
// - Only shows up to 1 camera and 1 microphone
```

With active capture (getUserMedia permission granted):
```javascript
// Full information
// - Real device labels: "FaceTime HD Camera"
// - Persistent deviceId for selection
// - groupId to identify related devices
// - All available devices listed
```

### getSupportedConstraints()

Returns which constraints are supported by the browser:

```javascript
const supported = navigator.mediaDevices.getSupportedConstraints();

console.log('Supported constraints:');
console.log('  width:', supported.width);
console.log('  height:', supported.height);
console.log('  facingMode:', supported.facingMode);
console.log('  echoCancellation:', supported.echoCancellation);
```

**Returns:**
- MediaTrackSupportedConstraints object with boolean properties

**Common supported constraints:**
```javascript
{
  width: true,
  height: true,
  aspectRatio: true,
  frameRate: true,
  facingMode: true,
  resizeMode: true,
  volume: true,
  sampleRate: true,
  sampleSize: true,
  echoCancellation: true,
  autoGainControl: true,
  noiseSuppression: true,
  latency: true,
  channelCount: true,
  deviceId: true,
  groupId: true
}
```

Use this to check feature support before using advanced constraints:

```javascript
const supported = navigator.mediaDevices.getSupportedConstraints();

const constraints = { video: true };

if (supported.facingMode) {
  constraints.video = { facingMode: 'user' };
}

if (supported.echoCancellation) {
  constraints.audio = { echoCancellation: true };
}

const stream = await navigator.mediaDevices.getUserMedia(constraints);
```

## Events

### devicechange

Fired when the list of available devices changes:

```javascript
navigator.mediaDevices.addEventListener('devicechange', async () => {
  console.log('Device list changed');

  const devices = await navigator.mediaDevices.enumerateDevices();
  console.log('Current devices:', devices.length);

  updateDeviceList(devices);
});
```

**Triggers:**
- Device plugged in or unplugged
- Device enabled or disabled
- Permissions changed

This event allows applications to respond to hardware changes in real-time.

## Usage Patterns

### Complete Device Management

```javascript
class DeviceManager {
  constructor() {
    this.devices = [];
    this.setupListeners();
  }

  async setupListeners() {
    // Listen for device changes
    navigator.mediaDevices.addEventListener('devicechange', () => {
      this.updateDevices();
    });

    // Initial device list
    await this.updateDevices();
  }

  async updateDevices() {
    this.devices = await navigator.mediaDevices.enumerateDevices();
    console.log('Devices updated:', this.devices.length);
    this.displayDevices();
  }

  displayDevices() {
    const cameras = this.devices.filter(d => d.kind === 'videoinput');
    const microphones = this.devices.filter(d => d.kind === 'audioinput');
    const speakers = this.devices.filter(d => d.kind === 'audiooutput');

    console.log('Cameras:', cameras.length);
    console.log('Microphones:', microphones.length);
    console.log('Speakers:', speakers.length);
  }

  async getStream(videoDeviceId, audioDeviceId) {
    const constraints = {
      video: videoDeviceId ? { deviceId: { exact: videoDeviceId } } : true,
      audio: audioDeviceId ? { deviceId: { exact: audioDeviceId } } : true
    };

    return await navigator.mediaDevices.getUserMedia(constraints);
  }
}

// Usage
const manager = new DeviceManager();
```

### Device Selection UI

```javascript
async function populateDeviceList() {
  // Request permission first to get labels
  const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });

  // Now enumerate with full information
  const devices = await navigator.mediaDevices.enumerateDevices();

  // Populate camera dropdown
  const cameraSelect = document.getElementById('cameraSelect');
  devices
    .filter(device => device.kind === 'videoinput')
    .forEach(device => {
      const option = document.createElement('option');
      option.value = device.deviceId;
      option.text = device.label || `Camera ${cameraSelect.length + 1}`;
      cameraSelect.appendChild(option);
    });

  // Populate microphone dropdown
  const micSelect = document.getElementById('micSelect');
  devices
    .filter(device => device.kind === 'audioinput')
    .forEach(device => {
      const option = document.createElement('option');
      option.value = device.deviceId;
      option.text = device.label || `Microphone ${micSelect.length + 1}`;
      micSelect.appendChild(option);
    });

  // Stop the temporary stream
  stream.getTracks().forEach(track => track.stop());
}
```

### Switching Devices

```javascript
async function switchToDevice(deviceId, kind) {
  // Stop current tracks
  const currentTracks = kind === 'video'
    ? stream.getVideoTracks()
    : stream.getAudioTracks();

  currentTracks.forEach(track => track.stop());

  // Get new track with selected device
  const constraints = {
    [kind]: { deviceId: { exact: deviceId } }
  };

  const newStream = await navigator.mediaDevices.getUserMedia(constraints);
  const newTrack = kind === 'video'
    ? newStream.getVideoTracks()[0]
    : newStream.getAudioTracks()[0];

  // Replace in stream
  currentTracks.forEach(track => stream.removeTrack(track));
  stream.addTrack(newTrack);

  console.log(`Switched to ${kind} device:`, newTrack.label);
}

// Usage
switchToDevice('device-id-123', 'video');
```

### Monitoring Device Availability

```javascript
class DeviceMonitor {
  constructor() {
    this.availableDevices = new Map();
    this.init();
  }

  async init() {
    await this.checkDevices();

    navigator.mediaDevices.addEventListener('devicechange', () => {
      this.checkDevices();
    });
  }

  async checkDevices() {
    const devices = await navigator.mediaDevices.enumerateDevices();

    // Track cameras
    const cameras = devices.filter(d => d.kind === 'videoinput');
    const cameraIds = cameras.map(d => d.deviceId).join(',');

    if (this.availableDevices.get('cameras') !== cameraIds) {
      this.availableDevices.set('cameras', cameraIds);
      this.onCameraChange(cameras);
    }

    // Track microphones
    const mics = devices.filter(d => d.kind === 'audioinput');
    const micIds = mics.map(d => d.deviceId).join(',');

    if (this.availableDevices.get('microphones') !== micIds) {
      this.availableDevices.set('microphones', micIds);
      this.onMicrophoneChange(mics);
    }
  }

  onCameraChange(cameras) {
    console.log('Camera configuration changed');
    console.log('Available cameras:', cameras.length);

    if (cameras.length === 0) {
      this.notifyNoCameras();
    }
  }

  onMicrophoneChange(mics) {
    console.log('Microphone configuration changed');
    console.log('Available microphones:', mics.length);

    if (mics.length === 0) {
      this.notifyNoMicrophones();
    }
  }

  notifyNoCameras() {
    console.warn('No cameras available');
  }

  notifyNoMicrophones() {
    console.warn('No microphones available');
  }
}
```

### Progressive Permission Request

Request permissions incrementally based on user needs:

```javascript
async function requestVideoOnly() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    console.log('Video permission granted');
    return stream;
  } catch (error) {
    console.error('Video permission denied');
    throw error;
  }
}

async function requestAudioToo(existingStream) {
  try {
    const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const audioTrack = audioStream.getAudioTracks()[0];

    existingStream.addTrack(audioTrack);
    console.log('Audio permission granted');
    return existingStream;
  } catch (error) {
    console.error('Audio permission denied');
    // Continue with video only
    return existingStream;
  }
}

// Usage
const stream = await requestVideoOnly();
// Later, if user wants to enable audio
await requestAudioToo(stream);
```

### Feature Detection

```javascript
function checkMediaCapabilities() {
  const results = {
    mediaDevicesSupported: !!navigator.mediaDevices,
    getUserMediaSupported: !!(navigator.mediaDevices?.getUserMedia),
    enumerateDevicesSupported: !!(navigator.mediaDevices?.enumerateDevices)
  };

  if (results.getUserMediaSupported) {
    const constraints = navigator.mediaDevices.getSupportedConstraints();
    results.constraints = constraints;
  }

  return results;
}

// Usage
const capabilities = checkMediaCapabilities();
console.log('Browser capabilities:', capabilities);

if (!capabilities.getUserMediaSupported) {
  showError('Your browser does not support camera/microphone access');
}
```

## Common Patterns

### Getting Default Devices

```javascript
async function getDefaultDevices() {
  // Request with no specific device
  const stream = await navigator.mediaDevices.getUserMedia({
    video: true,
    audio: true
  });

  const videoTrack = stream.getVideoTracks()[0];
  const audioTrack = stream.getAudioTracks()[0];

  console.log('Default camera:', videoTrack.label);
  console.log('Default microphone:', audioTrack.label);

  return {
    videoDeviceId: videoTrack.getSettings().deviceId,
    audioDeviceId: audioTrack.getSettings().deviceId,
    stream
  };
}
```

### Finding Specific Device

```javascript
async function findDevice(kind, labelPattern) {
  const devices = await navigator.mediaDevices.enumerateDevices();

  return devices.find(device =>
    device.kind === kind &&
    device.label.toLowerCase().includes(labelPattern.toLowerCase())
  );
}

// Usage
const builtInCamera = await findDevice('videoinput', 'built-in');
if (builtInCamera) {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { deviceId: { exact: builtInCamera.deviceId } }
  });
}
```

### Grouped Devices

Devices with the same groupId are related (e.g., front and back cameras on same device):

```javascript
async function getDeviceGroups() {
  const devices = await navigator.mediaDevices.enumerateDevices();
  const groups = new Map();

  devices.forEach(device => {
    if (!groups.has(device.groupId)) {
      groups.set(device.groupId, []);
    }
    groups.get(device.groupId).push(device);
  });

  return groups;
}

// Usage
const groups = await getDeviceGroups();
groups.forEach((devices, groupId) => {
  console.log(`Group ${groupId}:`);
  devices.forEach(d => console.log(`  ${d.kind}: ${d.label}`));
});
```

## Security Considerations

### Secure Context Required

MediaDevices API requires HTTPS (or localhost):

```javascript
if (location.protocol !== 'https:' && location.hostname !== 'localhost') {
  console.error('getUserMedia requires HTTPS');
}
```

### Permission Persistence

Permissions are origin-specific and may persist across sessions:

```javascript
// Check permission status
const permission = await navigator.permissions.query({ name: 'camera' });
console.log('Camera permission:', permission.state);
// "granted", "denied", or "prompt"
```

### Device Fingerprinting Prevention

Device enumeration is intentionally limited without permission to prevent fingerprinting:

```javascript
// Without permission: limited info
const devicesWithoutPermission = await navigator.mediaDevices.enumerateDevices();
// Returns at most 1 camera and 1 microphone with no labels

// After getUserMedia: full info
const stream = await navigator.mediaDevices.getUserMedia({ video: true });
const devicesWithPermission = await navigator.mediaDevices.enumerateDevices();
// Returns all devices with real labels and IDs
```

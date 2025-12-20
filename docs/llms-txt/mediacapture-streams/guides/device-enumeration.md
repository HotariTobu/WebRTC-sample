# Device Enumeration

Device enumeration allows applications to discover and select from available media input and output devices. This guide covers how to list devices, handle device changes, and implement device selection.

## Basic Enumeration

List all available media devices:

```javascript
const devices = await navigator.mediaDevices.enumerateDevices();

devices.forEach(device => {
  console.log('Kind:', device.kind);
  console.log('Label:', device.label);
  console.log('Device ID:', device.deviceId);
  console.log('Group ID:', device.groupId);
  console.log('---');
});
```

**Device kinds:**
- `"videoinput"`: Cameras
- `"audioinput"`: Microphones
- `"audiooutput"`: Speakers/headphones

## Privacy Considerations

Device information exposure is controlled to prevent fingerprinting:

### Without Permission

Before granting getUserMedia permission:

```javascript
const devices = await navigator.mediaDevices.enumerateDevices();

// Limited information:
// - At most 1 camera and 1 microphone
// - Empty or generic labels
// - Empty deviceId and groupId

console.log(devices);
// [
//   { kind: 'videoinput', label: '', deviceId: '', groupId: '' },
//   { kind: 'audioinput', label: '', deviceId: '', groupId: '' }
// ]
```

### With Permission

After getUserMedia permission granted:

```javascript
// Request permission first
const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });

// Now enumerate with full information
const devices = await navigator.mediaDevices.enumerateDevices();

// Full information:
// - All devices listed
// - Real device labels
// - Persistent deviceId
// - groupId for related devices

console.log(devices);
// [
//   { kind: 'videoinput', label: 'FaceTime HD Camera', deviceId: 'abc123...', groupId: 'xyz...' },
//   { kind: 'videoinput', label: 'USB Camera', deviceId: 'def456...', groupId: 'uvw...' },
//   { kind: 'audioinput', label: 'Built-in Microphone', deviceId: 'ghi789...', groupId: 'xyz...' },
//   { kind: 'audiooutput', label: 'Built-in Speakers', deviceId: 'jkl012...', groupId: 'xyz...' }
// ]

// Clean up temporary stream
stream.getTracks().forEach(track => track.stop());
```

## Filtering Devices

### Get Cameras

```javascript
async function getCameras() {
  const devices = await navigator.mediaDevices.enumerateDevices();
  return devices.filter(device => device.kind === 'videoinput');
}

const cameras = await getCameras();
cameras.forEach(camera => {
  console.log('Camera:', camera.label || 'Unknown Camera');
});
```

### Get Microphones

```javascript
async function getMicrophones() {
  const devices = await navigator.mediaDevices.enumerateDevices();
  return devices.filter(device => device.kind === 'audioinput');
}

const microphones = await getMicrophones();
microphones.forEach(mic => {
  console.log('Microphone:', mic.label || 'Unknown Microphone');
});
```

### Get Speakers

```javascript
async function getSpeakers() {
  const devices = await navigator.mediaDevices.enumerateDevices();
  return devices.filter(device => device.kind === 'audiooutput');
}

const speakers = await getSpeakers();
speakers.forEach(speaker => {
  console.log('Speaker:', speaker.label || 'Unknown Speaker');
});
```

## Device Selection

### Select Specific Camera

```javascript
async function selectCamera(deviceId) {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: {
      deviceId: { exact: deviceId }
    }
  });

  return stream;
}

// Usage
const cameras = await getCameras();
const firstCamera = cameras[0];
const stream = await selectCamera(firstCamera.deviceId);
```

### Prefer Specific Device

Use `ideal` instead of `exact` for fallback:

```javascript
async function preferCamera(deviceId) {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: {
      deviceId: { ideal: deviceId }
      // Falls back to default if preferred not available
    }
  });

  return stream;
}
```

## Device Selection UI

### Building Selection Dropdowns

```javascript
async function createDeviceSelectors() {
  // Request permission to get labels
  const stream = await navigator.mediaDevices.getUserMedia({
    video: true,
    audio: true
  });

  // Enumerate devices
  const devices = await navigator.mediaDevices.enumerateDevices();

  // Populate camera dropdown
  const cameraSelect = document.getElementById('cameraSelect');
  const cameras = devices.filter(d => d.kind === 'videoinput');

  cameras.forEach((camera, index) => {
    const option = document.createElement('option');
    option.value = camera.deviceId;
    option.text = camera.label || `Camera ${index + 1}`;
    cameraSelect.add(option);
  });

  // Populate microphone dropdown
  const micSelect = document.getElementById('micSelect');
  const mics = devices.filter(d => d.kind === 'audioinput');

  mics.forEach((mic, index) => {
    const option = document.createElement('option');
    option.value = mic.deviceId;
    option.text = mic.label || `Microphone ${index + 1}`;
    micSelect.add(option);
  });

  // Populate speaker dropdown
  const speakerSelect = document.getElementById('speakerSelect');
  const speakers = devices.filter(d => d.kind === 'audiooutput');

  speakers.forEach((speaker, index) => {
    const option = document.createElement('option');
    option.value = speaker.deviceId;
    option.text = speaker.label || `Speaker ${index + 1}`;
    speakerSelect.add(option);
  });

  // Stop temporary stream
  stream.getTracks().forEach(track => track.stop());
}

// Handle selection change
document.getElementById('cameraSelect').addEventListener('change', async (event) => {
  const deviceId = event.target.value;
  await switchToCamera(deviceId);
});
```

### Switching Devices

```javascript
async function switchToCamera(deviceId) {
  // Stop current video track
  const currentTrack = stream.getVideoTracks()[0];
  currentTrack.stop();

  // Get new video track with selected camera
  const newStream = await navigator.mediaDevices.getUserMedia({
    video: { deviceId: { exact: deviceId } }
  });
  const newTrack = newStream.getVideoTracks()[0];

  // Replace track in stream
  stream.removeTrack(currentTrack);
  stream.addTrack(newTrack);

  console.log('Switched to camera:', newTrack.label);
}

async function switchToMicrophone(deviceId) {
  // Stop current audio track
  const currentTrack = stream.getAudioTracks()[0];
  currentTrack.stop();

  // Get new audio track with selected microphone
  const newStream = await navigator.mediaDevices.getUserMedia({
    audio: { deviceId: { exact: deviceId } }
  });
  const newTrack = newStream.getAudioTracks()[0];

  // Replace track in stream
  stream.removeTrack(currentTrack);
  stream.addTrack(newTrack);

  console.log('Switched to microphone:', newTrack.label);
}
```

## Device Changes

Monitor for device connection/disconnection:

```javascript
navigator.mediaDevices.addEventListener('devicechange', async () => {
  console.log('Device list changed');

  const devices = await navigator.mediaDevices.enumerateDevices();
  console.log('Current devices:', devices.length);

  // Update UI
  updateDeviceSelectors(devices);

  // Check if current device was removed
  checkCurrentDeviceAvailability(devices);
});
```

### Complete Device Manager

```javascript
class DeviceManager {
  constructor() {
    this.devices = [];
    this.currentVideoDevice = null;
    this.currentAudioDevice = null;
    this.init();
  }

  async init() {
    // Request permission
    const stream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true
    });

    // Get initial device list
    await this.updateDevices();

    // Store current devices
    const videoTrack = stream.getVideoTracks()[0];
    const audioTrack = stream.getAudioTracks()[0];

    this.currentVideoDevice = videoTrack.getSettings().deviceId;
    this.currentAudioDevice = audioTrack.getSettings().deviceId;

    // Setup monitoring
    navigator.mediaDevices.addEventListener('devicechange', () => {
      this.handleDeviceChange();
    });

    // Clean up
    stream.getTracks().forEach(track => track.stop());
  }

  async updateDevices() {
    this.devices = await navigator.mediaDevices.enumerateDevices();
    return this.devices;
  }

  async handleDeviceChange() {
    console.log('Devices changed');

    const oldDeviceIds = new Set(this.devices.map(d => d.deviceId));
    await this.updateDevices();
    const newDeviceIds = new Set(this.devices.map(d => d.deviceId));

    // Find added devices
    this.devices.forEach(device => {
      if (!oldDeviceIds.has(device.deviceId)) {
        this.onDeviceAdded(device);
      }
    });

    // Find removed devices
    oldDeviceIds.forEach(deviceId => {
      if (!newDeviceIds.has(deviceId)) {
        const device = this.devices.find(d => d.deviceId === deviceId);
        this.onDeviceRemoved(device || { deviceId });
      }
    });

    // Check if current device was removed
    this.checkCurrentDevices();
  }

  onDeviceAdded(device) {
    console.log('Device added:', device.kind, device.label);
    this.notifyUser(`New ${device.kind} available: ${device.label}`);
  }

  onDeviceRemoved(device) {
    console.log('Device removed:', device.deviceId);
    this.notifyUser(`Device removed`);
  }

  checkCurrentDevices() {
    const videoExists = this.devices.some(
      d => d.deviceId === this.currentVideoDevice
    );
    const audioExists = this.devices.some(
      d => d.deviceId === this.currentAudioDevice
    );

    if (!videoExists) {
      console.warn('Current camera was removed');
      this.handleVideoDeviceRemoved();
    }

    if (!audioExists) {
      console.warn('Current microphone was removed');
      this.handleAudioDeviceRemoved();
    }
  }

  handleVideoDeviceRemoved() {
    // Switch to another camera or notify user
    const cameras = this.devices.filter(d => d.kind === 'videoinput');
    if (cameras.length > 0) {
      this.currentVideoDevice = cameras[0].deviceId;
      this.notifyUser('Switched to ' + cameras[0].label);
    } else {
      this.notifyUser('No cameras available');
    }
  }

  handleAudioDeviceRemoved() {
    // Switch to another microphone or notify user
    const mics = this.devices.filter(d => d.kind === 'audioinput');
    if (mics.length > 0) {
      this.currentAudioDevice = mics[0].deviceId;
      this.notifyUser('Switched to ' + mics[0].label);
    } else {
      this.notifyUser('No microphones available');
    }
  }

  notifyUser(message) {
    console.log('Notification:', message);
    // Show toast/notification to user
  }

  getCameras() {
    return this.devices.filter(d => d.kind === 'videoinput');
  }

  getMicrophones() {
    return this.devices.filter(d => d.kind === 'audioinput');
  }

  getSpeakers() {
    return this.devices.filter(d => d.kind === 'audiooutput');
  }
}

// Usage
const manager = new DeviceManager();
```

## Device Grouping

Devices with the same groupId are related (same physical unit):

```javascript
async function getDeviceGroups() {
  const devices = await navigator.mediaDevices.enumerateDevices();
  const groups = new Map();

  devices.forEach(device => {
    if (!groups.has(device.groupId)) {
      groups.set(device.groupId, {
        groupId: device.groupId,
        devices: []
      });
    }
    groups.get(device.groupId).devices.push(device);
  });

  return Array.from(groups.values());
}

// Display grouped devices
const groups = await getDeviceGroups();
groups.forEach(group => {
  console.log(`Device Group ${group.groupId}:`);
  group.devices.forEach(device => {
    console.log(`  ${device.kind}: ${device.label}`);
  });
});

// Example output:
// Device Group xyz789:
//   videoinput: FaceTime HD Camera
//   audioinput: Built-in Microphone
//   audiooutput: Built-in Speakers
```

## Finding Default Devices

Determine which devices are selected by default:

```javascript
async function getDefaultDevices() {
  // Get stream without device constraints
  const stream = await navigator.mediaDevices.getUserMedia({
    video: true,
    audio: true
  });

  // Extract device IDs from tracks
  const videoTrack = stream.getVideoTracks()[0];
  const audioTrack = stream.getAudioTracks()[0];

  const defaults = {
    video: {
      deviceId: videoTrack.getSettings().deviceId,
      label: videoTrack.label
    },
    audio: {
      deviceId: audioTrack.getSettings().deviceId,
      label: audioTrack.label
    }
  };

  // Clean up
  stream.getTracks().forEach(track => track.stop());

  return defaults;
}

// Usage
const defaults = await getDefaultDevices();
console.log('Default camera:', defaults.video.label);
console.log('Default microphone:', defaults.audio.label);
```

## Device Preferences

Save and restore user's device preferences:

```javascript
class DevicePreferences {
  saveVideoDevice(deviceId) {
    localStorage.setItem('preferredVideoDevice', deviceId);
  }

  saveAudioDevice(deviceId) {
    localStorage.setItem('preferredAudioDevice', deviceId);
  }

  getVideoDevice() {
    return localStorage.getItem('preferredVideoDevice');
  }

  getAudioDevice() {
    return localStorage.getItem('preferredAudioDevice');
  }

  async usePreferredDevices() {
    const videoDeviceId = this.getVideoDevice();
    const audioDeviceId = this.getAudioDevice();

    const constraints = {};

    // Use preferred devices if saved
    if (videoDeviceId) {
      constraints.video = { deviceId: { ideal: videoDeviceId } };
    } else {
      constraints.video = true;
    }

    if (audioDeviceId) {
      constraints.audio = { deviceId: { ideal: audioDeviceId } };
    } else {
      constraints.audio = true;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      console.log('Using preferred devices');
      return stream;
    } catch (error) {
      console.warn('Preferred devices not available, using defaults');
      // Fall back to default devices
      return await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      });
    }
  }
}

// Usage
const prefs = new DevicePreferences();

// Save user selection
prefs.saveVideoDevice('abc123...');
prefs.saveAudioDevice('def456...');

// Use saved preferences
const stream = await prefs.usePreferredDevices();
```

## Device Search

Find devices by name pattern:

```javascript
async function findDeviceByLabel(kind, pattern) {
  const devices = await navigator.mediaDevices.enumerateDevices();

  return devices.find(device =>
    device.kind === kind &&
    device.label.toLowerCase().includes(pattern.toLowerCase())
  );
}

// Usage
const builtInCamera = await findDeviceByLabel('videoinput', 'built-in');
const usbMic = await findDeviceByLabel('audioinput', 'usb');
const bluetoothSpeaker = await findDeviceByLabel('audiooutput', 'bluetooth');

if (builtInCamera) {
  console.log('Found camera:', builtInCamera.label);
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { deviceId: { exact: builtInCamera.deviceId } }
  });
}
```

## Best Practices

### 1. Request Permission Before Full Enumeration

```javascript
// Get permission first
const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });

// Then enumerate
const devices = await navigator.mediaDevices.enumerateDevices();

// Clean up
stream.getTracks().forEach(track => track.stop());
```

### 2. Use ideal for Device Selection

```javascript
// Prefer ideal over exact for better compatibility
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    deviceId: { ideal: preferredDeviceId }
    // Falls back to default if not available
  }
});
```

### 3. Handle Device Changes

```javascript
// Always monitor for device changes
navigator.mediaDevices.addEventListener('devicechange', () => {
  updateDeviceList();
  checkCurrentDevice();
});
```

### 4. Provide Fallback Labels

```javascript
// Show friendly names when labels not available
devices.forEach((device, index) => {
  const label = device.label || `${device.kind} ${index + 1}`;
  console.log(label);
});
```

### 5. Group Related Devices

```javascript
// Show devices by group for better UX
const groups = await getDeviceGroups();
groups.forEach(group => {
  showDeviceGroup(group);
});
```

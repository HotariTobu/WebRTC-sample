# MediaDeviceInfo Interface

The MediaDeviceInfo interface contains information about a single media device. It is returned by `navigator.mediaDevices.enumerateDevices()`.

## Interface Definition

```javascript
interface MediaDeviceInfo {
  readonly attribute DOMString deviceId;
  readonly attribute MediaDeviceKind kind;
  readonly attribute DOMString label;
  readonly attribute DOMString groupId;
  [Default] object toJSON();
};

enum MediaDeviceKind {
  "audioinput",
  "audiooutput",
  "videoinput"
};
```

## Properties

### deviceId (read-only)

Unique identifier for this device:

```javascript
const devices = await navigator.mediaDevices.enumerateDevices();
devices.forEach(device => {
  console.log('Device ID:', device.deviceId);
});
```

**Characteristics:**
- Unique per device
- Persistent across browser sessions (for the same origin)
- Empty string if permission not granted
- Used to select specific device in getUserMedia

**Privacy note:** The deviceId is origin-specific. The same physical device will have different IDs on different websites.

### kind (read-only)

Type of media device:

```javascript
const devices = await navigator.mediaDevices.enumerateDevices();

const cameras = devices.filter(d => d.kind === 'videoinput');
const microphones = devices.filter(d => d.kind === 'audioinput');
const speakers = devices.filter(d => d.kind === 'audiooutput');

console.log(`Found ${cameras.length} cameras`);
console.log(`Found ${microphones.length} microphones`);
console.log(`Found ${speakers.length} speakers`);
```

**Possible values:**
- `"videoinput"`: Camera or video capture device
- `"audioinput"`: Microphone or audio input device
- `"audiooutput"`: Speaker, headphones, or audio output device

### label (read-only)

Human-readable description of the device:

```javascript
const devices = await navigator.mediaDevices.enumerateDevices();
devices.forEach(device => {
  console.log(device.kind, ':', device.label);
});

// Example output:
// videoinput : FaceTime HD Camera (Built-in)
// audioinput : Built-in Microphone
// audiooutput : Built-in Speakers
```

**Privacy considerations:**

Before getUserMedia permission:
```javascript
// Generic labels only
device.label // "camera" or "microphone" or ""
```

After getUserMedia permission:
```javascript
// Real device labels
device.label // "FaceTime HD Camera (Built-in)"
```

The label is empty or generic until the user grants permission to access media devices.

### groupId (read-only)

Identifier for related devices:

```javascript
const devices = await navigator.mediaDevices.enumerateDevices();

// Find devices in same group
const groupedDevices = new Map();
devices.forEach(device => {
  if (!groupedDevices.has(device.groupId)) {
    groupedDevices.set(device.groupId, []);
  }
  groupedDevices.get(device.groupId).push(device);
});

// Display grouped devices
groupedDevices.forEach((devices, groupId) => {
  console.log(`Group ${groupId}:`);
  devices.forEach(d => {
    console.log(`  ${d.kind}: ${d.label}`);
  });
});
```

**Use cases:**
- Multiple cameras on same physical device (front/back)
- Built-in microphone and speakers on same device
- USB headset with microphone and speakers

Devices with the same groupId are typically part of the same hardware unit.

## Methods

### toJSON()

Returns a JSON representation of the device info:

```javascript
const device = devices[0];
const json = device.toJSON();

console.log(json);
// {
//   deviceId: "abc123...",
//   kind: "videoinput",
//   label: "FaceTime HD Camera",
//   groupId: "xyz789..."
// }

// Useful for serialization
const jsonString = JSON.stringify(device);
```

## Usage Patterns

### Filtering Devices by Type

```javascript
async function getCameras() {
  const devices = await navigator.mediaDevices.enumerateDevices();
  return devices.filter(device => device.kind === 'videoinput');
}

async function getMicrophones() {
  const devices = await navigator.mediaDevices.enumerateDevices();
  return devices.filter(device => device.kind === 'audioinput');
}

async function getSpeakers() {
  const devices = await navigator.mediaDevices.enumerateDevices();
  return devices.filter(device => device.kind === 'audiooutput');
}

// Usage
const cameras = await getCameras();
cameras.forEach(camera => {
  console.log('Camera:', camera.label);
});
```

### Building Device Selection UI

```javascript
async function createDeviceSelectors() {
  // Request permission first to get labels
  const stream = await navigator.mediaDevices.getUserMedia({
    video: true,
    audio: true
  });

  const devices = await navigator.mediaDevices.enumerateDevices();

  // Create camera selector
  const cameraSelect = document.getElementById('cameraSelect');
  devices
    .filter(d => d.kind === 'videoinput')
    .forEach(device => {
      const option = document.createElement('option');
      option.value = device.deviceId;
      option.text = device.label || `Camera ${cameraSelect.options.length + 1}`;
      cameraSelect.add(option);
    });

  // Create microphone selector
  const micSelect = document.getElementById('micSelect');
  devices
    .filter(d => d.kind === 'audioinput')
    .forEach(device => {
      const option = document.createElement('option');
      option.value = device.deviceId;
      option.text = device.label || `Microphone ${micSelect.options.length + 1}`;
      micSelect.add(option);
    });

  // Clean up temporary stream
  stream.getTracks().forEach(track => track.stop());
}
```

### Selecting Specific Device

```javascript
async function useSpecificDevice(deviceId, kind) {
  const constraints = {};

  if (kind === 'videoinput') {
    constraints.video = { deviceId: { exact: deviceId } };
  } else if (kind === 'audioinput') {
    constraints.audio = { deviceId: { exact: deviceId } };
  }

  const stream = await navigator.mediaDevices.getUserMedia(constraints);
  return stream;
}

// Usage
const cameras = await getCameras();
const firstCamera = cameras[0];
const stream = await useSpecificDevice(firstCamera.deviceId, firstCamera.kind);
```

### Finding Default Device

The default device is the one selected when no deviceId constraint is specified:

```javascript
async function getDefaultDeviceIds() {
  // Get stream without specifying device
  const stream = await navigator.mediaDevices.getUserMedia({
    video: true,
    audio: true
  });

  // Extract device IDs from tracks
  const videoTrack = stream.getVideoTracks()[0];
  const audioTrack = stream.getAudioTracks()[0];

  const defaultDevices = {
    videoDeviceId: videoTrack.getSettings().deviceId,
    audioDeviceId: audioTrack.getSettings().deviceId
  };

  // Clean up
  stream.getTracks().forEach(track => track.stop());

  return defaultDevices;
}

// Usage
const defaults = await getDefaultDeviceIds();
console.log('Default camera:', defaults.videoDeviceId);
console.log('Default microphone:', defaults.audioDeviceId);
```

### Detecting Device Changes

```javascript
class DeviceTracker {
  constructor() {
    this.knownDevices = new Map();
    this.init();
  }

  async init() {
    await this.updateDevices();

    navigator.mediaDevices.addEventListener('devicechange', () => {
      this.updateDevices();
    });
  }

  async updateDevices() {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const currentIds = new Set(devices.map(d => d.deviceId));

    // Find removed devices
    for (const [id, device] of this.knownDevices) {
      if (!currentIds.has(id)) {
        console.log('Device removed:', device.label);
        this.onDeviceRemoved(device);
      }
    }

    // Find added devices
    devices.forEach(device => {
      if (!this.knownDevices.has(device.deviceId)) {
        console.log('Device added:', device.label);
        this.onDeviceAdded(device);
      }
      this.knownDevices.set(device.deviceId, device);
    });

    // Remove old devices
    for (const id of this.knownDevices.keys()) {
      if (!currentIds.has(id)) {
        this.knownDevices.delete(id);
      }
    }
  }

  onDeviceAdded(device) {
    console.log(`New ${device.kind}:`, device.label);
  }

  onDeviceRemoved(device) {
    console.log(`Removed ${device.kind}:`, device.label);
  }
}

// Usage
const tracker = new DeviceTracker();
```

### Saving Device Preferences

```javascript
class DevicePreferences {
  savePreference(kind, deviceId) {
    localStorage.setItem(`preferred_${kind}`, deviceId);
  }

  getPreference(kind) {
    return localStorage.getItem(`preferred_${kind}`);
  }

  async usePreferredDevices() {
    const preferredVideo = this.getPreference('video');
    const preferredAudio = this.getPreference('audio');

    const constraints = {};

    if (preferredVideo) {
      constraints.video = { deviceId: { ideal: preferredVideo } };
    } else {
      constraints.video = true;
    }

    if (preferredAudio) {
      constraints.audio = { deviceId: { ideal: preferredAudio } };
    } else {
      constraints.audio = true;
    }

    try {
      return await navigator.mediaDevices.getUserMedia(constraints);
    } catch (error) {
      // Fallback to default devices if preferred not available
      console.warn('Preferred devices not available, using defaults');
      return await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      });
    }
  }
}

// Usage
const prefs = new DevicePreferences();

// Save preference
const devices = await navigator.mediaDevices.enumerateDevices();
const frontCamera = devices.find(d =>
  d.kind === 'videoinput' &&
  d.label.includes('Front')
);
if (frontCamera) {
  prefs.savePreference('video', frontCamera.deviceId);
}

// Use saved preference
const stream = await prefs.usePreferredDevices();
```

### Finding Devices by Name Pattern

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
const externalMic = await findDeviceByLabel('audioinput', 'usb');
const bluetoothSpeaker = await findDeviceByLabel('audiooutput', 'bluetooth');
```

### Organizing Devices by Group

```javascript
async function organizeDevicesByGroup() {
  const devices = await navigator.mediaDevices.enumerateDevices();
  const groups = new Map();

  devices.forEach(device => {
    if (!groups.has(device.groupId)) {
      groups.set(device.groupId, {
        groupId: device.groupId,
        audioinput: [],
        audiooutput: [],
        videoinput: []
      });
    }

    const group = groups.get(device.groupId);
    group[device.kind].push(device);
  });

  return Array.from(groups.values());
}

// Usage
const groups = await organizeDevicesByGroup();
groups.forEach(group => {
  console.log('Device Group:', group.groupId);
  if (group.videoinput.length > 0) {
    console.log('  Cameras:', group.videoinput.map(d => d.label).join(', '));
  }
  if (group.audioinput.length > 0) {
    console.log('  Microphones:', group.audioinput.map(d => d.label).join(', '));
  }
  if (group.audiooutput.length > 0) {
    console.log('  Speakers:', group.audiooutput.map(d => d.label).join(', '));
  }
});
```

## Privacy Behavior

### Before Permission

```javascript
// Before getUserMedia
const devices = await navigator.mediaDevices.enumerateDevices();

// Limited information:
// - At most 1 camera and 1 microphone
// - Empty or generic labels
// - Empty deviceId and groupId
console.log(devices);
// [
//   { kind: 'videoinput', label: '', deviceId: '', groupId: '' }
//   { kind: 'audioinput', label: '', deviceId: '', groupId: '' }
// ]
```

### After Permission

```javascript
// After getUserMedia permission granted
const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
const devices = await navigator.mediaDevices.enumerateDevices();

// Full information:
// - All devices listed
// - Real labels
// - Persistent deviceId
// - groupId for related devices
console.log(devices);
// [
//   { kind: 'videoinput', label: 'FaceTime HD Camera', deviceId: 'abc123', groupId: 'xyz' }
//   { kind: 'videoinput', label: 'USB Camera', deviceId: 'def456', groupId: 'uvw' }
//   { kind: 'audioinput', label: 'Built-in Microphone', deviceId: 'ghi789', groupId: 'xyz' }
//   ...
// ]

stream.getTracks().forEach(track => track.stop());
```

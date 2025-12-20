# Events Reference

Complete reference of all events in the Media Capture and Streams API.

## MediaStream Events

### addtrack

Fired when a new track is added to the stream by the user agent.

**Event Type:** `MediaStreamTrackEvent`
**Bubbles:** No
**Cancelable:** No

```javascript
stream.addEventListener('addtrack', event => {
  console.log('Track added:', event.track.kind);
  console.log('Track ID:', event.track.id);
  console.log('Track label:', event.track.label);
});
```

**Event Properties:**
- `track`: MediaStreamTrack - The track that was added

**Important:** This event is NOT fired when calling `stream.addTrack()` from script. It only fires when the user agent adds a track (e.g., remote peer in WebRTC).

**Use Cases:**
- Handling remote tracks in WebRTC
- Monitoring track additions from peer connections
- Dynamic stream composition

### removetrack

Fired when a track is removed from the stream by the user agent.

**Event Type:** `MediaStreamTrackEvent`
**Bubbles:** No
**Cancelable:** No

```javascript
stream.addEventListener('removetrack', event => {
  console.log('Track removed:', event.track.kind);
  console.log('Stream now has', stream.getTracks().length, 'tracks');

  if (stream.getTracks().length === 0) {
    console.log('Stream is now empty');
  }
});
```

**Event Properties:**
- `track`: MediaStreamTrack - The track that was removed

**Important:** This event is NOT fired when calling `stream.removeTrack()` from script. It only fires when the user agent removes a track.

**Use Cases:**
- Handling remote track removal in WebRTC
- Cleaning up when tracks are removed
- Updating UI to reflect stream changes

## MediaStreamTrack Events

### mute

Fired when the track becomes temporarily unable to provide data.

**Event Type:** `Event`
**Bubbles:** No
**Cancelable:** No

```javascript
track.addEventListener('mute', event => {
  console.log('Track muted');
  console.log('Muted:', track.muted); // true

  // Update UI to show muted state
  showMutedIndicator(track.kind);
});
```

**Causes:**
- Camera lens physically blocked
- Operating system muted the device
- Hardware temporarily unavailable
- Network issues (for remote tracks)
- Device in use by higher-priority application

**Important:** The `muted` property becomes `true`. This is read-only and cannot be changed by the application.

**Use Cases:**
- Show "camera blocked" warning
- Display muted indicator in UI
- Pause processing while muted
- Log diagnostic information

### unmute

Fired when the track recovers and can provide data again.

**Event Type:** `Event`
**Bubbles:** No
**Cancelable:** No

```javascript
track.addEventListener('unmute', event => {
  console.log('Track unmuted');
  console.log('Muted:', track.muted); // false

  // Update UI to show active state
  hideMutedIndicator(track.kind);
});
```

**Triggers:**
- Camera unblocked
- Operating system unmuted the device
- Hardware becomes available
- Network recovers (for remote tracks)

**Important:** The `muted` property becomes `false`. The track can now provide media data again.

**Use Cases:**
- Hide "camera blocked" warning
- Remove muted indicator from UI
- Resume processing
- Log recovery event

### ended

Fired when the track permanently stops providing data.

**Event Type:** `Event`
**Bubbles:** No
**Cancelable:** No

```javascript
track.addEventListener('ended', event => {
  console.log('Track ended permanently');
  console.log('State:', track.readyState); // "ended"

  // Clean up resources
  cleanupTrack(track);

  // Request new track if needed
  requestNewTrack();
});
```

**Causes:**
- Application called `track.stop()`
- User revoked permission
- Device disconnected/unplugged
- Device failed/error occurred
- Source exhausted (for non-live sources)
- Remote peer stopped track (WebRTC)

**Important:**
- The `readyState` becomes `"ended"`
- This is permanent - the track cannot be restarted
- Must call `getUserMedia()` again to get a new track

**Use Cases:**
- Clean up resources associated with track
- Remove track from UI
- Request new track from user
- Log session end
- Update application state

## MediaDevices Events

### devicechange

Fired when the list of available media devices changes.

**Event Type:** `Event`
**Bubbles:** No
**Cancelable:** No

```javascript
navigator.mediaDevices.addEventListener('devicechange', async event => {
  console.log('Device list changed');

  // Get updated device list
  const devices = await navigator.mediaDevices.enumerateDevices();

  console.log('Current devices:', devices.length);
  updateDeviceSelectors(devices);
});
```

**Triggers:**
- Device plugged in (USB camera, headset, etc.)
- Device unplugged
- Device enabled/disabled
- Bluetooth device connected/disconnected
- Permission granted/revoked

**Use Cases:**
- Update device selection dropdowns
- Detect when preferred device becomes available
- Handle device disconnection gracefully
- Notify user of device changes

## Event Patterns

### Complete Track Monitoring

```javascript
function monitorTrack(track) {
  console.log('Monitoring track:', track.label);

  track.addEventListener('mute', () => {
    console.warn(`Track ${track.kind} muted`);
    showWarning(`${track.kind} temporarily unavailable`);
  });

  track.addEventListener('unmute', () => {
    console.log(`Track ${track.kind} unmuted`);
    hideWarning();
  });

  track.addEventListener('ended', () => {
    console.error(`Track ${track.kind} ended permanently`);
    handleTrackEnded(track);
  });
}

// Usage
const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
stream.getTracks().forEach(monitorTrack);
```

### Stream Change Detection

```javascript
function monitorStream(stream) {
  console.log('Initial tracks:', stream.getTracks().length);

  stream.addEventListener('addtrack', event => {
    console.log('New track added:', event.track.kind);
    handleNewTrack(event.track);
  });

  stream.addEventListener('removetrack', event => {
    console.log('Track removed:', event.track.kind);
    console.log('Remaining tracks:', stream.getTracks().length);

    if (stream.getTracks().length === 0) {
      console.warn('Stream is now empty');
      handleEmptyStream(stream);
    }
  });
}
```

### Device Change Handling

```javascript
class DeviceManager {
  constructor() {
    this.currentDevices = new Map();
    this.setupDeviceMonitoring();
  }

  async setupDeviceMonitoring() {
    // Initial device list
    await this.updateDeviceList();

    // Monitor changes
    navigator.mediaDevices.addEventListener('devicechange', () => {
      this.handleDeviceChange();
    });
  }

  async updateDeviceList() {
    const devices = await navigator.mediaDevices.enumerateDevices();

    this.currentDevices.clear();
    devices.forEach(device => {
      this.currentDevices.set(device.deviceId, device);
    });

    return devices;
  }

  async handleDeviceChange() {
    console.log('Devices changed, updating...');

    const oldDeviceIds = new Set(this.currentDevices.keys());
    const devices = await this.updateDeviceList();
    const newDeviceIds = new Set(devices.map(d => d.deviceId));

    // Find added devices
    devices.forEach(device => {
      if (!oldDeviceIds.has(device.deviceId)) {
        this.onDeviceAdded(device);
      }
    });

    // Find removed devices
    oldDeviceIds.forEach(id => {
      if (!newDeviceIds.has(id)) {
        const device = this.currentDevices.get(id);
        this.onDeviceRemoved(device);
      }
    });
  }

  onDeviceAdded(device) {
    console.log('Device added:', device.kind, device.label);
    notifyUser(`New ${device.kind} available: ${device.label}`);
  }

  onDeviceRemoved(device) {
    console.log('Device removed:', device.kind, device.label);
    notifyUser(`${device.kind} disconnected: ${device.label}`);
  }
}
```

### Graceful Recovery

```javascript
class RobustMediaStream {
  constructor() {
    this.stream = null;
    this.activeTrack = null;
  }

  async start() {
    this.stream = await navigator.mediaDevices.getUserMedia({ video: true });
    this.activeTrack = this.stream.getVideoTracks()[0];

    this.setupTrackHandlers();
  }

  setupTrackHandlers() {
    this.activeTrack.addEventListener('mute', () => {
      console.warn('Track muted - waiting for recovery');
      this.showMutedState();
    });

    this.activeTrack.addEventListener('unmute', () => {
      console.log('Track recovered');
      this.hideMutedState();
    });

    this.activeTrack.addEventListener('ended', async () => {
      console.error('Track ended - attempting recovery');

      try {
        // Try to get new track
        await this.restart();
        console.log('Successfully recovered');
      } catch (error) {
        console.error('Recovery failed:', error);
        this.showErrorState();
      }
    });
  }

  async restart() {
    // Stop old track
    if (this.activeTrack) {
      this.activeTrack.stop();
    }

    // Get new stream
    this.stream = await navigator.mediaDevices.getUserMedia({ video: true });
    this.activeTrack = this.stream.getVideoTracks()[0];

    // Re-setup handlers
    this.setupTrackHandlers();

    return this.stream;
  }

  showMutedState() {
    console.log('Show muted indicator');
  }

  hideMutedState() {
    console.log('Hide muted indicator');
  }

  showErrorState() {
    console.log('Show error state');
  }
}
```

### Event Timing Considerations

```javascript
// Track lifecycle events

const track = stream.getVideoTracks()[0];

// Setup listeners BEFORE operations
track.addEventListener('ended', () => {
  console.log('Track ended');
});

// Operations that may trigger events
track.stop(); // Will fire 'ended' event synchronously
```

## Event Handler Properties

Events can also be handled using `on*` properties:

### MediaStream

```javascript
stream.onaddtrack = (event) => {
  console.log('Track added:', event.track.kind);
};

stream.onremovetrack = (event) => {
  console.log('Track removed:', event.track.kind);
};
```

### MediaStreamTrack

```javascript
track.onmute = () => {
  console.log('Track muted');
};

track.onunmute = () => {
  console.log('Track unmuted');
};

track.onended = () => {
  console.log('Track ended');
};
```

### MediaDevices

```javascript
navigator.mediaDevices.ondevicechange = async () => {
  console.log('Devices changed');
  const devices = await navigator.mediaDevices.enumerateDevices();
  updateUI(devices);
};
```

**Note:** Using `addEventListener()` is generally preferred as it allows multiple listeners and provides more flexibility.

## Common Event Patterns

### Automatic Reconnection

```javascript
async function maintainConnection(constraints) {
  let stream = await navigator.mediaDevices.getUserMedia(constraints);

  stream.getTracks().forEach(track => {
    track.addEventListener('ended', async () => {
      console.log('Track ended, reconnecting...');

      try {
        stream = await navigator.mediaDevices.getUserMedia(constraints);
        console.log('Reconnected successfully');
      } catch (error) {
        console.error('Reconnection failed:', error);
      }
    });
  });

  return stream;
}
```

### User Notifications

```javascript
function setupNotifications(track) {
  track.addEventListener('mute', () => {
    showNotification('Camera is temporarily blocked', 'warning');
  });

  track.addEventListener('unmute', () => {
    showNotification('Camera is active again', 'success');
  });

  track.addEventListener('ended', () => {
    showNotification('Camera access has ended', 'error');
  });
}
```

### Logging and Analytics

```javascript
function setupAnalytics(stream) {
  stream.getTracks().forEach(track => {
    const trackInfo = {
      kind: track.kind,
      label: track.label,
      id: track.id
    };

    track.addEventListener('mute', () => {
      analytics.log('track_muted', trackInfo);
    });

    track.addEventListener('unmute', () => {
      analytics.log('track_unmuted', trackInfo);
    });

    track.addEventListener('ended', () => {
      analytics.log('track_ended', trackInfo);
    });
  });
}
```

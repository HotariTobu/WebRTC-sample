# Constrainable Properties Reference

Complete reference of all constrainable properties for video and audio tracks in the Media Capture and Streams API.

## Video Properties

### width

Horizontal size of video in pixels.

**Type:** Number
**Capabilities:** `{ min: number, max: number }`
**Constraints:** `number | { min, max, ideal, exact }`
**Settings:** `number`

```javascript
// Constraint
{ video: { width: { min: 640, ideal: 1920, max: 1920 } } }

// Capabilities
capabilities.width // { min: 640, max: 1920 }

// Settings
settings.width // 1920
```

### height

Vertical size of video in pixels.

**Type:** Number
**Capabilities:** `{ min: number, max: number }`
**Constraints:** `number | { min, max, ideal, exact }`
**Settings:** `number`

```javascript
// Constraint
{ video: { height: { min: 480, ideal: 1080, max: 1080 } } }

// Capabilities
capabilities.height // { min: 480, max: 1080 }

// Settings
settings.height // 1080
```

### aspectRatio

Width divided by height (width/height).

**Type:** Number
**Capabilities:** `{ min: number, max: number }`
**Constraints:** `number | { min, max, ideal, exact }`
**Settings:** `number`

```javascript
// Constraint
{ video: { aspectRatio: { ideal: 16/9 } } }

// Capabilities
capabilities.aspectRatio // { min: 0.5625, max: 2.0 }

// Settings
settings.aspectRatio // 1.777777778 (16/9)
```

**Common values:**
- 16:9 = 1.777...
- 4:3 = 1.333...
- 1:1 = 1.0

### frameRate

Number of frames per second.

**Type:** Number
**Capabilities:** `{ min: number, max: number }`
**Constraints:** `number | { min, max, ideal, exact }`
**Settings:** `number`

```javascript
// Constraint
{ video: { frameRate: { min: 15, ideal: 60, max: 60 } } }

// Capabilities
capabilities.frameRate // { min: 1, max: 60 }

// Settings
settings.frameRate // 30
```

**Common values:**
- 15 fps: Low power/bandwidth
- 24 fps: Cinematic
- 30 fps: Standard video
- 60 fps: Smooth motion

### facingMode

Direction the camera faces (mobile devices).

**Type:** String
**Capabilities:** `Array<string>`
**Constraints:** `string | { ideal, exact }`
**Settings:** `string`

```javascript
// Constraint
{ video: { facingMode: "user" } }
{ video: { facingMode: { exact: "environment" } } }

// Capabilities
capabilities.facingMode // ["user", "environment"]

// Settings
settings.facingMode // "user"
```

**Values:**
- `"user"`: Front-facing camera (selfie)
- `"environment"`: Rear-facing camera (world-facing)
- `"left"`: Left-side camera
- `"right"`: Right-side camera

### resizeMode

How the user agent crops/scales video.

**Type:** String
**Capabilities:** `Array<string>`
**Constraints:** `string | { ideal, exact }`
**Settings:** `string`

```javascript
// Constraint
{ video: { resizeMode: "crop-and-scale" } }

// Capabilities
capabilities.resizeMode // ["none", "crop-and-scale"]

// Settings
settings.resizeMode // "none"
```

**Values:**
- `"none"`: No processing, native resolution
- `"crop-and-scale"`: Crop and scale to fit constraints

### deviceId

Unique identifier for the device.

**Type:** String
**Capabilities:** `string`
**Constraints:** `string | { ideal, exact }`
**Settings:** `string`

```javascript
// Constraint
{ video: { deviceId: { exact: "abc123..." } } }

// Capabilities
capabilities.deviceId // "abc123..."

// Settings
settings.deviceId // "abc123..."
```

Used to select a specific camera from multiple available cameras.

### groupId

Identifier for related devices (same physical unit).

**Type:** String
**Capabilities:** `string`
**Settings:** `string`

```javascript
// Capabilities
capabilities.groupId // "xyz789..."

// Settings
settings.groupId // "xyz789..."
```

**Note:** groupId is not typically used as a constraint, only for querying.

### backgroundBlur

Apply background blur effect (if supported).

**Type:** Boolean
**Capabilities:** `Array<boolean>`
**Constraints:** `boolean | { ideal, exact }`
**Settings:** `boolean`

```javascript
// Constraint
{ video: { backgroundBlur: true } }

// Capabilities
capabilities.backgroundBlur // [true, false]

// Settings
settings.backgroundBlur // true
```

**Note:** This is a newer property with limited browser support. Check `getSupportedConstraints()` first.

## Audio Properties

### sampleRate

Number of audio samples per second.

**Type:** Number
**Capabilities:** `{ min: number, max: number }`
**Constraints:** `number | { min, max, ideal, exact }`
**Settings:** `number`

```javascript
// Constraint
{ audio: { sampleRate: { ideal: 48000 } } }

// Capabilities
capabilities.sampleRate // { min: 8000, max: 48000 }

// Settings
settings.sampleRate // 48000
```

**Common values:**
- 8000 Hz: Telephone quality
- 16000 Hz: Wideband speech
- 44100 Hz: CD quality
- 48000 Hz: Professional audio

### sampleSize

Number of bits per audio sample.

**Type:** Number
**Capabilities:** `{ min: number, max: number }`
**Constraints:** `number | { min, max, ideal, exact }`
**Settings:** `number`

```javascript
// Constraint
{ audio: { sampleSize: { ideal: 16 } } }

// Capabilities
capabilities.sampleSize // { min: 8, max: 16 }

// Settings
settings.sampleSize // 16
```

**Common values:**
- 8 bits: Low quality
- 16 bits: Standard quality

### echoCancellation

Enable acoustic echo cancellation.

**Type:** Boolean
**Capabilities:** `Array<boolean>`
**Constraints:** `boolean | { ideal, exact }`
**Settings:** `boolean`

```javascript
// Constraint
{ audio: { echoCancellation: true } }

// Capabilities
capabilities.echoCancellation // [true, false]

// Settings
settings.echoCancellation // true
```

Removes echo from speakers feeding back into microphone. Essential for voice/video calls.

### autoGainControl

Enable automatic gain control.

**Type:** Boolean
**Capabilities:** `Array<boolean>`
**Constraints:** `boolean | { ideal, exact }`
**Settings:** `boolean`

```javascript
// Constraint
{ audio: { autoGainControl: true } }

// Capabilities
capabilities.autoGainControl // [true, false]

// Settings
settings.autoGainControl // true
```

Automatically adjusts microphone volume to maintain consistent audio levels.

### noiseSuppression

Enable noise suppression/reduction.

**Type:** Boolean
**Capabilities:** `Array<boolean>`
**Constraints:** `boolean | { ideal, exact }`
**Settings:** `boolean`

```javascript
// Constraint
{ audio: { noiseSuppression: true } }

// Capabilities
capabilities.noiseSuppression // [true, false]

// Settings
settings.noiseSuppression // true
```

Reduces background noise (keyboard typing, fans, etc.) from audio stream.

### latency

Audio latency in seconds.

**Type:** Number
**Capabilities:** `{ min: number, max: number }`
**Constraints:** `number | { min, max, ideal, exact }`
**Settings:** `number`

```javascript
// Constraint
{ audio: { latency: { ideal: 0.01 } } }  // 10ms

// Capabilities
capabilities.latency // { min: 0.01, max: 1.0 }

// Settings
settings.latency // 0.02  // 20ms
```

Lower latency is better for real-time communication but may require more processing power.

### channelCount

Number of audio channels.

**Type:** Number
**Capabilities:** `{ min: number, max: number }`
**Constraints:** `number | { min, max, ideal, exact }`
**Settings:** `number`

```javascript
// Constraint
{ audio: { channelCount: { ideal: 2 } } }

// Capabilities
capabilities.channelCount // { min: 1, max: 2 }

// Settings
settings.channelCount // 2
```

**Common values:**
- 1: Mono
- 2: Stereo

### deviceId

Unique identifier for the audio device.

**Type:** String
**Capabilities:** `string`
**Constraints:** `string | { ideal, exact }`
**Settings:** `string`

```javascript
// Constraint
{ audio: { deviceId: { exact: "def456..." } } }

// Capabilities
capabilities.deviceId // "def456..."

// Settings
settings.deviceId // "def456..."
```

Used to select a specific microphone from multiple available microphones.

### groupId

Identifier for related devices.

**Type:** String
**Capabilities:** `string`
**Settings:** `string`

```javascript
// Capabilities
capabilities.groupId // "uvw123..."

// Settings
settings.groupId // "uvw123..."
```

## Property Support Detection

Check which properties are supported:

```javascript
const supported = navigator.mediaDevices.getSupportedConstraints();

console.log('Video properties:');
console.log('  width:', supported.width);
console.log('  height:', supported.height);
console.log('  frameRate:', supported.frameRate);
console.log('  facingMode:', supported.facingMode);
console.log('  backgroundBlur:', supported.backgroundBlur);

console.log('Audio properties:');
console.log('  sampleRate:', supported.sampleRate);
console.log('  echoCancellation:', supported.echoCancellation);
console.log('  noiseSuppression:', supported.noiseSuppression);
console.log('  autoGainControl:', supported.autoGainControl);
```

## Common Property Combinations

### High-Quality Video Call

```javascript
{
  video: {
    width: { ideal: 1920 },
    height: { ideal: 1080 },
    frameRate: { ideal: 30 },
    facingMode: "user"
  },
  audio: {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
    sampleRate: { ideal: 48000 }
  }
}
```

### Mobile Selfie Mode

```javascript
{
  video: {
    width: { ideal: 1280 },
    height: { ideal: 720 },
    frameRate: { ideal: 30 },
    facingMode: "user"
  }
}
```

### Mobile Rear Camera (Photo/Video)

```javascript
{
  video: {
    width: { ideal: 1920 },
    height: { ideal: 1080 },
    frameRate: { ideal: 30 },
    facingMode: "environment"
  }
}
```

### Low-Bandwidth Mode

```javascript
{
  video: {
    width: { ideal: 640 },
    height: { ideal: 480 },
    frameRate: { ideal: 15 }
  },
  audio: {
    sampleRate: { ideal: 16000 },
    echoCancellation: true,
    noiseSuppression: true
  }
}
```

### Voice-Only Call

```javascript
{
  audio: {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
    sampleRate: { ideal: 16000 }
  }
}
```

### Screen Recording Quality

```javascript
{
  video: {
    width: { ideal: 1920 },
    height: { ideal: 1080 },
    frameRate: { ideal: 60 }
  }
}
```

## Property Value Types

### Number Properties

Can use numeric constraints:

```javascript
{
  width: 1920,                              // Ideal value
  width: { ideal: 1920 },                   // Explicit ideal
  width: { min: 640, max: 1920 },          // Range
  width: { exact: 1920 },                   // Must be exact
  width: { min: 640, ideal: 1920, max: 1920 }  // Combined
}
```

### String Properties

Can use string constraints:

```javascript
{
  facingMode: "user",                       // Ideal value
  facingMode: { ideal: "user" },           // Explicit ideal
  facingMode: { exact: "environment" }      // Must be exact
}
```

### Boolean Properties

Can use boolean constraints:

```javascript
{
  echoCancellation: true,                   // Enable
  echoCancellation: { ideal: true },       // Prefer enabled
  echoCancellation: { exact: false }        // Must be disabled
}
```

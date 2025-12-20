# Constraints System

The constraints system is a three-part framework for controlling media capture: Capabilities, Constraints, and Settings. This system provides a flexible way to specify requirements and preferences for media sources.

## Three-Part System

### Capabilities

**What the source CAN produce** - the full range of supported values:

```javascript
const track = stream.getVideoTracks()[0];
const capabilities = track.getCapabilities();

console.log(capabilities);
// {
//   width: { min: 640, max: 1920 },
//   height: { min: 480, max: 1080 },
//   aspectRatio: { min: 0.5625, max: 2.0 },
//   frameRate: { min: 1, max: 60 },
//   facingMode: ["user", "environment"],
//   resizeMode: ["none", "crop-and-scale"]
// }
```

### Constraints

**What you WANT the source to produce** - requirements and preferences:

```javascript
const constraints = {
  video: {
    width: { min: 1280, ideal: 1920 },
    height: { min: 720, ideal: 1080 },
    frameRate: { ideal: 60 }
  }
};

const stream = await navigator.mediaDevices.getUserMedia(constraints);
```

### Settings

**What the source IS producing** - actual current values:

```javascript
const track = stream.getVideoTracks()[0];
const settings = track.getSettings();

console.log(settings);
// {
//   width: 1920,
//   height: 1080,
//   aspectRatio: 1.777777778,
//   frameRate: 30,
//   facingMode: "user",
//   deviceId: "abc123...",
//   groupId: "xyz789..."
// }
```

## Constraint Types

### Required Constraints

Must be satisfied or getUserMedia/applyConstraints fails:

```javascript
// Must be exactly 1920x1080
{
  video: {
    width: { exact: 1920 },
    height: { exact: 1080 }
  }
}

// Must be between 1280-1920 width
{
  video: {
    width: { min: 1280, max: 1920 }
  }
}

// Must be rear camera
{
  video: {
    facingMode: { exact: "environment" }
  }
}
```

If a required constraint cannot be satisfied, the promise rejects with `OverconstrainedError`.

### Optional Constraints (Ideal)

Browser tries to satisfy but won't fail if it can't:

```javascript
{
  video: {
    width: { ideal: 1920 },    // Prefer 1920, but accept others
    height: { ideal: 1080 },   // Prefer 1080, but accept others
    frameRate: { ideal: 60 }   // Prefer 60fps, but accept less
  }
}
```

Ideal values guide device selection but don't cause failures.

### Advanced Constraints

Provide fallback constraint sets:

```javascript
{
  video: {
    width: { ideal: 1920 },
    height: { ideal: 1080 },
    advanced: [
      { aspectRatio: 16/9 },           // Try this first
      { aspectRatio: 4/3 },            // Then this
      { frameRate: { min: 30 } },      // Then this
      { width: { min: 1280 } }         // Finally this
    ]
  }
}
```

The browser attempts each advanced constraint set in order, skipping any that cannot be satisfied.

## Constraint Modifiers

### exact

Must match exactly:

```javascript
{
  video: {
    width: { exact: 1920 }  // Must be 1920, reject otherwise
  }
}
```

### min / max

Define acceptable range:

```javascript
{
  video: {
    width: { min: 640, max: 1920 },   // Between 640-1920
    height: { min: 480, max: 1080 }   // Between 480-1080
  }
}
```

### ideal

Preferred value within acceptable range:

```javascript
{
  video: {
    width: { min: 640, ideal: 1920, max: 1920 },
    // Accepts 640-1920, prefers 1920
  }
}
```

## Constraint Algorithm

The browser follows this algorithm when applying constraints:

1. **Filter devices** that can satisfy all required constraints (min, max, exact)
2. **Reject** if no devices can satisfy required constraints
3. **Apply advanced constraints** in order, keeping changes that can be satisfied
4. **Apply ideal values** as close as possible to requested values
5. **Return** configured MediaStream

```javascript
// Example selection process
{
  video: {
    width: { min: 1280, ideal: 1920 },  // Required: >= 1280, Preferred: 1920
    height: { min: 720, ideal: 1080 },  // Required: >= 720, Preferred: 1080
    frameRate: { ideal: 60 },           // Preferred: 60fps
    advanced: [
      { facingMode: "user" },           // Try front camera first
      { frameRate: { min: 30 } }        // Then try high framerate
    ]
  }
}

// Browser process:
// 1. Filter to devices with width >= 1280, height >= 720
// 2. Try to use front camera (advanced[0])
// 3. Try to get >= 30fps (advanced[1]) if possible
// 4. Get as close to 1920x1080@60 as possible
// 5. Return configured stream
```

## Common Constraint Patterns

### High Quality Video

```javascript
const constraints = {
  video: {
    width: { ideal: 1920 },
    height: { ideal: 1080 },
    frameRate: { ideal: 60 }
  }
};
```

### Minimum Quality Requirements

```javascript
const constraints = {
  video: {
    width: { min: 1280 },
    height: { min: 720 },
    frameRate: { min: 24 }
  }
};
```

### Exact Resolution

```javascript
const constraints = {
  video: {
    width: { exact: 1280 },
    height: { exact: 720 }
  }
};
```

### Aspect Ratio Constraint

```javascript
const constraints = {
  video: {
    aspectRatio: { ideal: 16/9 }
  }
};
```

### Camera Facing Mode

```javascript
// Front camera (selfie)
{ video: { facingMode: "user" } }

// Rear camera (environment)
{ video: { facingMode: "environment" } }

// Prefer rear, accept any
{ video: { facingMode: { ideal: "environment" } } }

// Require rear (fail if not available)
{ video: { facingMode: { exact: "environment" } } }
```

### Audio Processing

```javascript
const constraints = {
  audio: {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true
  }
};
```

### Progressive Fallback

```javascript
const constraints = {
  video: {
    width: { ideal: 1920 },
    height: { ideal: 1080 },
    advanced: [
      { width: 1920, height: 1080 },  // Try 1080p first
      { width: 1280, height: 720 },   // Fall back to 720p
      { width: 640, height: 480 }     // Finally 480p
    ]
  }
};
```

## Runtime Constraint Changes

Use `applyConstraints()` to change constraints after stream creation:

```javascript
const track = stream.getVideoTracks()[0];

// Reduce quality
await track.applyConstraints({
  width: { ideal: 640 },
  height: { ideal: 480 },
  frameRate: { ideal: 15 }
});

console.log('Quality reduced');
console.log('New settings:', track.getSettings());
```

### Error Handling

```javascript
try {
  await track.applyConstraints({
    width: { exact: 4000 },  // Too high
    height: { exact: 3000 }
  });
} catch (error) {
  if (error.name === 'OverconstrainedError') {
    console.log('Cannot satisfy constraint:', error.constraint);

    // Try with relaxed constraints
    await track.applyConstraints({
      width: { ideal: 1920 },
      height: { ideal: 1080 }
    });
  }
}
```

## Checking Supported Constraints

Before using advanced constraints, check if they're supported:

```javascript
const supported = navigator.mediaDevices.getSupportedConstraints();

console.log('Width supported:', supported.width);
console.log('FacingMode supported:', supported.facingMode);
console.log('BackgroundBlur supported:', supported.backgroundBlur);

// Build constraints dynamically
const constraints = { video: {} };

if (supported.width && supported.height) {
  constraints.video.width = { ideal: 1920 };
  constraints.video.height = { ideal: 1080 };
}

if (supported.facingMode) {
  constraints.video.facingMode = 'user';
}

if (supported.echoCancellation) {
  constraints.audio = { echoCancellation: true };
}

const stream = await navigator.mediaDevices.getUserMedia(constraints);
```

## Constraint Interaction

Some constraints interact with each other:

### Width, Height, and AspectRatio

```javascript
// These are related: aspectRatio = width / height
{
  video: {
    width: 1920,
    height: 1080,
    // aspectRatio: 1.777... (computed)
  }
}

// Specifying aspectRatio can constrain width/height
{
  video: {
    width: { min: 1280 },
    aspectRatio: { exact: 16/9 }
    // height will be constrained to maintain ratio
  }
}
```

### FrameRate and Other Constraints

Higher resolutions may limit available framerates:

```javascript
{
  video: {
    width: { ideal: 1920 },
    height: { ideal: 1080 },
    frameRate: { ideal: 60 }
  }
}
// Device may only support 30fps at 1080p
// Browser will choose best compromise
```

## Best Practices

### 1. Use Ideal Instead of Exact

```javascript
// Bad: may fail on many devices
{ video: { width: { exact: 1920 } } }

// Good: works on more devices
{ video: { width: { ideal: 1920 } } }
```

### 2. Provide Ranges for Flexibility

```javascript
// Good: flexible but bounded
{
  video: {
    width: { min: 640, ideal: 1920, max: 1920 },
    height: { min: 480, ideal: 1080, max: 1080 }
  }
}
```

### 3. Use Advanced for Graceful Degradation

```javascript
{
  video: {
    advanced: [
      { width: 1920, height: 1080, frameRate: 60 },  // Best
      { width: 1920, height: 1080, frameRate: 30 },  // Good
      { width: 1280, height: 720, frameRate: 30 },   // Acceptable
      { width: 640, height: 480 }                    // Minimum
    ]
  }
}
```

### 4. Check Capabilities Before Constraining

```javascript
const track = stream.getVideoTracks()[0];
const capabilities = track.getCapabilities();

if (capabilities.width.max >= 1920) {
  // Device supports 1080p
  await track.applyConstraints({
    width: { ideal: 1920 },
    height: { ideal: 1080 }
  });
} else {
  // Use maximum available
  await track.applyConstraints({
    width: { ideal: capabilities.width.max }
  });
}
```

### 5. Handle OverconstrainedError

```javascript
async function requestWithFallback(primary, fallback) {
  try {
    return await navigator.mediaDevices.getUserMedia(primary);
  } catch (error) {
    if (error.name === 'OverconstrainedError') {
      console.log('Falling back to lower quality');
      return await navigator.mediaDevices.getUserMedia(fallback);
    }
    throw error;
  }
}

// Usage
const stream = await requestWithFallback(
  { video: { width: { min: 1920 }, height: { min: 1080 } } },
  { video: { width: { min: 1280 }, height: { min: 720 } } }
);
```

## Common Pitfalls

### Over-Constraining

```javascript
// Bad: too restrictive, will fail on many devices
{
  video: {
    width: { exact: 1920 },
    height: { exact: 1080 },
    frameRate: { exact: 60 },
    facingMode: { exact: "environment" }
  }
}

// Good: flexible with preferences
{
  video: {
    width: { ideal: 1920 },
    height: { ideal: 1080 },
    frameRate: { ideal: 60 },
    facingMode: { ideal: "environment" }
  }
}
```

### Conflicting Constraints

```javascript
// Bad: contradictory
{
  video: {
    aspectRatio: { exact: 16/9 },
    width: { exact: 640 },
    height: { exact: 640 }  // 640/640 = 1, not 16/9!
  }
}

// Good: consistent
{
  video: {
    aspectRatio: { exact: 16/9 },
    width: { ideal: 1920 }
    // height will be computed: 1920 / (16/9) = 1080
  }
}
```

### Assuming Constraint Success

```javascript
// Bad: assuming ideal was satisfied
const stream = await getUserMedia({
  video: { frameRate: { ideal: 60 } }
});
// Might actually be 30fps

// Good: check actual settings
const track = stream.getVideoTracks()[0];
const settings = track.getSettings();
console.log('Actual framerate:', settings.frameRate);
```

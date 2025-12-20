# RTCVideoSourceStats

Statistics for video media sources, providing metrics about video input before encoding.

## Dictionary Definition

```webidl
dictionary RTCVideoSourceStats : RTCMediaSourceStats {
  unsigned long width;
  unsigned long height;
  unsigned long frames;
  double framesPerSecond;
};
```

## Members

### width
**Type:** unsigned long

Width in pixels of the last frame produced by this video source. Represents the native resolution of the source before any encoding-related scaling.

### height
**Type:** unsigned long

Height in pixels of the last frame produced by this video source. Represents the native resolution of the source before any encoding-related scaling.

### frames
**Type:** unsigned long

Total number of frames produced by this video source since it was created. This is a cumulative counter that includes all frames, whether or not they were successfully encoded or transmitted.

### framesPerSecond
**Type:** double

Number of frames produced by this source in the last second. This is a near-instantaneous measurement that reflects the current frame rate.

Note: This may differ from the encoded frame rate (in RTCOutboundRtpStreamStats) if:
- The encoder is dropping frames due to CPU constraints
- Frame rate adaptation is active
- Encoder configuration limits frame rate

## Inheritance

Inherits from:
- RTCMediaSourceStats (trackIdentifier, kind)
- RTCStats (timestamp, type, id)

## Usage Examples

### Monitor Source Resolution

```javascript
if (stats.type === 'media-source' && stats.kind === 'video') {
  console.log(`Camera resolution: ${stats.width}x${stats.height}`);
  console.log(`Frame rate: ${stats.framesPerSecond.toFixed(1)} fps`);
  console.log(`Total frames captured: ${stats.frames}`);
}
```

### Detect Resolution Changes

```javascript
if (baseline && (stats.width !== baseline.width || stats.height !== baseline.height)) {
  console.log(`Resolution changed from ${baseline.width}x${baseline.height} to ${stats.width}x${stats.height}`);
}
```

### Calculate Frame Rate Over Interval

```javascript
const interval = (stats.timestamp - baseline.timestamp) / 1000; // seconds
const framesDelta = stats.frames - baseline.frames;
const avgFrameRate = framesDelta / interval;

console.log(`Average frame rate: ${avgFrameRate.toFixed(2)} fps`);
console.log(`Instantaneous: ${stats.framesPerSecond.toFixed(2)} fps`);
```

### Compare Source vs Encoded

Compare source metrics with encoded output to detect encoder limitations:

```javascript
// Get the outbound stream that uses this source
const outboundStats = statsReport.get(outboundRtp.mediaSourceId);

if (sourceStats && outboundStats) {
  // Resolution comparison
  const sourceRes = `${sourceStats.width}x${sourceStats.height}`;
  const encodedRes = `${outboundStats.frameWidth}x${outboundStats.frameHeight}`;

  if (sourceRes !== encodedRes) {
    console.log(`Encoder downscaling: ${sourceRes} → ${encodedRes}`);
  }

  // Frame rate comparison
  const sourceFps = sourceStats.framesPerSecond;
  const encodedFps = outboundStats.framesPerSecond;

  if (encodedFps < sourceFps * 0.9) {
    console.warn(`Encoder dropping frames: ${sourceFps.toFixed(1)} → ${encodedFps.toFixed(1)} fps`);

    if (outboundStats.qualityLimitationReason === 'cpu') {
      console.log('Cause: CPU limitation');
    } else if (outboundStats.qualityLimitationReason === 'bandwidth') {
      console.log('Cause: Bandwidth limitation');
    }
  }
}
```

### Detect Camera Issues

```javascript
if (stats.framesPerSecond < 15 && expectedFrameRate >= 30) {
  console.warn('Low frame rate from camera - possible hardware issue');
}

if (stats.width < 640 && requestedWidth >= 1280) {
  console.warn('Camera not providing requested resolution');
}

const interval = (Date.now() - lastCheckTime) / 1000;
if (stats.frames === lastFrameCount && interval > 2) {
  console.error('Camera appears frozen - no new frames');
}
```

### Aspect Ratio Validation

```javascript
const aspectRatio = stats.width / stats.height;
const common169 = 16/9;
const common43 = 4/3;

if (Math.abs(aspectRatio - common169) < 0.01) {
  console.log('Aspect ratio: 16:9');
} else if (Math.abs(aspectRatio - common43) < 0.01) {
  console.log('Aspect ratio: 4:3');
} else {
  console.log(`Aspect ratio: ${aspectRatio.toFixed(2)}:1`);
}
```

## Relationship to Encoding Stats

RTCVideoSourceStats is referenced by RTCOutboundRtpStreamStats via `mediaSourceId`. This relationship enables tracking video quality through the pipeline:

1. **Source (RTCVideoSourceStats)**
   - Native camera resolution and frame rate
   - Unprocessed input quality

2. **Encoding (RTCOutboundRtpStreamStats)**
   - Post-scaling resolution
   - Actual encoded frame rate
   - Quality limitations applied
   - Bitrate and compression

3. **Reception (RTCRemoteInboundRtpStreamStats)**
   - What the remote peer receives
   - Packet loss impact

By comparing these stages, you can identify where quality degradation occurs:

```javascript
const pipeline = {
  source: {
    resolution: `${sourceStats.width}x${sourceStats.height}`,
    fps: sourceStats.framesPerSecond
  },
  encoded: {
    resolution: `${outboundStats.frameWidth}x${outboundStats.frameHeight}`,
    fps: outboundStats.framesPerSecond,
    limitation: outboundStats.qualityLimitationReason
  },
  received: {
    packetsLost: remoteInboundStats.packetsLost,
    fractionLost: remoteInboundStats.fractionLost
  }
};

console.log('Video pipeline:', JSON.stringify(pipeline, null, 2));
```

## Common Resolutions

Reference for interpreting width/height values:

| Resolution | Width | Height | Name |
|------------|-------|--------|------|
| QVGA | 320 | 240 | Quarter VGA |
| VGA | 640 | 480 | Video Graphics Array |
| HD | 1280 | 720 | 720p |
| Full HD | 1920 | 1080 | 1080p |
| 4K | 3840 | 2160 | 2160p |

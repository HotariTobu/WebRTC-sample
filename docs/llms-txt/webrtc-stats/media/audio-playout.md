# RTCAudioPlayoutStats

Statistics for audio playout, measuring the output characteristics of audio rendering. This dictionary represents statistics for an audio playout object.

## At-Risk Feature

**Important**: This statistics type is marked as "at-risk" in the specification, meaning it may be removed in future versions. Implementations should not rely on its long-term availability.

## Dictionary Definition

```webidl
dictionary RTCAudioPlayoutStats : RTCStats {
  required DOMString kind;
  double synthesizedSamplesDuration;
  unsigned long synthesizedSamplesEvents;
  double totalSamplesCount;
  double totalPlayoutDelay;
  double totalSamplesCount;
};
```

## Members

### kind (required)
**Type:** DOMString

The media type for this playout object. Should be `"audio"`.

### synthesizedSamplesDuration
**Type:** double

Total duration in seconds of synthesized (concealed) audio samples inserted during playout. These are samples generated to mask gaps when incoming audio is delayed or lost.

Concealment occurs when:
- Packets arrive too late
- Packets are lost
- Jitter buffer underruns

Higher values indicate more audio quality degradation due to network issues.

### synthesizedSamplesEvents
**Type:** unsigned long

Total number of concealment events. Each event represents a period when the playout had to insert synthesized samples.

Multiple samples may be inserted per event, so:
```
Average samples per event = synthesizedSamplesDuration / synthesizedSamplesEvents
```

### totalSamplesCount
**Type:** double

Total number of audio samples played out, including both:
- Received samples (from network)
- Synthesized samples (generated for concealment)

### totalPlayoutDelay
**Type:** double

Sum of the time in seconds each audio sample spends from being received to being played out. This represents the estimated playout path delay.

Average playout delay can be calculated as:
```
avgPlayoutDelay = totalPlayoutDelay / totalSamplesCount
```

This metric helps understand buffering and latency in the audio playout path.

## Inheritance

Inherits from RTCStats, which provides:
- `timestamp` - DOMHighResTimeStamp when statistics were sampled
- `type` - RTCStatsType enumeration value ("media-playout")
- `id` - Unique identifier for this stats object

## Usage Examples

### Calculate Concealment Rate

```javascript
if (stats.type === 'media-playout') {
  const concealmentRate = stats.synthesizedSamplesDuration / stats.totalSamplesCount;
  const concealmentPercent = (concealmentRate * 100).toFixed(2);

  console.log(`Audio concealment: ${concealmentPercent}%`);

  if (concealmentRate > 0.05) {
    console.warn('High audio concealment - network issues likely');
  }
}
```

### Monitor Playout Delay

```javascript
if (stats.totalSamplesCount > 0) {
  const avgDelay = stats.totalPlayoutDelay / stats.totalSamplesCount;
  const delayMs = (avgDelay * 1000).toFixed(1);

  console.log(`Average playout delay: ${delayMs}ms`);

  if (avgDelay > 0.2) {
    console.warn('High playout delay - may cause audio sync issues');
  }
}
```

### Analyze Concealment Events

```javascript
if (stats.synthesizedSamplesEvents > 0) {
  const avgDurationPerEvent = stats.synthesizedSamplesDuration / stats.synthesizedSamplesEvents;
  const avgDurationMs = (avgDurationPerEvent * 1000).toFixed(1);

  console.log(`Concealment events: ${stats.synthesizedSamplesEvents}`);
  console.log(`Average duration per event: ${avgDurationMs}ms`);

  if (avgDurationPerEvent > 0.02) {
    console.warn('Long concealment events - audio quality degraded');
  }
}
```

### Audio Quality Assessment

```javascript
function assessAudioQuality(stats) {
  if (stats.type !== 'media-playout') return;

  const concealmentRate = stats.synthesizedSamplesDuration / stats.totalSamplesCount;

  if (concealmentRate < 0.01) {
    return 'Excellent - minimal concealment';
  } else if (concealmentRate < 0.03) {
    return 'Good - low concealment';
  } else if (concealmentRate < 0.05) {
    return 'Fair - moderate concealment';
  } else {
    return 'Poor - high concealment';
  }
}

console.log('Audio quality:', assessAudioQuality(stats));
```

## Relationship to Other Stats

RTCAudioPlayoutStats is referenced by RTCInboundRtpStreamStats via the `playoutId` field:

```javascript
if (inboundStats.type === 'inbound-rtp' && inboundStats.playoutId) {
  const playoutStats = statsReport.get(inboundStats.playoutId);

  console.log('Inbound RTP:', {
    packetsLost: inboundStats.packetsLost,
    jitter: inboundStats.jitter
  });

  console.log('Playout:', {
    concealmentRate: playoutStats.synthesizedSamplesDuration / playoutStats.totalSamplesCount,
    avgDelay: playoutStats.totalPlayoutDelay / playoutStats.totalSamplesCount
  });
}
```

This relationship enables correlation between:
- Network reception quality (RTCInboundRtpStreamStats)
- Audio output quality (RTCAudioPlayoutStats)

## Implementation Status

Since this feature is at-risk:
- Check for existence before accessing
- Have fallback logic if unavailable
- Don't build critical features depending on it

```javascript
const playoutStats = statsReport.get(playoutId);
if (playoutStats && playoutStats.type === 'media-playout') {
  // Use playout stats
} else {
  // Fallback to inbound-rtp stats only
  console.warn('Audio playout stats not available');
}
```

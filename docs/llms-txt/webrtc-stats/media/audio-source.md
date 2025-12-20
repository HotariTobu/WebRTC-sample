# RTCAudioSourceStats

Statistics for audio media sources, providing metrics about audio input before encoding.

## Dictionary Definition

```webidl
dictionary RTCAudioSourceStats : RTCMediaSourceStats {
  double audioLevel;
  double totalAudioEnergy;
  double totalSamplesDuration;
  double echoReturnLoss;
  double echoReturnLossEnhancement;
};
```

## Members

### audioLevel
**Type:** double

Current audio level of the media source on a linear scale from 0 to 1, where:
- 0 represents silence
- 1 represents maximum audio level (0 dBov)

Calculated as per RFC6464. Privacy-restricted for isolated media streams.

### totalAudioEnergy
**Type:** double

Total energy of all audio samples produced by this source, calculated per RFC6464. The energy is cumulative over the lifetime of the media source.

Formula (from RFC6464):
```
energy = sum(sample[i]^2) / maxSample^2
```

Privacy-restricted for isolated media streams.

### totalSamplesDuration
**Type:** double

Total duration in seconds of all audio samples produced by this source. Can be used with totalAudioEnergy to calculate average energy over time.

### echoReturnLoss
**Type:** double

Echo return loss (ERL) in decibels (dB) with zero being the worst value. Measures the echo reduction achieved by echo cancellation.

ERL represents the ratio of:
- Original signal energy
- Echo signal energy

Higher values (more dB) indicate better echo cancellation. Typical values:
- < 20 dB: Poor echo cancellation
- 20-40 dB: Adequate echo cancellation
- > 40 dB: Good echo cancellation

Only available when echo cancellation is active.

### echoReturnLossEnhancement
**Type:** double

Echo return loss enhancement (ERLE) in decibels (dB) with zero being the worst value. Measures additional echo reduction achieved by the echo canceller beyond the natural ERL.

ERLE represents the improvement from:
- Echo cancellation processing
- Residual echo suppression

Higher values indicate more effective echo cancellation processing. Typical values:
- < 10 dB: Minimal enhancement
- 10-30 dB: Good enhancement
- > 30 dB: Excellent enhancement

Only available when echo cancellation is active.

## Inheritance

Inherits from:
- RTCMediaSourceStats (trackIdentifier, kind)
- RTCStats (timestamp, type, id)

## Privacy Considerations

For isolated media streams (media not captured by the local user agent, such as remote tracks being forwarded), the following members are privacy-restricted and will not be exposed:

- audioLevel
- totalAudioEnergy

This prevents cross-origin information leakage where an attacker could monitor audio activity of isolated streams.

## Usage Examples

### Monitor Input Audio Level

```javascript
if (stats.type === 'media-source' && stats.kind === 'audio') {
  const levelPercent = (stats.audioLevel * 100).toFixed(1);
  console.log(`Microphone level: ${levelPercent}%`);

  if (stats.audioLevel < 0.01) {
    console.warn('Audio level very low - check microphone');
  }
}
```

### Calculate Average Audio Energy

```javascript
const avgEnergy = stats.totalAudioEnergy / stats.totalSamplesDuration;
console.log(`Average audio energy: ${avgEnergy.toFixed(6)}`);
```

### Monitor Echo Cancellation Performance

```javascript
if (stats.echoReturnLoss !== undefined) {
  console.log(`Echo Return Loss: ${stats.echoReturnLoss.toFixed(1)} dB`);

  if (stats.echoReturnLoss < 20) {
    console.warn('Poor echo cancellation - echo may be audible');
  }
}

if (stats.echoReturnLossEnhancement !== undefined) {
  console.log(`Echo Enhancement: ${stats.echoReturnLossEnhancement.toFixed(1)} dB`);

  if (stats.echoReturnLossEnhancement > 30) {
    console.log('Excellent echo cancellation');
  }
}
```

### Voice Activity Detection

```javascript
// Track recent audio levels for VAD
const recentLevels = [];
const THRESHOLD = 0.05;

if (stats.audioLevel > THRESHOLD) {
  console.log('Voice activity detected');
} else {
  console.log('Silence or background noise');
}
```

## Relationship to Other Stats

RTCAudioSourceStats is referenced by RTCOutboundRtpStreamStats via `mediaSourceId`:

```javascript
// Find the audio source for an outbound stream
if (outboundStats.type === 'outbound-rtp' && outboundStats.mediaSourceId) {
  const sourceStats = statsReport.get(outboundStats.mediaSourceId);

  // Compare source vs encoded
  console.log(`Source audio level: ${sourceStats.audioLevel}`);
  console.log(`Encoded packets sent: ${outboundStats.packetsSent}`);
}
```

This allows comparing:
- Source audio quality (RTCAudioSourceStats)
- Encoded transmission quality (RTCOutboundRtpStreamStats)
- Remote reception quality (RTCRemoteInboundRtpStreamStats)

## RFC References

- **RFC6464**: A Real-time Transport Protocol (RTP) Header Extension for Client-to-Mixer Audio Level Indication
  - Defines audioLevel and totalAudioEnergy calculation methods

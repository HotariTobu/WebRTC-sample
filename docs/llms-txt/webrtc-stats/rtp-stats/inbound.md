# RTCInboundRtpStreamStats

Statistics for locally received RTP streams. This is the most detailed reception statistics dictionary, including decoding, rendering, and audio level metrics.

## Dictionary Definition

```webidl
dictionary RTCInboundRtpStreamStats : RTCReceivedRtpStreamStats {
  required DOMString trackIdentifier;
  DOMString mid;
  DOMString remoteId;
  unsigned long framesDecoded;
  unsigned long keyFramesDecoded;
  unsigned long framesRendered;
  unsigned long framesDropped;
  unsigned long frameWidth;
  unsigned long frameHeight;
  double framesPerSecond;
  unsigned long long qpSum;
  double totalDecodeTime;
  double totalInterFrameDelay;
  double totalSquaredInterFrameDelay;
  unsigned long pauseCount;
  double totalPausesDuration;
  unsigned long freezeCount;
  double totalFreezesDuration;
  DOMHighResTimeStamp lastPacketReceivedTimestamp;
  unsigned long long headerBytesReceived;
  unsigned long long packetsDiscarded;
  unsigned long long fecBytesReceived;
  unsigned long long fecPacketsReceived;
  unsigned long long fecPacketsDiscarded;
  unsigned long long bytesReceived;
  unsigned long nackCount;
  unsigned long firCount;
  unsigned long pliCount;
  double totalProcessingDelay;
  DOMHighResTimeStamp estimatedPlayoutTimestamp;
  double jitterBufferDelay;
  double jitterBufferTargetDelay;
  unsigned long long jitterBufferEmittedCount;
  double jitterBufferMinimumDelay;
  unsigned long long totalSamplesReceived;
  unsigned long long concealedSamples;
  unsigned long long silentConcealedSamples;
  unsigned long long concealmentEvents;
  unsigned long long insertedSamplesForDeceleration;
  unsigned long long removedSamplesForAcceleration;
  double audioLevel;
  double totalAudioEnergy;
  double totalSamplesDuration;
  unsigned long framesReceived;
  DOMString decoderImplementation;
  DOMString playoutId;
  boolean powerEfficientDecoder;
  unsigned long long retransmittedPacketsReceived;
  unsigned long long retransmittedBytesReceived;
  unsigned long rtxSsrc;
  unsigned long fecSsrc;
};
```

## Key Members

### trackIdentifier (required)
**Type:** DOMString

The MediaStreamTrack ID associated with this RTP stream. Links the stats to the track receiving the media.

### Video Frame Metrics

#### framesDecoded
Total number of frames successfully decoded for this stream.

#### keyFramesDecoded
Total number of key frames (I-frames) decoded.

#### framesRendered
Total number of frames rendered to the screen or output device.

#### framesDropped
Total number of frames dropped prior to rendering, typically due to performance constraints.

#### frameWidth / frameHeight
Dimensions in pixels of the most recently decoded frame.

#### framesPerSecond
Frame rate calculated over the last second.

#### totalDecodeTime
Total time in seconds spent decoding frames. Can be used with framesDecoded to calculate average decode time.

### Video Quality Metrics

#### qpSum
Sum of QP (Quantization Parameter) values for decoded frames. Higher QP indicates more compression artifacts. Only available for some codecs.

#### totalInterFrameDelay
Sum of inter-frame delays in seconds. Used to calculate average frame spacing.

#### totalSquaredInterFrameDelay
Sum of squared inter-frame delays. Used for variance calculations to detect jank.

#### pauseCount / totalPausesDuration
Number of pause events and cumulative pause duration when playback stopped due to lack of data.

#### freezeCount / totalFreezesDuration
Number of freeze events (rendered frame remains visible for extended period) and cumulative duration.

### Audio Metrics

#### audioLevel
Current audio level of the receiving track on a linear scale from 0 to 1. Privacy-restricted for isolated streams.

#### totalAudioEnergy
Total energy of audio samples received, calculated per RFC6464. Privacy-restricted for isolated streams.

#### totalSamplesDuration
Total duration in seconds of all audio samples received.

#### totalSamplesReceived
Total number of audio samples received.

#### concealedSamples
Number of concealed audio samples inserted to mask packet loss.

#### silentConcealedSamples
Number of concealed samples that were silent (comfort noise).

#### concealmentEvents
Number of times concealment occurred.

#### insertedSamplesForDeceleration / removedSamplesForAcceleration
Samples added or removed for clock drift compensation.

### Jitter Buffer Metrics

#### jitterBufferDelay
Sum of time in seconds each audio sample or video frame spent in the jitter buffer.

#### jitterBufferTargetDelay
Sum of target delays for jitter buffer over the same period.

#### jitterBufferEmittedCount
Total number of audio samples or video frames emitted from the jitter buffer.

#### jitterBufferMinimumDelay
Minimum delay configured for the jitter buffer.

### Network Metrics

#### bytesReceived
Total bytes received for this SSRC, including headers and padding.

#### headerBytesReceived
Total bytes received in RTP headers only.

#### packetsDiscarded
Packets received but discarded (e.g., arrived too late).

#### fecBytesReceived / fecPacketsReceived
Forward Error Correction data received.

#### nackCount
Number of Negative ACKnowledgement (NACK) messages sent.

#### firCount / pliCount
Full Intra Request and Picture Loss Indication RTCP messages sent.

#### retransmittedPacketsReceived / retransmittedBytesReceived
Retransmitted packets and bytes received (requires RTP stream identification).

### Implementation Details

#### decoderImplementation
String identifying the decoder implementation (e.g., "libvpx", "ExampleDecoder v1.2"). Only exposed when context capturing state is true, to prevent passive fingerprinting.

#### powerEfficientDecoder
Boolean indicating if hardware-accelerated decoding is being used. Only exposed when context capturing state is true.

### Timestamps

#### lastPacketReceivedTimestamp
DOMHighResTimeStamp when the last RTP packet was received for this stream.

#### estimatedPlayoutTimestamp
Estimated NTP timestamp when the next frame is scheduled to be rendered.

### Other References

#### mid
Media stream identification tag as defined in RFC8843.

#### remoteId
Reference to the RTCRemoteOutboundRtpStreamStats object for the corresponding remote stream.

#### playoutId
Reference to the RTCAudioPlayoutStats object (if applicable).

#### rtxSsrc / fecSsrc
SSRC values for RTX (retransmission) and FEC streams.

## Privacy Considerations

For isolated media streams (those not captured by the user agent), the following members are restricted:
- audioLevel
- totalAudioEnergy

These will not be exposed to prevent cross-origin information leakage.

Hardware capability exposure (decoderImplementation, powerEfficientDecoder) requires the context capturing state to be true.

## Usage Example

Monitor video quality by tracking frame drops and freezes:

```javascript
if (stats.type === 'inbound-rtp' && stats.kind === 'video') {
  const dropRate = stats.framesDropped / stats.framesReceived;
  const freezeRate = stats.freezeCount / (stats.timestamp / 1000);

  if (dropRate > 0.1 || freezeRate > 0.5) {
    console.warn('Video quality degradation detected');
  }
}
```

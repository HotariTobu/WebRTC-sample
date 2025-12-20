# RTCOutboundRtpStreamStats

Statistics for locally transmitted RTP streams. This is the most detailed transmission statistics dictionary, including encoding, quality limitations, and target bitrate metrics.

## Dictionary Definition

```webidl
dictionary RTCOutboundRtpStreamStats : RTCSentRtpStreamStats {
  DOMString mid;
  DOMString mediaSourceId;
  DOMString remoteId;
  DOMString rid;
  unsigned long long headerBytesSent;
  unsigned long long retransmittedPacketsSent;
  unsigned long long retransmittedBytesSent;
  unsigned long rtxSsrc;
  double targetBitrate;
  unsigned long long totalEncodedBytesTarget;
  unsigned long frameWidth;
  unsigned long frameHeight;
  double framesPerSecond;
  unsigned long framesSent;
  unsigned long hugeFramesSent;
  unsigned long framesEncoded;
  unsigned long keyFramesEncoded;
  unsigned long long qpSum;
  double totalEncodeTime;
  double totalPacketSendDelay;
  RTCQualityLimitationReason qualityLimitationReason;
  record<DOMString, double> qualityLimitationDurations;
  unsigned long qualityLimitationResolutionChanges;
  unsigned long nackCount;
  unsigned long firCount;
  unsigned long pliCount;
  DOMString encoderImplementation;
  boolean powerEfficientEncoder;
  boolean active;
  DOMString scalabilityMode;
};
```

## Key Members

### mediaSourceId
**Type:** DOMString

Reference to the RTCAudioSourceStats or RTCVideoSourceStats object representing the media source attached to this sender's track.

### Video Encoding Metrics

#### framesEncoded
Total number of frames successfully encoded for this RTP stream.

#### keyFramesEncoded
Total number of key frames (I-frames) encoded.

#### framesSent
Total number of frames sent over RTP for this stream. May differ from framesEncoded if frames are dropped before transmission.

#### hugeFramesSent
Number of frames that were classified as "huge" (exceeding bandwidth limits significantly).

#### frameWidth / frameHeight
Dimensions in pixels of the most recently encoded frame.

#### framesPerSecond
Encoding frame rate calculated over the last second.

#### totalEncodeTime
Total time in seconds spent encoding frames. Divide by framesEncoded for average encode time.

#### qpSum
Sum of QP (Quantization Parameter) values for encoded frames. Higher QP indicates more compression. Only available for some codecs.

### Quality Limitation Tracking

#### qualityLimitationReason
**Type:** RTCQualityLimitationReason enum

Current reason the encoder is limiting quality:

- `"none"` - Not limited, encoding at requested quality
- `"cpu"` - Limited by CPU capacity (encoder can't keep up)
- `"bandwidth"` - Limited by available network bandwidth
- `"other"` - Limited by other factors

#### qualityLimitationDurations
**Type:** record<DOMString, double>

Map of quality limitation reasons to cumulative duration in seconds spent in each state. Keys are the RTCQualityLimitationReason values.

Example:
```javascript
{
  "none": 45.2,
  "cpu": 5.3,
  "bandwidth": 12.7,
  "other": 0.5
}
```

#### qualityLimitationResolutionChanges
Number of times the resolution was changed due to quality limitations.

### Bitrate Control

#### targetBitrate
**Type:** double

Current target bitrate in bits per second that the encoder is attempting to achieve. This may be limited by:
- Available bandwidth estimates
- CPU constraints
- Application-configured maximum bitrate

#### totalEncodedBytesTarget
Total number of bytes the encoder was targeting for frames. Can be compared with actual bytesSent to measure encoder accuracy.

### Network Feedback

#### nackCount
Number of Negative ACKnowledgement (NACK) messages received from remote peer, indicating they detected packet loss.

#### firCount
Number of Full Intra Request (FIR) RTCP messages received.

#### pliCount
Number of Picture Loss Indication (PLI) RTCP messages received.

These feedback messages indicate remote reception problems and may trigger encoder adjustments (keyframes, retransmissions).

### Retransmission Metrics

#### retransmittedPacketsSent
Number of packets that were retransmitted for this RTP stream.

#### retransmittedBytesSent
Total bytes sent in retransmitted packets.

#### rtxSsrc
SSRC identifier for the RTX (retransmission) stream associated with this RTP stream.

### Packet Timing

#### totalPacketSendDelay
Total time in seconds packets spent in the pacer queue before being sent. Higher values indicate pacing or congestion control delaying transmission.

### Implementation Details

#### encoderImplementation
String identifying the encoder implementation (e.g., "libvpx", "ExampleEncoder v2.0"). Only exposed when context capturing state is true, to prevent passive fingerprinting.

#### powerEfficientEncoder
Boolean indicating if hardware-accelerated encoding is being used. Only exposed when context capturing state is true.

#### scalabilityMode
String describing the scalability mode in use (e.g., "L1T2", "L3T3"). Defined by the WebRTC SVC specification.

### Other Members

#### mid
Media stream identification tag as defined in RFC8843.

#### remoteId
Reference to the RTCRemoteInboundRtpStreamStats object for the corresponding remote reception stats.

#### rid
RTP stream identifier for simulcast streams.

#### headerBytesSent
Total bytes sent in RTP headers only (subset of bytesSent).

#### active
Boolean indicating if this sender is currently active (sending media).

## Privacy Considerations

Hardware capability exposure (encoderImplementation, powerEfficientEncoder) requires the context capturing state to be true, preventing passive fingerprinting of hardware capabilities.

## Usage Examples

### Monitor Encoding Performance

```javascript
if (stats.type === 'outbound-rtp' && stats.kind === 'video') {
  const avgEncodeTime = stats.totalEncodeTime / stats.framesEncoded;
  const encodeTimeMs = avgEncodeTime * 1000;

  console.log(`Average encode time: ${encodeTimeMs.toFixed(2)}ms`);

  if (stats.qualityLimitationReason === 'cpu') {
    console.warn('Encoder is CPU-limited');
  }
}
```

### Analyze Quality Limitations Over Time

```javascript
const totalDuration = Object.values(stats.qualityLimitationDurations)
  .reduce((sum, duration) => sum + duration, 0);

const limitationPercentages = {};
for (const [reason, duration] of Object.entries(stats.qualityLimitationDurations)) {
  limitationPercentages[reason] = (duration / totalDuration * 100).toFixed(1) + '%';
}

console.log('Quality limitation breakdown:', limitationPercentages);
// Example output: { none: "70.5%", cpu: "15.2%", bandwidth: "14.3%", other: "0.0%" }
```

### Calculate Actual Bitrate vs Target

```javascript
const interval = now.timestamp - baseline.timestamp;
const bytesSent = now.bytesSent - baseline.bytesSent;
const actualBitrate = (bytesSent * 8) / (interval / 1000);
const targetBitrate = now.targetBitrate;

const bitrateAccuracy = (actualBitrate / targetBitrate * 100).toFixed(1);
console.log(`Encoder achieving ${bitrateAccuracy}% of target bitrate`);
```

### Detect Retransmission Activity

```javascript
const retransmitRate = stats.retransmittedPacketsSent / stats.packetsSent;

if (retransmitRate > 0.05) {
  console.warn(`High retransmission rate: ${(retransmitRate * 100).toFixed(1)}%`);
}
```

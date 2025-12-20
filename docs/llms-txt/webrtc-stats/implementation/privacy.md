# Privacy and Security Considerations

The WebRTC Statistics API includes specific privacy protections to prevent fingerprinting and cross-origin information leakage.

## Isolated Media Streams

For isolated media streams (media not captured by the local user agent), certain sensitive metrics are restricted.

### What are Isolated Streams?

Isolated streams are media tracks that:
- Originate from a different origin
- Are being forwarded without local processing
- Could leak information about cross-origin content

Examples:
- Remote participant's audio/video being relayed to another peer
- Media from iframe with different origin

### Restricted Metrics

For isolated streams, the following statistics members are **not exposed**:

#### RTCAudioSourceStats
- `audioLevel` - Could reveal speech patterns or activity
- `totalAudioEnergy` - Could reveal cumulative audio characteristics

#### RTCInboundRtpStreamStats
- `audioLevel` - Could reveal remote audio activity
- `totalAudioEnergy` - Could reveal remote audio patterns

### Implementation Check

```javascript
// Privacy-restricted stats will be undefined for isolated streams
if (stats.type === 'inbound-rtp' && stats.kind === 'audio') {
  if (stats.audioLevel === undefined) {
    console.log('Audio level not available (likely isolated stream)');
  } else {
    console.log(`Audio level: ${stats.audioLevel}`);
  }
}
```

## Hardware Capability Exposure

To prevent passive fingerprinting of hardware capabilities, certain implementation details are only exposed when the context capturing state is true.

### What is Context Capturing State?

The context capturing state is true when:
- The user has granted permission to capture media
- Active capture is occurring (camera/microphone in use)
- The user is aware media is being accessed

This prevents websites from detecting hardware capabilities without user consent.

### Conditionally Exposed Members

#### RTCInboundRtpStreamStats
- `decoderImplementation` - String identifying decoder (e.g., "libvpx", "h264_videotoolbox")
- `powerEfficientDecoder` - Boolean indicating hardware acceleration

#### RTCOutboundRtpStreamStats
- `encoderImplementation` - String identifying encoder
- `powerEfficientEncoder` - Boolean indicating hardware acceleration

### Why This Matters

Without this protection, websites could:
1. Detect if hardware acceleration is available
2. Identify specific decoder/encoder implementations
3. Build a fingerprint of the device
4. Track users across sessions without consent

### Example

```javascript
if (stats.type === 'outbound-rtp') {
  if (stats.encoderImplementation) {
    console.log(`Using encoder: ${stats.encoderImplementation}`);
    console.log(`Hardware accelerated: ${stats.powerEfficientEncoder}`);
  } else {
    console.log('Encoder implementation not exposed (no active capture)');
  }
}
```

## IP Address Privacy

### Candidate Address Filtering

RTCIceCandidateStats may withhold or sanitize IP addresses based on:
- Privacy settings
- Browser configuration
- Origin context

```javascript
if (stats.type === 'local-candidate') {
  if (stats.address === null) {
    console.log('IP address withheld for privacy');
  } else {
    console.log(`Address: ${stats.address}`);
  }
}
```

### ICE Candidate Policy

Browsers may restrict which candidates are gathered based on policy:
- `all` - Gather all candidates (may expose local IPs)
- `relay` - Only TURN relay candidates (hides local IPs)

This affects what appears in RTCIceCandidateStats.

## Certificate Information

RTCCertificateStats exposes full certificate details including:
- `base64Certificate` - Complete certificate in DER format
- `fingerprint` - Certificate hash

### Privacy Implications

Certificates can reveal:
- Certificate generation patterns
- Timing information
- Implementation details

However, WebRTC certificates are:
- Typically self-signed and ephemeral
- Not tied to persistent identity
- Generated per connection

## Best Practices

### For Application Developers

1. **Don't rely on privacy-restricted metrics** for core functionality
   ```javascript
   // Bad: Require audioLevel
   if (!stats.audioLevel) {
     throw new Error('Audio level required');
   }

   // Good: Handle undefined gracefully
   const level = stats.audioLevel ?? 0;
   ```

2. **Gracefully handle missing implementation details**
   ```javascript
   const decoder = stats.decoderImplementation || 'unknown';
   const hwAccel = stats.powerEfficientDecoder ?? false;
   ```

3. **Respect user privacy settings**
   - Don't attempt to circumvent privacy protections
   - Document what statistics your application uses
   - Explain why certain metrics may be unavailable

### For Implementers

1. **Enforce isolated stream restrictions** consistently

2. **Only expose hardware capabilities** when capturing

3. **Apply IP address filtering** according to browser policy

4. **Audit privacy implications** of new statistics members

## Testing Privacy Protections

### Test Isolated Streams

```javascript
async function testIsolatedStreamPrivacy() {
  // Create connection with remote track
  const pc = new RTCPeerConnection();

  // Assume remoteTrack is from another origin
  pc.addTrack(remoteTrack, remoteStream);

  const stats = await pc.getStats();

  stats.forEach(stat => {
    if (stat.type === 'inbound-rtp' && stat.kind === 'audio') {
      if (stat.audioLevel !== undefined) {
        console.error('Privacy violation: audioLevel exposed for isolated stream');
      } else {
        console.log('Privacy protection working: audioLevel hidden');
      }
    }
  });
}
```

### Test Hardware Capability Protection

```javascript
async function testHardwareCapabilityProtection() {
  const pc = new RTCPeerConnection();

  // Without getUserMedia (no capturing)
  let stats = await pc.getStats();

  let foundImplementation = false;
  stats.forEach(stat => {
    if ((stat.type === 'inbound-rtp' || stat.type === 'outbound-rtp') &&
        (stat.decoderImplementation || stat.encoderImplementation)) {
      foundImplementation = true;
    }
  });

  if (foundImplementation) {
    console.warn('Implementation details exposed without capturing');
  } else {
    console.log('Protection working: no implementation details without capture');
  }

  // With getUserMedia (capturing)
  const stream = await navigator.mediaDevices.getUserMedia({ video: true });
  pc.addTrack(stream.getVideoTracks()[0], stream);

  stats = await pc.getStats();

  stats.forEach(stat => {
    if (stat.type === 'outbound-rtp' && stat.encoderImplementation) {
      console.log('Implementation details available during capture');
    }
  });
}
```

## Security Considerations

### Fingerprinting Resistance

Statistics API is designed to resist fingerprinting, but combinations of data can still be identifying:

**High Risk:**
- Exact codec combinations
- Precise bandwidth measurements
- Detailed hardware capabilities
- Network topology information

**Mitigation:**
- Conditional exposure based on permissions
- Rounding/bucketing of values
- Aggregation over time

### Information Leakage

Even non-privacy-restricted stats can leak information:

**Packet Loss Patterns** - May reveal network topology
```javascript
// Be cautious logging detailed loss patterns
console.log(`Loss: ${stats.packetsLost}`); // OK
// Avoid detailed pattern analysis in untrusted contexts
```

**Timing Information** - Can be used for side-channel attacks
```javascript
// Timestamps are precise
// Consider rounding for public APIs
const roundedTime = Math.floor(stats.timestamp / 1000) * 1000;
```

**Connection Topology** - Reveals if TURN is used, network type
```javascript
// This reveals network infrastructure
const isRelayed = candidateStats.candidateType === 'relay';
```

## Regulatory Compliance

When using WebRTC Statistics API:

1. **GDPR Considerations**
   - Statistics may contain personal data (IP addresses)
   - Document what stats you collect and why
   - Provide appropriate privacy notices

2. **User Consent**
   - Statistics access typically doesn't require separate consent
   - But collection and storage might
   - Be transparent about analytics usage

3. **Data Minimization**
   - Only collect statistics you actually use
   - Aggregate when possible
   - Don't store raw stats indefinitely

## Summary

The WebRTC Statistics API balances:
- **Utility** - Providing metrics for debugging and optimization
- **Privacy** - Protecting sensitive information
- **Security** - Preventing fingerprinting and tracking

Key protections:
1. Isolated stream restrictions (audio levels)
2. Conditional hardware capability exposure
3. IP address filtering
4. No persistent identifiers in stats

Applications should gracefully handle missing statistics and respect user privacy.

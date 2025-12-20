# RTCCodecStats

Statistics for codecs currently being used by RTP streams.

## Dictionary Definition

```webidl
dictionary RTCCodecStats : RTCStats {
  required unsigned long payloadType;
  required DOMString mimeType;
  unsigned long clockRate;
  unsigned long channels;
  DOMString sdpFmtpLine;
};
```

## Members

### payloadType (required)
**Type:** unsigned long

The RTP payload type number for this codec, as specified in the SDP offer/answer. Valid range is 0-127.

Common static payload types (RFC 3551):
- 0: PCMU (G.711 μ-law)
- 8: PCMA (G.711 A-law)
- 9: G.722

Dynamic payload types (96-127) are negotiated per session for codecs like VP8, VP9, H.264, Opus, etc.

### mimeType (required)
**Type:** DOMString

The codec MIME type in the format `type/subtype`. Examples:

**Video:**
- `"video/VP8"`
- `"video/VP9"`
- `"video/H264"`
- `"video/AV1"`

**Audio:**
- `"audio/opus"`
- `"audio/PCMU"`
- `"audio/PCMA"`
- `"audio/G722"`
- `"audio/telephone-event"` (DTMF)

### clockRate
**Type:** unsigned long

The codec's clock rate in Hz (samples per second). Common values:

**Audio:**
- 8000 Hz - Narrowband (G.711, G.722)
- 16000 Hz - Wideband
- 48000 Hz - Fullband (Opus)

**Video:**
- 90000 Hz - Standard for most video codecs

### channels
**Type:** unsigned long

Number of audio channels. Applicable only for audio codecs.

- 1 - Mono
- 2 - Stereo
- More - Multichannel audio

For video codecs, this field is typically undefined.

### sdpFmtpLine
**Type:** DOMString

The SDP "a=fmtp" (format parameters) line for this codec, containing codec-specific parameters.

**H.264 Example:**
```
profile-level-id=42e01f;level-asymmetry-allowed=1;packetization-mode=1
```

**VP9 Example:**
```
profile-id=0
```

**Opus Example:**
```
minptime=10;useinbandfec=1;stereo=1;sprop-stereo=1
```

These parameters control codec behavior like:
- Profile and level
- Error correction (FEC)
- Packetization mode
- Bitrate limits
- Stereo/mono configuration

## Inheritance

Inherits from RTCStats, which provides:
- `timestamp` - DOMHighResTimeStamp when statistics were sampled
- `type` - RTCStatsType enumeration value ("codec")
- `id` - Unique identifier for this stats object

## Usage Examples

### Display Active Codecs

```javascript
function listActiveCodecs(statsReport) {
  const codecs = new Map();

  statsReport.forEach(stats => {
    if (stats.type === 'codec') {
      codecs.set(stats.id, {
        mimeType: stats.mimeType,
        payloadType: stats.payloadType,
        clockRate: stats.clockRate,
        channels: stats.channels
      });
    }
  });

  console.log('Active Codecs:');
  codecs.forEach((codec, id) => {
    const channelInfo = codec.channels ? ` (${codec.channels}ch)` : '';
    console.log(`  PT ${codec.payloadType}: ${codec.mimeType} @ ${codec.clockRate}Hz${channelInfo}`);
  });
}
```

### Find Codec for Stream

```javascript
if (rtpStats.codecId) {
  const codecStats = statsReport.get(rtpStats.codecId);

  console.log(`Stream using codec: ${codecStats.mimeType}`);
  console.log(`Payload type: ${codecStats.payloadType}`);

  if (codecStats.sdpFmtpLine) {
    console.log(`Parameters: ${codecStats.sdpFmtpLine}`);
  }
}
```

### Analyze Codec Capabilities

```javascript
function analyzeCodec(codecStats) {
  const info = {
    name: codecStats.mimeType,
    quality: 'Unknown'
  };

  // Video codec analysis
  if (codecStats.mimeType.startsWith('video/')) {
    if (codecStats.mimeType === 'video/AV1') {
      info.quality = 'Excellent (modern, efficient)';
    } else if (codecStats.mimeType === 'video/VP9') {
      info.quality = 'Very Good (modern)';
    } else if (codecStats.mimeType === 'video/H264') {
      info.quality = 'Good (widely compatible)';
    } else if (codecStats.mimeType === 'video/VP8') {
      info.quality = 'Fair (older)';
    }
  }

  // Audio codec analysis
  if (codecStats.mimeType.startsWith('audio/')) {
    if (codecStats.mimeType === 'audio/opus') {
      if (codecStats.clockRate === 48000) {
        info.quality = 'Excellent (fullband Opus)';
      } else {
        info.quality = 'Good (Opus)';
      }
    } else if (codecStats.mimeType === 'audio/G722') {
      info.quality = 'Good (wideband)';
    } else if (codecStats.mimeType === 'audio/PCMU' || codecStats.mimeType === 'audio/PCMA') {
      info.quality = 'Fair (narrowband)';
    }
  }

  return info;
}

const codecInfo = analyzeCodec(codecStats);
console.log(`Codec: ${codecInfo.name} - ${codecInfo.quality}`);
```

### Parse H.264 Profile

```javascript
function parseH264Profile(codecStats) {
  if (codecStats.mimeType !== 'video/H264' || !codecStats.sdpFmtpLine) {
    return null;
  }

  const match = codecStats.sdpFmtpLine.match(/profile-level-id=([0-9a-fA-F]{6})/);
  if (!match) return null;

  const profileLevelId = match[1];
  const profileIdc = parseInt(profileLevelId.substr(0, 2), 16);

  const profiles = {
    0x42: 'Baseline',
    0x4D: 'Main',
    0x58: 'Extended',
    0x64: 'High'
  };

  return profiles[profileIdc] || 'Unknown';
}

const h264Profile = parseH264Profile(codecStats);
console.log(`H.264 Profile: ${h264Profile}`);
```

### Check Opus FEC Support

```javascript
function hasOpusFec(codecStats) {
  if (codecStats.mimeType !== 'audio/opus' || !codecStats.sdpFmtpLine) {
    return false;
  }

  return codecStats.sdpFmtpLine.includes('useinbandfec=1');
}

if (hasOpusFec(codecStats)) {
  console.log('Opus in-band FEC enabled (better packet loss recovery)');
}
```

### Detect Codec Negotiation

```javascript
function detectCodecPreference(statsReport) {
  const videoCodecs = [];
  const audioCodecs = [];

  statsReport.forEach(stats => {
    if (stats.type === 'codec') {
      if (stats.mimeType.startsWith('video/')) {
        videoCodecs.push(stats.mimeType);
      } else if (stats.mimeType.startsWith('audio/')) {
        audioCodecs.push(stats.mimeType);
      }
    }
  });

  console.log('Negotiated codecs:');
  console.log(`  Video: ${videoCodecs.join(', ') || 'None'}`);
  console.log(`  Audio: ${audioCodecs.join(', ') || 'None'}`);
}
```

### Compare Inbound vs Outbound Codecs

```javascript
function compareCodecs(statsReport) {
  const inboundCodecs = new Set();
  const outboundCodecs = new Set();

  statsReport.forEach(stats => {
    if (stats.type === 'inbound-rtp' && stats.codecId) {
      const codec = statsReport.get(stats.codecId);
      inboundCodecs.add(codec.mimeType);
    }

    if (stats.type === 'outbound-rtp' && stats.codecId) {
      const codec = statsReport.get(stats.codecId);
      outboundCodecs.add(codec.mimeType);
    }
  });

  console.log('Receiving:', Array.from(inboundCodecs).join(', '));
  console.log('Sending:', Array.from(outboundCodecs).join(', '));

  if (!inboundCodecs.size && !outboundCodecs.size) {
    console.warn('No active codec streams');
  }
}
```

## Relationship to Other Stats

RTCCodecStats is referenced by RTP stream stats via the `codecId` field:

- **RTCInboundRtpStreamStats.codecId** → codec used for reception
- **RTCOutboundRtpStreamStats.codecId** → codec used for transmission
- **RTCRemoteInboundRtpStreamStats.codecId** → codec at remote receiver
- **RTCRemoteOutboundRtpStreamStats.codecId** → codec at remote sender

## Common Codec Combinations

### Modern WebRTC (Recommended)
- Video: VP9 or AV1
- Audio: Opus @ 48kHz

### Universal Compatibility
- Video: H.264 (Baseline or Main profile)
- Audio: Opus @ 48kHz

### Legacy/Interop
- Video: VP8 or H.264
- Audio: G.722 or PCMU/PCMA

## SDP fmtp Parameter Examples

### Opus (Audio)
```
minptime=10;useinbandfec=1;stereo=1;maxaveragebitrate=510000
```

### H.264 (Video)
```
level-asymmetry-allowed=1;packetization-mode=1;profile-level-id=42e01f
```

### VP9 (Video)
```
profile-id=0;max-fr=60;max-fs=12288
```

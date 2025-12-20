# RTCMediaSourceStats

Base dictionary for media source statistics. Represents statistics for media sources attached to MediaStreamTracks before encoding.

## Dictionary Definition

```webidl
dictionary RTCMediaSourceStats : RTCStats {
  required DOMString trackIdentifier;
  required DOMString kind;
};
```

## Members

### trackIdentifier (required)
**Type:** DOMString

The MediaStreamTrack ID of the track associated with this media source. Links the source statistics to the specific track being sent.

### kind (required)
**Type:** DOMString

The media type of the source. Must be either:
- `"audio"` - for audio sources
- `"video"` - for video sources

## Inheritance

Inherits from RTCStats, which provides:
- `timestamp` - DOMHighResTimeStamp when the statistics were sampled
- `type` - RTCStatsType enumeration value ("media-source")
- `id` - Unique identifier for this stats object

## Extended By

This base dictionary is extended by:
- **RTCAudioSourceStats** - adds audio-specific metrics (audio level, energy, echo cancellation)
- **RTCVideoSourceStats** - adds video-specific metrics (dimensions, frames, frame rate)

## Purpose

RTCMediaSourceStats captures information about the media before it enters the RTP encoding pipeline. This is useful for:

1. **Diagnosing source issues**: Distinguish between problems at the source vs. encoding/transmission
2. **Input validation**: Verify the source is producing expected media
3. **Performance baseline**: Measure quality before encoding impacts it

## Relationship to RTP Stats

Media source stats are referenced by RTCOutboundRtpStreamStats via the `mediaSourceId` field:

```
MediaStreamTrack → RTCMediaSourceStats → RTCOutboundRtpStreamStats → Network
```

This chain allows tracking media from capture through encoding to transmission:
- **RTCMediaSourceStats**: What the source produces
- **RTCOutboundRtpStreamStats**: What gets encoded and sent

## Usage

```javascript
stats.forEach(stat => {
  if (stat.type === 'media-source') {
    console.log(`Media source for track ${stat.trackIdentifier}`);
    console.log(`Type: ${stat.kind}`);

    // Check for audio or video specific stats
    if (stat.kind === 'audio') {
      // Cast to RTCAudioSourceStats
      console.log(`Audio level: ${stat.audioLevel}`);
    } else if (stat.kind === 'video') {
      // Cast to RTCVideoSourceStats
      console.log(`Resolution: ${stat.width}x${stat.height}`);
    }
  }
});
```

## Monitored Object Lifetime

A media source stats object exists as long as:
1. The MediaStreamTrack is attached to an RTCRtpSender
2. The sender is active

When the track is removed or the sender is stopped, the media source stats object will be deleted from subsequent getStats() results.

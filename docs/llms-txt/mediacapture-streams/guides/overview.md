# Overview and Introduction

The Media Capture and Streams specification defines JavaScript APIs enabling web applications to request and manage local media devices, particularly microphones and cameras. This W3C Candidate Recommendation (published October 9, 2025) provides mechanisms for capturing, controlling, and streaming audio/video content while maintaining strict privacy and security standards.

## Purpose

The specification builds on preliminary WHATWG work and represents the official standard for media access in modern browsers, with implementations across Chrome, Firefox, Safari, and Edge. It serves as the foundation for:

- WebRTC real-time communication
- Media recording applications
- Video/audio chat applications
- Photo and video capture
- Audio/video processing and effects

## Core Concepts

### MediaStream

A container grouping multiple media tracks synchronized for playback or recording. Streams can contain zero or more tracks and remain active while containing live tracks. Streams are used to:

- Group related audio and video tracks together
- Feed media to video/audio elements for playback
- Send media to WebRTC peer connections
- Provide input to media recorders

### MediaStreamTrack

Represents individual audio or video from a single source. Each track has properties including:

- `kind`: "audio" or "video"
- `id`: Unique identifier
- `label`: Human-readable source description
- `enabled`: Controls output (application-controlled)
- `muted`: Reflects source state (read-only)
- `readyState`: "live" or "ended"

Tracks transition between "live" and "ended" states during their lifecycle. Once ended, a track cannot be restarted.

### Source vs. Sink

**Sources** provide media content (cameras, microphones, screen capture). The specification focuses primarily on camera and microphone sources.

**Sinks** consume media content (video elements, WebRTC connections, media recorders). Tracks can feed multiple sinks simultaneously.

### Constraints, Capabilities, Settings

The three-part system for controlling media sources:

**Capabilities**: Describe what a source can produce (ranges and supported values)

```javascript
const capabilities = track.getCapabilities();
// { width: {min: 640, max: 1920}, height: {min: 480, max: 1080}, ... }
```

**Constraints**: Restrict acceptable values during device selection and runtime

```javascript
const constraints = {
  video: {
    width: { min: 1280, ideal: 1920 },
    height: { min: 720, ideal: 1080 }
  }
};
```

**Settings**: Reflect current actual values the source is producing

```javascript
const settings = track.getSettings();
// { width: 1920, height: 1080, frameRate: 30, ... }
```

## Architecture

The API follows a request-permission-configure-use pattern:

1. **Request**: Application calls `getUserMedia()` with desired constraints
2. **Permission**: User grants or denies access via browser UI
3. **Configure**: Browser selects best matching device and configuration
4. **Use**: Application receives MediaStream with configured tracks

```javascript
// Request
navigator.mediaDevices.getUserMedia({ video: true, audio: true })
  // User grants permission
  .then(stream => {
    // Configure and use
    const videoTrack = stream.getVideoTracks()[0];
    const settings = videoTrack.getSettings();
    document.querySelector('video').srcObject = stream;
  })
  .catch(error => {
    // User denied or error occurred
    console.error('Access denied:', error);
  });
```

## Key Design Principles

### Privacy First

- Explicit user consent required before accessing any device
- Device information exposure carefully controlled
- Physical indicators (camera lights) must accurately reflect capture state
- Permissions are origin-specific and persistent based on user configuration

### Constraint-Based Selection

Rather than requiring applications to enumerate and choose devices explicitly, the API uses constraints to describe requirements. The browser selects the best matching device automatically, improving:

- Privacy (less device fingerprinting)
- Usability (browser handles device selection UI)
- Portability (works across different device configurations)

### Extensibility

The specification provides extension points for:

- New media kinds beyond audio/video
- New constrainable properties
- New sources and sinks
- Integration with other specifications

Other specifications (like Screen Capture, WebRTC) build on this foundation.

## Relationship to Other Specs

**HTML5 Media Elements**: MediaStreams can be assigned to `<video>` and `<audio>` elements via the `srcObject` property.

**WebRTC**: Uses MediaStreamTracks to send/receive audio and video over peer connections.

**MediaStream Recording**: Records MediaStreams to files or data URLs.

**Screen Capture**: Extends getUserMedia pattern for screen/window/tab capture.

**Permissions API**: Integrates permission querying and management.

## Browser Implementation Status

Wide cross-browser implementation:

- **Desktop**: Chrome 53+, Firefox 36+, Safari 11+, Edge 12+
- **Mobile**: Chrome 141+, Firefox 143+, Safari iOS 11+, Samsung Internet 6.2+

The specification remains actively developed with the Web Real-Time Communications Working Group addressing emerging use cases and privacy concerns.

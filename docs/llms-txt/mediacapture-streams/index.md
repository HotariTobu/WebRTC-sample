# Media Capture and Streams

> W3C specification defining JavaScript APIs for accessing and managing local media devices (cameras and microphones). Provides MediaStream and MediaStreamTrack interfaces for capturing, controlling, and streaming audio/video content with strict privacy controls.

This documentation covers the official W3C Candidate Recommendation for Media Capture and Streams, the foundational API for accessing user media in web browsers. The specification is widely implemented across all modern browsers and serves as the basis for WebRTC, media recording, and real-time communication applications.

## Getting Started

- [Overview and Introduction](guides/overview.md): Core concepts, terminology, and how the API works
- [getUserMedia Guide](guides/getusermedia.md): Primary API for capturing local media with examples

## Core APIs

- [MediaStream Interface](api/mediastream.md): Container for synchronized media tracks
- [MediaStreamTrack Interface](api/mediastreamtrack.md): Individual audio or video tracks from sources
- [MediaDevices Interface](api/mediadevices.md): Entry point for accessing media devices
- [MediaDeviceInfo Interface](api/mediadeviceinfo.md): Information about available devices

## Working with Constraints

- [Constraints System](guides/constraints.md): Capabilities, constraints, and settings explained
- [Constrainable Properties](reference/properties.md): All video and audio properties with descriptions
- [Constraint Examples](guides/constraint-examples.md): Practical constraint patterns and usage

## Events and Lifecycle

- [Events Reference](reference/events.md): All events for MediaStream, MediaStreamTrack, and MediaDevices
- [Track Lifecycle](guides/track-lifecycle.md): Track states, muting, enabling, and ending tracks

## Advanced Topics

- [Device Enumeration](guides/device-enumeration.md): Listing and selecting specific devices
- [Error Handling](guides/error-handling.md): Common errors and how to handle them
- [Media Elements Integration](guides/media-elements.md): Using MediaStreams with video/audio elements

## Security and Privacy

- [Privacy Framework](reference/privacy.md): Permission model, device exposure, and privacy indicators
- [Permissions Integration](reference/permissions.md): Permissions API and Permissions Policy integration

## Optional

- [Browser Support](reference/browser-support.md): Implementation status across browsers
- [Full Specification](https://www.w3.org/TR/mediacapture-streams/): Official W3C specification document

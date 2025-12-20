# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository Purpose

This repository contains WebRTC sample applications. Each sample app is managed as a subdirectory in the project root.

## WebRTC Documentation

Reference documentation for WebRTC development is available in `docs/llms-txt/`:

- `webrtc/` - Core WebRTC concepts (peer connections, ICE candidates, configuration)
- `webrtc-api/` - RTCPeerConnection, RTCDataChannel, signaling patterns
- `mediacapture-streams/` - MediaStream, MediaStreamTrack, getUserMedia
- `webrtc-stats/` - Statistics API for monitoring connection quality

Start with `docs/llms-txt/webrtc/index.md` for an overview of all available documentation.

## Code Standards

**All file contents must be written in English** - this includes code comments, documentation, variable names, and any text within files.

## Maintaining CLAUDE.md

Update this file when:
- New sample apps are added (document build/run commands)
- New documentation is added to `docs/llms-txt/`
- Common patterns or architectural decisions emerge
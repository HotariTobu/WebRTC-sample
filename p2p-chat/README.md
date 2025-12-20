# P2P Chat

A peer-to-peer chat application with text messaging and video/audio calling using WebRTC.

## Features

- **Text Chat** - Real-time messaging via RTCDataChannel
- **Video/Audio Calling** - Camera and microphone sharing via MediaStream
- **Two Signaling Modes**:
  - WebSocket - Automatic peer discovery via signaling server
  - Manual - SDP copy/paste exchange (no server required)
- **Perfect Negotiation** - Collision-free connection establishment pattern

## Tech Stack

- Bun
- React + TypeScript
- Tailwind CSS + shadcn/ui
- WebRTC (RTCPeerConnection, RTCDataChannel, MediaStream)

## Getting Started

### Install Dependencies

```bash
bun install
```

### Start Signaling Server (WebSocket Mode)

```bash
bun run server
```

The signaling server runs on http://localhost:3001

### Start Development Server

```bash
bun run dev
```

The client runs on http://localhost:5173

### Build for Production

```bash
bun run build
```

## Usage

### WebSocket Mode

1. Start the signaling server: `bun run server`
2. Start the client: `bun run dev`
3. Open two browser tabs to http://localhost:5173
4. Click "Connect to Server" in both tabs
5. Enter the other peer's ID and click "Call Peer"

### Manual Mode

1. Start the client: `bun run dev`
2. Open two browser tabs to http://localhost:5173
3. Switch to "Manual" tab in the sidebar
4. In Tab A: Click "Create Offer", copy the generated SDP
5. In Tab B: Paste the SDP in "Remote SDP" and click "Apply Remote SDP"
6. In Tab B: Click "Create Answer", copy the generated SDP
7. In Tab A: Paste the answer SDP and click "Apply Remote SDP"

## Project Structure

```
p2p-chat/
├── server/
│   └── index.ts              # Bun WebSocket signaling server
├── src/
│   ├── types/
│   │   └── signaling.ts      # Type definitions
│   ├── hooks/
│   │   ├── useWebRTC.ts      # RTCPeerConnection management
│   │   ├── usePerfectNegotiation.ts
│   │   ├── useDataChannel.ts # Text messaging
│   │   ├── useMediaStream.ts # Video/audio
│   │   ├── useSignaling.ts   # WebSocket mode
│   │   └── useManualSignaling.ts
│   ├── contexts/
│   │   └── WebRTCContext.tsx # Global state
│   └── components/
│       ├── chat/             # Chat UI
│       ├── video/            # Video call UI
│       ├── signaling/        # Signaling controls
│       └── connection/       # Connection status
```

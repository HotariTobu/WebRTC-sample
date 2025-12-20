# p2p-chat-peerjs

WebRTC-based P2P chat application using PeerJS library.

## Commands

```bash
# Install dependencies
bun install

# Start development server (client)
bun run dev

# Start PeerServer (signaling server)
bun run dev:server

# Build for production
bun run build

# Run ESLint
bun run lint
```

## Running the App

1. Start the PeerServer: `bun run dev:server`
2. In another terminal, start the client: `bun run dev`
3. Open the app in two browser tabs/devices
4. Copy the Peer ID from one tab and connect from the other

**Note**: Vite proxies `/peerjs` to the PeerServer, so only one certificate is needed.

## Architecture

### Technology Stack

| Category | Library |
|----------|---------|
| WebRTC | PeerJS (browser-native, no polyfills) |
| State Management | Jotai |
| Form Handling | React Hook Form + Zod |
| Notifications | Sonner |
| Date Formatting | date-fns |
| UI | React 19, TypeScript, Vite, Tailwind CSS 4, shadcn/ui |

### Directory Structure

```
p2p-chat-peerjs/
├── server/
│   └── index.ts              # Bun PeerServer (signaling)
├── src/
│   ├── atoms/                # Jotai atoms
│   │   ├── connection.atoms.ts
│   │   ├── peer.atoms.ts
│   │   ├── media.atoms.ts
│   │   └── chat.atoms.ts
│   ├── hooks/                # Custom React hooks
│   │   ├── usePeerJS.ts      # Core PeerJS management
│   │   ├── useDataConnection.ts  # Chat data channel
│   │   ├── useMediaCall.ts   # Video/audio calls
│   │   ├── useMediaStream.ts # Camera/mic access
│   │   ├── useChat.ts
│   │   └── useNotifications.ts
│   ├── components/
│   │   ├── chat/             # Chat UI
│   │   ├── video/            # Video call UI
│   │   ├── connection/       # Connection panel
│   │   └── ui/               # shadcn/ui components
│   ├── schemas/              # Zod validation schemas
│   ├── config/               # PeerJS and media config
│   ├── types/                # TypeScript types
│   ├── utils/                # Logger and date utilities
│   └── lib/                  # Utility functions (cn)
└── package.json
```

### PeerJS Connection Flow

1. Client connects to PeerServer and receives a unique Peer ID
2. User shares their Peer ID with another user
3. Connecting user calls `peer.connect(remotePeerId)` for chat
4. For video, use `peer.call(remotePeerId, localStream)`
5. Receiving peer handles `peer.on('connection')` and `peer.on('call')`

### State Management (Jotai)

- `connection.atoms.ts` - Local/remote peer IDs, connection state
- `peer.atoms.ts` - Peer instance, DataConnection, MediaConnection
- `media.atoms.ts` - Local/remote streams, audio/video toggles
- `chat.atoms.ts` - Messages array with add/clear actions

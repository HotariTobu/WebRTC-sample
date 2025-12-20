/**
 * WebRTC Signaling Server
 * Uses Bun's native WebSocket support for peer-to-peer connection establishment
 */

import type { ServerWebSocket } from 'bun';

interface Peer {
  id: string;
  ws: ServerWebSocket<PeerData>;
}

interface PeerData {
  peerId: string;
}

type SignalingMessage =
  | { type: 'register'; peerId: string }
  | { type: 'video-offer'; target: string; sdp: RTCSessionDescriptionInit }
  | { type: 'video-answer'; target: string; sdp: RTCSessionDescriptionInit }
  | { type: 'new-ice-candidate'; target: string; candidate: RTCIceCandidateInit }
  | { type: 'hang-up'; target: string };

const peers = new Map<string, Peer>();

function broadcast(message: object, excludeId?: string) {
  const data = JSON.stringify(message);
  for (const [id, peer] of peers) {
    if (id !== excludeId) {
      peer.ws.send(data);
    }
  }
}

function sendToPeer(peerId: string, message: object) {
  const peer = peers.get(peerId);
  if (peer) {
    peer.ws.send(JSON.stringify(message));
    return true;
  }
  return false;
}

const server = Bun.serve<PeerData>({
  port: 3001,
  hostname: '0.0.0.0',

  fetch(req, server) {
    // Handle WebSocket upgrade
    const url = new URL(req.url);

    if (url.pathname === '/ws') {
      const success = server.upgrade(req, {
        data: { peerId: '' },
      });
      return success
        ? undefined
        : new Response('WebSocket upgrade failed', { status: 500 });
    }

    // Health check endpoint
    if (url.pathname === '/health') {
      return new Response(JSON.stringify({ status: 'ok', peers: peers.size }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // CORS preflight
    if (req.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        },
      });
    }

    return new Response('WebRTC Signaling Server', { status: 200 });
  },

  websocket: {
    open(ws) {
      console.log('Client connected');
    },

    message(ws, message) {
      try {
        const data = JSON.parse(message as string) as SignalingMessage;
        handleMessage(ws, data);
      } catch (err) {
        console.error('Failed to parse message:', err);
        ws.send(JSON.stringify({ type: 'error', message: 'Invalid message format' }));
      }
    },

    close(ws) {
      const peerId = ws.data.peerId;
      if (peerId) {
        console.log(`Peer ${peerId} disconnected`);
        peers.delete(peerId);
        broadcast({ type: 'user-left', peerId });
      }
    },

    drain(ws) {
      console.log('WebSocket backpressure relieved');
    },
  },
});

function handleMessage(ws: ServerWebSocket<PeerData>, msg: SignalingMessage) {
  switch (msg.type) {
    case 'register': {
      const peerId = msg.peerId;

      // Check if peer ID is already taken
      if (peers.has(peerId)) {
        ws.send(JSON.stringify({ type: 'error', message: 'Peer ID already in use' }));
        return;
      }

      // Register the peer
      ws.data.peerId = peerId;
      peers.set(peerId, { id: peerId, ws });

      // Send registration confirmation with list of other peers
      const otherPeers = Array.from(peers.keys()).filter((id) => id !== peerId);
      ws.send(JSON.stringify({ type: 'registered', peerId, peers: otherPeers }));

      // Notify other peers
      broadcast({ type: 'user-joined', peerId }, peerId);
      console.log(`Peer ${peerId} registered. Total peers: ${peers.size}`);
      break;
    }

    case 'video-offer':
    case 'video-answer':
    case 'new-ice-candidate':
    case 'hang-up': {
      const from = ws.data.peerId;
      if (!from) {
        ws.send(JSON.stringify({ type: 'error', message: 'Not registered' }));
        return;
      }

      const success = sendToPeer(msg.target, { ...msg, from });
      if (!success) {
        ws.send(JSON.stringify({ type: 'error', message: `Peer ${msg.target} not found` }));
      }
      break;
    }

    default:
      ws.send(JSON.stringify({ type: 'error', message: 'Unknown message type' }));
  }
}

console.log(`Signaling server running on http://localhost:${server.port}`);
console.log(`WebSocket endpoint: ws://localhost:${server.port}/ws`);

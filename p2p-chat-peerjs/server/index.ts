import { PeerServer } from 'peer';

const PORT = 9000;
const PATH = '/peerjs';

const server = PeerServer({
  port: PORT,
  path: PATH,
  allow_discovery: true,
});

server.on('connection', (client) => {
  console.log(`[PeerServer] Client connected: ${client.getId()}`);
});

server.on('disconnect', (client) => {
  console.log(`[PeerServer] Client disconnected: ${client.getId()}`);
});

console.log(`[PeerServer] Running on port ${PORT}${PATH}`);

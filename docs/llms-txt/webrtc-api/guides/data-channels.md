# Using WebRTC Data Channels

WebRTC data channels enable secure, bidirectional exchange of arbitrary data between browsers without requiring a server intermediary. This guide covers how to create and use `RTCDataChannel` effectively.

## Overview

Data channels provide:
- **Peer-to-peer data transfer** - Direct browser-to-browser communication
- **Automatic encryption** - All data uses DTLS (Datagram Transport Layer Security)
- **Multiple channels** - Up to 65,534 channels per connection
- **Flexible ordering** - Ordered or unordered delivery
- **Reliability options** - Reliable or unreliable (like UDP) transmission

## Security

All data transmitted on an `RTCDataChannel` is automatically encrypted using **DTLS** (based on TLS):
- Encryption level equals HTTPS connections
- No configuration needed - automatic
- Data never passes through web/application servers in peer-to-peer mode
- Reduces interception opportunities

## Creating a Data Channel

### Method 1: Automatic Negotiation (Recommended)

WebRTC handles negotiation automatically. This is the simplest approach:

```javascript
const pc = new RTCPeerConnection(config);

// Create data channel
const dataChannel = pc.createDataChannel('MyApp Channel');

// Wait for channel to open
dataChannel.addEventListener('open', (event) => {
  console.log('Data channel is open');
  dataChannel.send('Hello!');
});

dataChannel.addEventListener('message', (event) => {
  console.log('Received:', event.data);
});

dataChannel.addEventListener('close', () => {
  console.log('Data channel closed');
});
```

**Key points:**
- `RTCDataChannel` is returned immediately
- Listen for `open` event before sending data
- WebRTC handles all negotiation via signaling

### Method 2: Manual Negotiation

For custom control over the negotiation process:

```javascript
// Local peer
const dataChannel = pc.createDataChannel('MyApp Channel', {
  negotiated: true,
  id: 0  // Must use same ID on both sides
});

dataChannel.addEventListener('open', (event) => {
  console.log('Manually negotiated channel open');
});

// You must implement custom negotiation logic
requestRemoteChannel(dataChannel.id);
```

```javascript
// Remote peer (must create with same ID)
const dataChannel = pc.createDataChannel('MyApp Channel', {
  negotiated: true,
  id: 0  // Same ID as local peer
});

dataChannel.addEventListener('open', (event) => {
  console.log('Channel opened on remote side');
});
```

**When to use:**
- Need precise control over channel IDs
- Want to avoid SDP renegotiation
- Building custom signaling protocols

## Data Channel Configuration

### Options

```javascript
const channel = pc.createDataChannel('chat', {
  ordered: false,           // Allow out-of-order delivery
  maxPacketLifeTime: 3000,  // Max time in ms to transmit
  maxRetransmits: 3,        // Max retransmit attempts
  protocol: 'custom-protocol',  // Application-defined protocol
  negotiated: false,        // Let WebRTC negotiate
  id: undefined             // Auto-assign ID
});
```

### Configuration Trade-offs

| Configuration | Use Case | Pros | Cons |
|---------------|----------|------|------|
| `ordered: true` (default) | Chat, file transfer | Guaranteed order | Higher latency |
| `ordered: false` | Gaming, live data | Lower latency | Must handle ordering |
| Reliable (no max settings) | File transfer | No data loss | Variable latency |
| Unreliable (set max values) | Gaming, streaming | Predictable latency | Possible data loss |

## Sending Data

### Text Messages

```javascript
// Simple text
dataChannel.send('Hello, world!');

// JSON data
const message = {
  type: 'chat',
  text: 'Hello!',
  timestamp: Date.now()
};
dataChannel.send(JSON.stringify(message));
```

### Binary Data

```javascript
// ArrayBuffer
const buffer = new ArrayBuffer(8);
const view = new Uint32Array(buffer);
view[0] = 42;
dataChannel.send(buffer);

// Blob
const blob = new Blob(['Hello'], { type: 'text/plain' });
dataChannel.send(blob);

// TypedArray
const data = new Uint8Array([1, 2, 3, 4, 5]);
dataChannel.send(data);
```

### Receiving Data

```javascript
// Set binary type
dataChannel.binaryType = 'arraybuffer'; // or 'blob'

dataChannel.addEventListener('message', (event) => {
  if (typeof event.data === 'string') {
    console.log('Text message:', event.data);
  } else if (event.data instanceof ArrayBuffer) {
    console.log('Binary data (ArrayBuffer):', event.data.byteLength, 'bytes');
  } else if (event.data instanceof Blob) {
    console.log('Binary data (Blob):', event.data.size, 'bytes');
  }
});
```

## Message Size Limits

### Best Practices

- **Keep messages moderately small** - Most browsers support at least 256 KB
- **Default maximum**: 64 KB (if `max-message-size` SDP attribute not specified)
- **Large messages cause head-of-line blocking** on other channels without message interleaving

### Handling Large Data

Split large data into chunks:

```javascript
function sendLargeData(dataChannel, data) {
  const CHUNK_SIZE = 16384; // 16 KB chunks
  const totalChunks = Math.ceil(data.byteLength / CHUNK_SIZE);

  for (let i = 0; i < totalChunks; i++) {
    const start = i * CHUNK_SIZE;
    const end = Math.min(start + CHUNK_SIZE, data.byteLength);
    const chunk = data.slice(start, end);

    // Send metadata with first chunk
    if (i === 0) {
      dataChannel.send(JSON.stringify({
        type: 'start',
        totalSize: data.byteLength,
        totalChunks: totalChunks
      }));
    }

    dataChannel.send(chunk);

    // Send completion message with last chunk
    if (i === totalChunks - 1) {
      dataChannel.send(JSON.stringify({ type: 'end' }));
    }
  }
}
```

Receive and reassemble:

```javascript
let receivedChunks = [];
let expectedSize = 0;

dataChannel.addEventListener('message', (event) => {
  if (typeof event.data === 'string') {
    const msg = JSON.parse(event.data);

    if (msg.type === 'start') {
      receivedChunks = [];
      expectedSize = msg.totalSize;
    } else if (msg.type === 'end') {
      // Combine all chunks
      const combined = new Uint8Array(expectedSize);
      let offset = 0;

      receivedChunks.forEach(chunk => {
        combined.set(new Uint8Array(chunk), offset);
        offset += chunk.byteLength;
      });

      console.log('Received complete data:', combined);
      receivedChunks = [];
    }
  } else {
    // Binary chunk
    receivedChunks.push(event.data);
  }
});
```

## Buffering and Flow Control

### Monitoring Buffer

```javascript
// Check buffered amount
console.log('Buffered:', dataChannel.bufferedAmount, 'bytes');

// Set low threshold
dataChannel.bufferedAmountLowThreshold = 65536; // 64 KB

dataChannel.addEventListener('bufferedamountlow', () => {
  console.log('Buffer is low, safe to send more data');
  sendMoreData();
});
```

### Flow Control Implementation

```javascript
function sendWithFlowControl(dataChannel, data) {
  const MAX_BUFFER = 1024 * 1024; // 1 MB max buffer

  if (dataChannel.bufferedAmount > MAX_BUFFER) {
    // Wait for buffer to drain
    const checkBuffer = setInterval(() => {
      if (dataChannel.bufferedAmount <= MAX_BUFFER / 2) {
        clearInterval(checkBuffer);
        dataChannel.send(data);
      }
    }, 100);
  } else {
    dataChannel.send(data);
  }
}
```

Better approach with events:

```javascript
class FlowControlledSender {
  constructor(dataChannel, maxBuffer = 1024 * 1024) {
    this.dc = dataChannel;
    this.maxBuffer = maxBuffer;
    this.queue = [];

    this.dc.bufferedAmountLowThreshold = maxBuffer / 2;
    this.dc.addEventListener('bufferedamountlow', () => this.flush());
  }

  send(data) {
    if (this.dc.bufferedAmount < this.maxBuffer) {
      this.dc.send(data);
    } else {
      this.queue.push(data);
    }
  }

  flush() {
    while (this.queue.length > 0 && this.dc.bufferedAmount < this.maxBuffer) {
      this.dc.send(this.queue.shift());
    }
  }
}

// Usage
const sender = new FlowControlledSender(dataChannel);
sender.send('Message 1');
sender.send('Message 2');
```

## Multiple Data Channels

Create multiple channels for different purposes:

```javascript
// Create channels for different data types
const chatChannel = pc.createDataChannel('chat');
const fileChannel = pc.createDataChannel('file-transfer', {
  ordered: true
});
const gameChannel = pc.createDataChannel('game-state', {
  ordered: false,
  maxRetransmits: 0
});

// Handle each channel separately
chatChannel.addEventListener('message', handleChatMessage);
fileChannel.addEventListener('message', handleFileTransfer);
gameChannel.addEventListener('message', handleGameState);
```

Receive channels on remote side:

```javascript
pc.addEventListener('datachannel', (event) => {
  const channel = event.channel;

  console.log('Received channel:', channel.label);

  switch (channel.label) {
    case 'chat':
      channel.addEventListener('message', handleChatMessage);
      break;
    case 'file-transfer':
      channel.addEventListener('message', handleFileTransfer);
      break;
    case 'game-state':
      channel.addEventListener('message', handleGameState);
      break;
  }
});
```

## Complete Example: File Transfer

```javascript
class FileTransfer {
  constructor(peerConnection) {
    this.pc = peerConnection;
    this.channel = null;
    this.receivedChunks = [];
    this.receivedSize = 0;
    this.expectedSize = 0;
    this.fileName = '';
  }

  sendFile(file) {
    this.channel = this.pc.createDataChannel('file-transfer');

    this.channel.addEventListener('open', () => {
      const CHUNK_SIZE = 16384;
      let offset = 0;

      // Send file metadata
      this.channel.send(JSON.stringify({
        type: 'metadata',
        name: file.name,
        size: file.size,
        mimeType: file.type
      }));

      // Read and send file in chunks
      const readSlice = (offset) => {
        const slice = file.slice(offset, offset + CHUNK_SIZE);
        const reader = new FileReader();

        reader.onload = (event) => {
          this.channel.send(event.target.result);
          offset += event.target.result.byteLength;

          if (offset < file.size) {
            readSlice(offset);
          } else {
            this.channel.send(JSON.stringify({ type: 'end' }));
            console.log('File sent completely');
          }
        };

        reader.readAsArrayBuffer(slice);
      };

      readSlice(0);
    });
  }

  receiveFile(onComplete) {
    this.pc.addEventListener('datachannel', (event) => {
      if (event.channel.label !== 'file-transfer') return;

      this.channel = event.channel;

      this.channel.addEventListener('message', (event) => {
        if (typeof event.data === 'string') {
          const msg = JSON.parse(event.data);

          if (msg.type === 'metadata') {
            this.fileName = msg.name;
            this.expectedSize = msg.size;
            this.receivedSize = 0;
            this.receivedChunks = [];
            console.log(`Receiving file: ${msg.name} (${msg.size} bytes)`);
          } else if (msg.type === 'end') {
            // Combine chunks into blob
            const blob = new Blob(this.receivedChunks, { type: 'application/octet-stream' });
            console.log('File received completely');

            if (onComplete) {
              onComplete(blob, this.fileName);
            }
          }
        } else {
          // Binary chunk
          this.receivedChunks.push(event.data);
          this.receivedSize += event.data.byteLength;

          const progress = (this.receivedSize / this.expectedSize) * 100;
          console.log(`Progress: ${progress.toFixed(1)}%`);
        }
      });
    });
  }
}

// Usage - Sender
const fileTransfer = new FileTransfer(pc);
const fileInput = document.querySelector('#file-input');

fileInput.addEventListener('change', (event) => {
  const file = event.target.files[0];
  fileTransfer.sendFile(file);
});

// Usage - Receiver
const receiver = new FileTransfer(pc);
receiver.receiveFile((blob, fileName) => {
  // Download file
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
});
```

## Error Handling

```javascript
dataChannel.addEventListener('error', (error) => {
  console.error('Data channel error:', error);
});

dataChannel.addEventListener('close', () => {
  console.log('Data channel closed');
  // Clean up resources
});

// Monitor state
dataChannel.addEventListener('open', () => {
  console.log('Ready state:', dataChannel.readyState);
});
```

## State Management

```javascript
function checkChannelState(channel) {
  switch (channel.readyState) {
    case 'connecting':
      console.log('Channel is connecting...');
      break;
    case 'open':
      console.log('Channel is open and ready');
      break;
    case 'closing':
      console.log('Channel is closing...');
      break;
    case 'closed':
      console.log('Channel is closed');
      break;
  }
}
```

## Best Practices

1. **Wait for `open` event** before sending data
2. **Monitor `bufferedAmount`** to avoid overwhelming the buffer
3. **Use `bufferedamountlow` event** for flow control
4. **Split large messages** into smaller chunks
5. **Set appropriate `binaryType`** based on your needs
6. **Handle `error` and `close` events** gracefully
7. **Use multiple channels** for different data types
8. **Choose ordering/reliability** based on use case
9. **Implement message framing** for complex protocols
10. **Test with poor network conditions** to ensure robustness

## Common Use Cases

### Real-time Gaming

```javascript
const gameChannel = pc.createDataChannel('game', {
  ordered: false,        // Out-of-order is fine
  maxRetransmits: 0     // Don't retransmit old positions
});

// Send game state frequently
setInterval(() => {
  const state = {
    position: { x: player.x, y: player.y },
    timestamp: Date.now()
  };
  gameChannel.send(JSON.stringify(state));
}, 50); // 20 updates per second
```

### Chat Application

```javascript
const chatChannel = pc.createDataChannel('chat', {
  ordered: true  // Messages must arrive in order
});

chatChannel.send(JSON.stringify({
  user: 'Alice',
  message: 'Hello!',
  timestamp: Date.now()
}));
```

### Screen Sharing Data

```javascript
const metadataChannel = pc.createDataChannel('screen-metadata', {
  ordered: false,
  maxPacketLifeTime: 1000  // 1 second max
});

// Send cursor position, annotations, etc.
metadataChannel.send(JSON.stringify({
  type: 'cursor',
  x: mouseX,
  y: mouseY
}));
```

## Comparison with WebSocket

| Feature | RTCDataChannel | WebSocket |
|---------|----------------|-----------|
| Connection | Peer-to-peer | Client-server |
| Latency | Lower (direct) | Higher (via server) |
| Encryption | DTLS (automatic) | TLS (if WSS) |
| Reliability | Configurable | Always reliable |
| Ordering | Configurable | Always ordered |
| Setup | Requires signaling | Direct connection |
| Firewall traversal | STUN/TURN needed | Usually easier |

## Related Resources

- [RTCDataChannel API Reference](../api/rtcdatachannel.md)
- [RTCPeerConnection API Reference](../api/rtcpeerconnection.md)
- [Perfect Negotiation Pattern](perfect-negotiation.md)

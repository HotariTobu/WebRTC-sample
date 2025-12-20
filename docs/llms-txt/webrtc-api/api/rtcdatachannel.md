# RTCDataChannel API Reference

## Overview

The `RTCDataChannel` interface represents a network channel for bidirectional peer-to-peer data transfer. Each data channel is associated with an `RTCPeerConnection`, and a connection can have up to 65,534 data channels.

**Browser Support:** Baseline widely available since January 2020

## Creation

Data channels are created via `RTCPeerConnection`:

```javascript
const channel = pc.createDataChannel(label, options);
```

Or received from remote peer:

```javascript
pc.ondatachannel = (event) => {
  const channel = event.channel;
};
```

## Instance Properties

### Configuration Properties (Read-Only)

| Property | Type | Description |
|----------|------|-------------|
| `label` | string | Descriptive name for the data channel |
| `id` | number | Unique identifier (0-65,534) |
| `ordered` | boolean | Guarantees in-order delivery (default: `true`) |
| `maxPacketLifeTime` | number \| null | Max milliseconds to transmit a message |
| `maxRetransmits` | number \| null | Max retransmit attempts |
| `protocol` | string | Subprotocol name, or empty string |
| `negotiated` | boolean | Whether manually negotiated (`true`) or by WebRTC (`false`) |

### State Properties

| Property | Type | Description |
|----------|------|-------------|
| `readyState` | string (read-only) | Connection state: `connecting`, `open`, `closing`, `closed` |
| `bufferedAmount` | number (read-only) | Bytes of data queued to be sent |
| `bufferedAmountLowThreshold` | number | Threshold for `bufferedamountlow` event (default: 0) |

### Data Handling

| Property | Type | Description |
|----------|------|-------------|
| `binaryType` | string | Type of binary data: `arraybuffer` (default) or `blob` |

## Methods

### send()

Sends data to the remote peer:

```javascript
channel.send(data);
```

**Parameters:**
- `data`: String, Blob, ArrayBuffer, ArrayBufferView, or TypedArray

**Examples:**

```javascript
// Send text
channel.send('Hello, world!');

// Send JSON
channel.send(JSON.stringify({ type: 'message', text: 'Hello' }));

// Send binary (ArrayBuffer)
const buffer = new ArrayBuffer(8);
channel.send(buffer);

// Send typed array
const uint8 = new Uint8Array([1, 2, 3, 4]);
channel.send(uint8);

// Send Blob
const blob = new Blob(['Hello'], { type: 'text/plain' });
channel.send(blob);
```

**Errors:**
- Throws `InvalidStateError` if channel is not open
- Throws `TypeError` if data size exceeds maximum

### close()

Closes the data channel:

```javascript
channel.close();
```

**Note:** Either peer can call this method to initiate closure.

## Events

### open

Fired when the channel is opened or reopened:

```javascript
channel.addEventListener('open', (event) => {
  console.log('Data channel is open');
  channel.send('Hello!');
});

// Or using property
channel.onopen = (event) => {
  console.log('Channel opened');
};
```

### message

Fired when a message is received:

```javascript
channel.addEventListener('message', (event) => {
  if (typeof event.data === 'string') {
    console.log('Text message:', event.data);
  } else {
    console.log('Binary message:', event.data);
  }
});

channel.onmessage = (event) => {
  console.log('Received:', event.data);
};
```

### close

Fired when the channel closes:

```javascript
channel.addEventListener('close', () => {
  console.log('Data channel closed');
});

channel.onclose = () => {
  console.log('Channel closed');
};
```

### closing

Fired when the channel is about to close:

```javascript
channel.addEventListener('closing', () => {
  console.log('Data channel is closing');
});

channel.onclosing = () => {
  console.log('Channel closing');
};
```

### error

Fired when an error occurs:

```javascript
channel.addEventListener('error', (error) => {
  console.error('Data channel error:', error);
});

channel.onerror = (error) => {
  console.error('Error:', error);
};
```

### bufferedamountlow

Fired when buffered data amount falls below threshold:

```javascript
channel.bufferedAmountLowThreshold = 65536; // 64 KB

channel.addEventListener('bufferedamountlow', () => {
  console.log('Buffer is low, send more data');
  sendMoreData();
});

channel.onbufferedamountlow = () => {
  console.log('Ready for more data');
};
```

## Usage Patterns

### Basic Text Communication

```javascript
// Create channel
const channel = pc.createDataChannel('chat');

// Wait for open
channel.onopen = () => {
  channel.send('Hello!');
};

// Receive messages
channel.onmessage = (event) => {
  console.log('Received:', event.data);
};

// Handle errors
channel.onerror = (error) => {
  console.error('Error:', error);
};

// Handle close
channel.onclose = () => {
  console.log('Channel closed');
};
```

### Binary Data Transfer

```javascript
// Set binary type
channel.binaryType = 'arraybuffer';

// Send binary data
const data = new Uint8Array([1, 2, 3, 4, 5]);
channel.send(data);

// Receive binary data
channel.onmessage = (event) => {
  if (event.data instanceof ArrayBuffer) {
    const view = new Uint8Array(event.data);
    console.log('Received binary:', view);
  }
};
```

### Flow Control with Buffering

```javascript
function sendWithFlowControl(channel, data) {
  const MAX_BUFFER = 1024 * 1024; // 1 MB

  // Check buffer before sending
  if (channel.bufferedAmount > MAX_BUFFER) {
    console.warn('Buffer full, waiting...');
    return false;
  }

  channel.send(data);
  return true;
}

// Use bufferedamountlow event
channel.bufferedAmountLowThreshold = 512 * 1024; // 512 KB

channel.onbufferedamountlow = () => {
  console.log('Buffer low, can send more');
  sendQueuedData();
};
```

### Reliable vs. Unreliable Channels

```javascript
// Reliable channel (default) - for file transfer, chat
const reliableChannel = pc.createDataChannel('file-transfer', {
  ordered: true
  // No maxPacketLifeTime or maxRetransmits set
});

// Unreliable channel - for gaming, live data
const unreliableChannel = pc.createDataChannel('game-state', {
  ordered: false,
  maxRetransmits: 0  // Don't retransmit
});

// Time-limited channel - for real-time data with timeout
const timeLimitedChannel = pc.createDataChannel('sensor-data', {
  ordered: false,
  maxPacketLifeTime: 1000  // 1 second max
});
```

### Multiple Channels

```javascript
// Create channels for different purposes
const chatChannel = pc.createDataChannel('chat', {
  ordered: true
});

const fileChannel = pc.createDataChannel('files', {
  ordered: true
});

const gameChannel = pc.createDataChannel('game', {
  ordered: false,
  maxRetransmits: 0
});

// Receive channels on remote peer
pc.ondatachannel = (event) => {
  const channel = event.channel;

  switch (channel.label) {
    case 'chat':
      setupChatChannel(channel);
      break;
    case 'files':
      setupFileChannel(channel);
      break;
    case 'game':
      setupGameChannel(channel);
      break;
  }
};
```

### Manual Negotiation

```javascript
// Local peer
const channel = pc.createDataChannel('manual-channel', {
  negotiated: true,
  id: 0  // Must use same ID on both sides
});

channel.onopen = () => {
  console.log('Manually negotiated channel open');
};

// Remote peer (must create with same ID)
const channel = pc.createDataChannel('manual-channel', {
  negotiated: true,
  id: 0  // Same ID as local peer
});
```

## Complete Example: File Transfer

```javascript
class FileTransfer {
  constructor(channel) {
    this.channel = channel;
    this.CHUNK_SIZE = 16384; // 16 KB
  }

  async sendFile(file) {
    return new Promise((resolve, reject) => {
      let offset = 0;

      // Send metadata
      this.channel.send(JSON.stringify({
        type: 'metadata',
        name: file.name,
        size: file.size,
        mimeType: file.type
      }));

      const readSlice = () => {
        const slice = file.slice(offset, offset + this.CHUNK_SIZE);
        const reader = new FileReader();

        reader.onload = (event) => {
          this.channel.send(event.target.result);
          offset += event.target.result.byteLength;

          if (offset < file.size) {
            // Check buffer before continuing
            if (this.channel.bufferedAmount < 1024 * 1024) {
              readSlice();
            } else {
              // Wait for buffer to drain
              this.channel.onbufferedamountlow = () => {
                this.channel.onbufferedamountlow = null;
                readSlice();
              };
            }
          } else {
            this.channel.send(JSON.stringify({ type: 'end' }));
            resolve();
          }
        };

        reader.onerror = reject;
        reader.readAsArrayBuffer(slice);
      };

      readSlice();
    });
  }

  receiveFile(onProgress, onComplete) {
    const chunks = [];
    let metadata = null;
    let receivedSize = 0;

    this.channel.onmessage = (event) => {
      if (typeof event.data === 'string') {
        const msg = JSON.parse(event.data);

        if (msg.type === 'metadata') {
          metadata = msg;
          console.log(`Receiving: ${msg.name} (${msg.size} bytes)`);
        } else if (msg.type === 'end') {
          const blob = new Blob(chunks, { type: metadata.mimeType });
          onComplete(blob, metadata.name);
        }
      } else {
        chunks.push(event.data);
        receivedSize += event.data.byteLength;

        if (metadata && onProgress) {
          onProgress(receivedSize, metadata.size);
        }
      }
    };
  }
}

// Usage - Sender
const channel = pc.createDataChannel('file-transfer');
const transfer = new FileTransfer(channel);

channel.onopen = async () => {
  const file = document.querySelector('#file-input').files[0];
  await transfer.sendFile(file);
  console.log('File sent successfully');
};

// Usage - Receiver
pc.ondatachannel = (event) => {
  if (event.channel.label === 'file-transfer') {
    const transfer = new FileTransfer(event.channel);

    transfer.receiveFile(
      (received, total) => {
        console.log(`Progress: ${(received/total*100).toFixed(1)}%`);
      },
      (blob, filename) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
      }
    );
  }
};
```

## State Diagram

```
[Created]
    |
    v
[Connecting] ---> [Open] <---> [Can send/receive data]
                    |
                    v
                [Closing]
                    |
                    v
                [Closed]
```

## Best Practices

1. **Always wait for `open` event** before sending data
2. **Monitor `bufferedAmount`** to prevent overwhelming the buffer
3. **Use `bufferedamountlow` event** for efficient flow control
4. **Set appropriate `binaryType`** based on your data handling needs
5. **Split large messages** into smaller chunks
6. **Handle `error` and `close` events** gracefully
7. **Choose ordering/reliability** based on your use case
8. **Use multiple channels** for different data types
9. **Implement message framing** for structured protocols
10. **Test with network throttling** to verify buffer handling

## Performance Tips

- **Chunk size**: 16 KB is optimal for most use cases
- **Buffer threshold**: Set to 50% of max buffer size
- **Binary format**: `arraybuffer` is more efficient than `blob`
- **Multiple channels**: Prevents head-of-line blocking
- **Unordered delivery**: Lower latency for time-sensitive data
- **Limited retransmits**: Better for real-time applications

## Common Use Cases

### Chat Application
```javascript
const chat = pc.createDataChannel('chat', { ordered: true });
```

### File Transfer
```javascript
const files = pc.createDataChannel('files', { ordered: true });
```

### Gaming
```javascript
const game = pc.createDataChannel('game', {
  ordered: false,
  maxRetransmits: 0
});
```

### Sensor Data
```javascript
const sensors = pc.createDataChannel('sensors', {
  ordered: false,
  maxPacketLifeTime: 1000
});
```

### Screen Sharing Metadata
```javascript
const metadata = pc.createDataChannel('screen-metadata', {
  ordered: false,
  maxPacketLifeTime: 500
});
```

## Related Resources

- [Using Data Channels Guide](../guides/data-channels.md)
- [RTCPeerConnection](rtcpeerconnection.md)
- [Perfect Negotiation Pattern](../guides/perfect-negotiation.md)

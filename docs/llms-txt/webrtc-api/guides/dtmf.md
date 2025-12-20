# Using DTMF with WebRTC

DTMF (Dual-Tone Multi-Frequency) signaling allows WebRTC applications to send telephone tone signals, enabling integration with legacy telephone systems and IVR (Interactive Voice Response) systems.

## Overview

DTMF tones are the sounds you hear when pressing keys on a telephone keypad. In WebRTC, you can generate these tones programmatically using the `RTCDTMFSender` interface.

## Creating a DTMF Sender

```javascript
const pc = new RTCPeerConnection(config);

// Add audio track
const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
const audioTrack = stream.getAudioTracks()[0];
const sender = pc.addTrack(audioTrack, stream);

// Get DTMF sender
const dtmfSender = sender.dtmf;

if (dtmfSender) {
  console.log('DTMF is supported');
} else {
  console.log('DTMF is not supported for this track');
}
```

## Sending DTMF Tones

```javascript
// Send a sequence of tones
// Valid characters: 0-9, A-D, #, *
dtmfSender.insertDTMF('1234', 500, 100);
// Arguments: tones, duration (ms), inter-tone gap (ms)

// Example: Navigating an IVR menu
function callAndNavigateIVR() {
  // Wait for connection
  pc.oniceconnectionstatechange = () => {
    if (pc.iceConnectionState === 'connected') {
      // Wait for answer, then send extension
      setTimeout(() => {
        dtmfSender.insertDTMF('1234#');
      }, 3000);
    }
  };
}
```

## Monitoring DTMF Playback

```javascript
dtmfSender.addEventListener('tonechange', (event) => {
  console.log('Playing tone:', event.tone);

  if (event.tone === '') {
    console.log('All tones have been sent');
  }
});
```

## DTMF Properties

```javascript
// Check if tones are being sent
console.log('Can insert DTMF:', dtmfSender.canInsertDTMF);

// Get remaining tones in buffer
console.log('Tones in buffer:', dtmfSender.toneBuffer);

// Default duration and gap
const duration = 100; // ms
const gap = 70; // ms
```

## Use Cases

### Dialing Extensions

```javascript
function dialExtension(extension) {
  // Wait a few seconds for IVR to answer
  setTimeout(() => {
    dtmfSender.insertDTMF(extension + '#');
  }, 3000);
}
```

### Entering PIN Codes

```javascript
function enterPIN(pin) {
  dtmfSender.insertDTMF(pin + '#', 200, 100);
}
```

## Best Practices

1. **Check support** - Not all connections support DTMF
2. **Wait for connection** - Ensure connection is established before sending
3. **Use appropriate timing** - Standard duration is 100ms, gap is 70ms
4. **Handle errors** - Connection may fail while sending tones
5. **Test with IVR systems** - Different systems may have different timing requirements

## Related Resources

- [RTCDTMFSender API](https://developer.mozilla.org/en-US/docs/Web/API/RTCDTMFSender)
- [RTCDTMFToneChangeEvent API](https://developer.mozilla.org/en-US/docs/Web/API/RTCDTMFToneChangeEvent)

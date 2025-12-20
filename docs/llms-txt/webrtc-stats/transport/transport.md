# RTCTransportStats

Statistics for the transport layer, covering DTLS and ICE state, selected candidate pair, and transport-level packet/byte counts.

## Dictionary Definition

```webidl
dictionary RTCTransportStats : RTCStats {
  unsigned long long packetsSent;
  unsigned long long packetsReceived;
  unsigned long long bytesSent;
  unsigned long long bytesReceived;
  RTCIceRole iceRole;
  DOMString iceLocalUsernameFragment;
  RTCDtlsTransportState dtlsState;
  RTCIceTransportState iceState;
  DOMString selectedCandidatePairId;
  DOMString localCertificateId;
  DOMString remoteCertificateId;
  DOMString tlsVersion;
  DOMString dtlsCipher;
  DOMString dtlsRole;
  DOMString srtpCipher;
  unsigned long selectedCandidatePairChanges;
};
```

## Members

### Packet and Byte Counters

#### packetsSent
**Type:** unsigned long long

Total number of packets sent over this transport. Includes:
- RTP packets
- RTCP packets
- STUN packets (for ICE)

Does not include retransmissions at the RTP level (those are counted in individual stream stats).

#### packetsReceived
**Type:** unsigned long long

Total number of packets received over this transport.

#### bytesSent
**Type:** unsigned long long

Total bytes sent over this transport, including packet headers and payload. This is the total at the transport layer.

#### bytesReceived
**Type:** unsigned long long

Total bytes received over this transport.

### ICE State

#### iceRole
**Type:** RTCIceRole enum

Current ICE role for this transport:
- `"controlling"` - Acting as the controlling agent (initiator)
- `"controlled"` - Acting as the controlled agent (responder)
- `"unknown"` - Role not yet determined

#### iceLocalUsernameFragment
**Type:** DOMString

The ICE username fragment for the local endpoint. This is the first part of the ICE credentials used for authentication.

#### iceState
**Type:** RTCIceTransportState enum

Current state of the ICE transport:
- `"new"` - Gathering is not started
- `"checking"` - Gathering complete, checking candidate pairs
- `"connected"` - At least one working candidate pair found
- `"completed"` - Final candidate pair selected, no more checks
- `"disconnected"` - Lost connectivity, may recover
- `"failed"` - Failed to establish connection
- `"closed"` - Transport shut down

### DTLS State

#### dtlsState
**Type:** RTCDtlsTransportState enum

Current state of the DTLS connection:
- `"new"` - DTLS not started
- `"connecting"` - DTLS handshake in progress
- `"connected"` - DTLS handshake complete, keys established
- `"closed"` - Transport closed
- `"failed"` - DTLS handshake failed

#### dtlsRole
**Type:** DOMString

Role in DTLS handshake:
- `"client"` - Acting as DTLS client
- `"server"` - Acting as DTLS server
- `"unknown"` - Role not yet determined

#### tlsVersion
**Type:** DOMString

The TLS version negotiated for DTLS. Examples:
- `"FEFD"` - DTLS 1.2 (corresponds to TLS 1.2)
- `"FEFC"` - DTLS 1.3 (corresponds to TLS 1.3)

Typically represented as a hex string of the protocol version.

#### dtlsCipher
**Type:** DOMString

The DTLS cipher suite name negotiated. Examples:
- `"TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256"`
- `"TLS_AES_128_GCM_SHA256"`

#### srtpCipher
**Type:** DOMString

The SRTP protection profile negotiated. Examples:
- `"AES_CM_128_HMAC_SHA1_80"`
- `"AEAD_AES_128_GCM"`

### Certificate References

#### localCertificateId
**Type:** DOMString

Reference to the RTCCertificateStats object representing the local certificate used for DTLS.

#### remoteCertificateId
**Type:** DOMString

Reference to the RTCCertificateStats object representing the remote certificate.

### Candidate Pair Selection

#### selectedCandidatePairId
**Type:** DOMString

Reference to the RTCIceCandidatePairStats object for the currently active candidate pair being used for this transport.

#### selectedCandidatePairChanges
**Type:** unsigned long

Number of times the selected candidate pair has changed. This can indicate:
- Network path changes
- ICE restarts
- Failover to backup connections

## Inheritance

Inherits from RTCStats, which provides:
- `timestamp` - DOMHighResTimeStamp when statistics were sampled
- `type` - RTCStatsType enumeration value ("transport")
- `id` - Unique identifier for this stats object

## Usage Examples

### Monitor Transport Health

```javascript
if (stats.type === 'transport') {
  console.log(`ICE State: ${stats.iceState}`);
  console.log(`DTLS State: ${stats.dtlsState}`);
  console.log(`ICE Role: ${stats.iceRole}`);

  if (stats.iceState === 'disconnected') {
    console.warn('Transport disconnected - connection may recover');
  }

  if (stats.dtlsState === 'failed') {
    console.error('DTLS handshake failed - encryption not established');
  }
}
```

### Calculate Transport Bitrate

```javascript
const interval = (now.timestamp - baseline.timestamp) / 1000; // seconds
const bytesSent = now.bytesSent - baseline.bytesSent;
const bytesReceived = now.bytesReceived - baseline.bytesReceived;

const sendBitrate = (bytesSent * 8) / interval;
const recvBitrate = (bytesReceived * 8) / interval;

console.log(`Transport bitrate - Send: ${(sendBitrate / 1000000).toFixed(2)} Mbps`);
console.log(`Transport bitrate - Recv: ${(recvBitrate / 1000000).toFixed(2)} Mbps`);
```

### Inspect Security Configuration

```javascript
if (stats.dtlsState === 'connected') {
  console.log('DTLS Security:');
  console.log(`  TLS Version: ${stats.tlsVersion}`);
  console.log(`  DTLS Cipher: ${stats.dtlsCipher}`);
  console.log(`  SRTP Cipher: ${stats.srtpCipher}`);
  console.log(`  DTLS Role: ${stats.dtlsRole}`);
}
```

### Monitor Candidate Pair Stability

```javascript
if (baseline && stats.selectedCandidatePairChanges > baseline.selectedCandidatePairChanges) {
  console.warn(`Candidate pair changed ${stats.selectedCandidatePairChanges - baseline.selectedCandidatePairChanges} times`);
  console.log('Network path may be unstable');
}
```

### Navigate to Selected Candidate Pair

```javascript
if (stats.selectedCandidatePairId) {
  const candidatePair = statsReport.get(stats.selectedCandidatePairId);

  console.log('Active Connection:');
  console.log(`  State: ${candidatePair.state}`);
  console.log(`  RTT: ${(candidatePair.currentRoundTripTime * 1000).toFixed(1)}ms`);
  console.log(`  Bytes sent: ${candidatePair.bytesSent}`);

  // Navigate to local and remote candidates
  const localCandidate = statsReport.get(candidatePair.localCandidateId);
  const remoteCandidate = statsReport.get(candidatePair.remoteCandidateId);

  console.log(`  Local: ${localCandidate.candidateType} ${localCandidate.address}:${localCandidate.port}`);
  console.log(`  Remote: ${remoteCandidate.candidateType} ${remoteCandidate.address}:${remoteCandidate.port}`);
}
```

### Packet Loss at Transport Level

```javascript
const sendInterval = now.packetsSent - baseline.packetsSent;
const recvInterval = now.packetsReceived - baseline.packetsReceived;

console.log(`Transport packets - Sent: ${sendInterval}, Received: ${recvInterval}`);

// Compare with application-level metrics
// Note: Some packet loss is expected and handled by retransmissions
```

## Relationship to Other Stats

- **selectedCandidatePairId → RTCIceCandidatePairStats**: Active ICE candidate pair
- **localCertificateId → RTCCertificateStats**: Local DTLS certificate
- **remoteCertificateId → RTCCertificateStats**: Remote DTLS certificate

RTCTransportStats is referenced by:
- RTCRtpStreamStats (via `transportId`) - links RTP streams to their transport
- RTCIceCandidatePairStats (via `transportId`) - links candidate pairs to transport

## Transport vs Stream Stats

Important distinction:

**RTCTransportStats** (this):
- Aggregated metrics for entire transport
- Includes all protocols: RTP, RTCP, STUN, TURN
- One per DTLS/ICE connection

**RTCRtpStreamStats**:
- Per-SSRC metrics
- RTP-level only
- Multiple streams per transport

For total bandwidth, use RTCTransportStats. For per-stream analysis, use RTCRtpStreamStats.

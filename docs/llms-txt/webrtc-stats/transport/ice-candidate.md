# RTCIceCandidateStats

Statistics for ICE candidates, representing both local and remote candidates used for connectivity checks.

## Dictionary Definition

```webidl
dictionary RTCIceCandidateStats : RTCStats {
  required DOMString transportId;
  DOMString? address;
  long port;
  DOMString protocol;
  RTCIceCandidateType candidateType;
  long priority;
  DOMString url;
  RTCIceServerTransportProtocol relayProtocol;
  DOMString foundation;
  DOMString? relatedAddress;
  long relatedPort;
  DOMString usernameFragment;
  RTCIceTcpCandidateType tcpType;
};
```

## Members

### transportId (required)
**Type:** DOMString

Reference to the RTCTransportStats object representing the transport this candidate is associated with.

### Network Address

#### address
**Type:** DOMString (nullable)

The IP address or fully qualified domain name (FQDN) of the candidate. Examples:
- IPv4: `"192.168.1.100"`
- IPv6: `"2001:0db8::1"`
- FQDN: `"relay.example.com"`

May be null if the address has not been determined or is being withheld for privacy.

#### port
**Type:** long

The port number of the candidate.

### Connection Details

#### protocol
**Type:** DOMString

Transport protocol used by this candidate:
- `"udp"` - User Datagram Protocol
- `"tcp"` - Transmission Control Protocol

UDP is most common for WebRTC; TCP is used as a fallback or for specific scenarios.

#### tcpType
**Type:** RTCIceTcpCandidateType enum

For TCP candidates, specifies the type:
- `"active"` - Will initiate TCP connection
- `"passive"` - Will accept TCP connection
- `"so"` - Simultaneous Open (both endpoints initiate)

Only present when protocol is "tcp".

### Candidate Type

#### candidateType
**Type:** RTCIceCandidateType enum

Type of ICE candidate:

- **`"host"`** - Direct connection to local network interface
  - Fastest, lowest latency
  - Only works when endpoints are on same network or have public IPs

- **`"srflx"`** - Server Reflexive (via STUN)
  - Public IP address as seen from STUN server
  - Works through NAT
  - Requires STUN server

- **`"prflx"`** - Peer Reflexive
  - Discovered during connectivity checks
  - Not explicitly gathered from STUN

- **`"relay"`** - Relayed through TURN server
  - Fallback when direct connection fails
  - Higher latency and bandwidth cost
  - Most reliable, works through restrictive firewalls

### ICE Priority

#### priority
**Type:** long

Computed priority value for this candidate, calculated per RFC 5245. Higher values are preferred. Priority considers:
- Candidate type (host > srflx > relay)
- Local preference
- Component (RTP vs RTCP)

Formula: `priority = (2^24 * type-preference) + (2^8 * local-preference) + (256 - component)`

### TURN Server Information

#### url
**Type:** DOMString

For relay candidates, the URL of the TURN server used. Examples:
- `"turn:turn.example.com:3478"`
- `"turns:turn.example.com:5349"`

#### relayProtocol
**Type:** RTCIceServerTransportProtocol enum

For relay candidates, the protocol used to communicate with the TURN server:
- `"udp"` - TURN over UDP
- `"tcp"` - TURN over TCP
- `"tls"` - TURN over TLS

### ICE Foundation

#### foundation
**Type:** DOMString

Foundation identifier for the candidate. Candidates with the same foundation have the same:
- Type
- Base IP address
- Protocol
- STUN/TURN server

Used to optimize ICE by grouping similar candidates.

### Related Addresses

#### relatedAddress
**Type:** DOMString (nullable)

For server reflexive and relay candidates, the local IP address from which this candidate was derived.

For example, if a server reflexive candidate has public IP `203.0.113.5`, the relatedAddress would be the local private IP like `192.168.1.100`.

#### relatedPort
**Type:** long

Port number corresponding to relatedAddress.

### Authentication

#### usernameFragment
**Type:** DOMString

ICE username fragment (ufrag) used to authenticate this candidate. Part of the ICE credentials.

## Inheritance

Inherits from RTCStats, which provides:
- `timestamp` - DOMHighResTimeStamp when statistics were sampled
- `type` - RTCStatsType enumeration value
  - `"local-candidate"` for local candidates
  - `"remote-candidate"` for remote candidates
- `id` - Unique identifier for this stats object

## Usage Examples

### Display Candidate Information

```javascript
function describeCadidate(stats) {
  if (stats.type === 'local-candidate' || stats.type === 'remote-candidate') {
    console.log(`${stats.type}:`);
    console.log(`  Type: ${stats.candidateType}`);
    console.log(`  Address: ${stats.address}:${stats.port}`);
    console.log(`  Protocol: ${stats.protocol}`);
    console.log(`  Priority: ${stats.priority}`);

    if (stats.candidateType === 'relay') {
      console.log(`  TURN Server: ${stats.url}`);
      console.log(`  Relay Protocol: ${stats.relayProtocol}`);
    }

    if (stats.relatedAddress) {
      console.log(`  Related: ${stats.relatedAddress}:${stats.relatedPort}`);
    }
  }
}
```

### Analyze Candidate Types

```javascript
function analyzeCanidates(statsReport) {
  const candidateTypes = {
    host: 0,
    srflx: 0,
    relay: 0
  };

  statsReport.forEach(stats => {
    if (stats.type === 'local-candidate') {
      candidateTypes[stats.candidateType]++;
    }
  });

  console.log('Local candidates gathered:');
  console.log(`  Host: ${candidateTypes.host}`);
  console.log(`  Server Reflexive: ${candidateTypes.srflx}`);
  console.log(`  Relay: ${candidateTypes.relay}`);

  if (candidateTypes.host === 0 && candidateTypes.srflx === 0) {
    console.warn('No direct connection possible - will use TURN relay');
  }
}
```

### Check for TURN Usage

```javascript
function isTurnRequired(statsReport) {
  let hasNonRelay = false;

  statsReport.forEach(stats => {
    if (stats.type === 'local-candidate' &&
        (stats.candidateType === 'host' || stats.candidateType === 'srflx')) {
      hasNonRelay = true;
    }
  });

  return !hasNonRelay;
}

if (isTurnRequired(statsReport)) {
  console.warn('Only relay candidates available - direct connection blocked');
}
```

### Compare Local and Remote Candidates

```javascript
function compareCanidatePair(localId, remoteId, statsReport) {
  const local = statsReport.get(localId);
  const remote = statsReport.get(remoteId);

  console.log('Candidate Pair:');
  console.log(`  Local:  ${local.candidateType} ${local.protocol} ${local.address}:${local.port}`);
  console.log(`  Remote: ${remote.candidateType} ${remote.protocol} ${remote.address}:${remote.port}`);

  // Determine connection type
  if (local.candidateType === 'relay' || remote.candidateType === 'relay') {
    console.log('  Connection: Relayed through TURN');
  } else if (local.candidateType === 'host' && remote.candidateType === 'host') {
    console.log('  Connection: Direct peer-to-peer');
  } else {
    console.log('  Connection: NAT traversal via STUN');
  }
}
```

### Extract Network Topology

```javascript
function extractTopology(stats) {
  if (stats.type !== 'local-candidate') return;

  const info = {
    type: stats.candidateType,
    publicIp: null,
    privateIp: null
  };

  if (stats.candidateType === 'host') {
    info.privateIp = stats.address;
  } else if (stats.candidateType === 'srflx') {
    info.publicIp = stats.address;
    info.privateIp = stats.relatedAddress;
  } else if (stats.candidateType === 'relay') {
    info.publicIp = stats.address; // TURN server address
    info.privateIp = stats.relatedAddress;
  }

  return info;
}
```

## Relationship to Other Stats

- **transportId → RTCTransportStats**: Links to the transport using this candidate
- Referenced by **RTCIceCandidatePairStats**: Candidate pairs reference local and remote candidates

## Privacy Considerations

The address field may be withheld or redacted in certain contexts to prevent:
- IP address leakage across origins
- Location fingerprinting
- Network topology exposure

Implementations may return null or sanitized addresses based on privacy settings.

## Common Candidate Patterns

### Typical Home Network
```
local-candidate (host):     192.168.1.100:50000 (UDP)
local-candidate (srflx):    203.0.113.45:50000 (UDP)
```

### Corporate Network (TURN required)
```
local-candidate (host):     10.0.5.23:50000 (UDP)
local-candidate (relay):    turn.example.com:3478 (UDP)
```

### Mobile Network
```
local-candidate (srflx):    198.51.100.67:40123 (UDP)
local-candidate (relay):    turn.example.com:3478 (UDP)
```

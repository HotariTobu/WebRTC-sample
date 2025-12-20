# WebRTC Protocols

This document explains the core protocols that enable WebRTC connections: ICE, STUN, TURN, NAT, and SDP.

## ICE (Interactive Connectivity Establishment)

ICE is a framework that allows web browsers to connect with peers by working around firewalls, providing unique addresses, and relaying data through servers when direct connections aren't possible.

ICE uses STUN and/or TURN servers to establish connections between peers that may be behind NAT or firewalls.

## STUN (Session Traversal Utilities for NAT)

STUN is a protocol that helps discover your public IP address and determine whether your router allows direct peer-to-peer connections.

### How STUN Works

1. A client sends a request to a STUN server on the Internet
2. The STUN server replies with the client's public IP address
3. The server indicates whether the client is accessible behind the router's NAT

STUN servers are typically used during the initial connection establishment phase to discover network topology.

## NAT (Network Address Translation)

NAT gives your device a public IP address on the Internet while maintaining privacy for devices on your internal network.

### How NAT Works

- Your router has a public IP address visible to the Internet
- Devices connected to your router have private IP addresses
- When you make requests, they are translated from your device's private IP to the router's public IP with a unique port
- This eliminates the need for every device to have a unique public IP address

### Symmetric NAT

Some routers enforce restrictions on who can connect to devices on the network (Symmetric NAT). This can prevent direct peer-to-peer connections and requires the use of TURN servers.

## TURN (Traversal Using Relays around NAT)

TURN is used to bypass Symmetric NAT restrictions by relaying all data through a server when direct peer-to-peer connections are not possible.

### How TURN Works

1. A client creates a connection with a TURN server
2. All information is relayed through the TURN server
3. Peers send packets to the server, which forwards them to the other peer
4. This introduces overhead but ensures connectivity

TURN is used as a last resort when STUN and direct connections fail. Only about 8-20% of connections typically require TURN.

## SDP (Session Description Protocol)

SDP is a standard format for describing multimedia connection metadata such as resolution, formats, codecs, encryption, and more.

### Important Notes

- SDP is a **data format**, not a true protocol
- It describes the connection parameters that allow devices to share media
- It does NOT describe the media content itself
- It's the format used when exchanging offers and answers in WebRTC

### SDP Structure

SDP consists of one or more lines of UTF-8 text:
- Each line begins with a single character type followed by an equals sign (`=`)
- Lines are referred to as "letter-lines" (e.g., "m-lines" for media descriptions)
- The format of each line depends on the type character

Example SDP fields:
- `v=` - Protocol version
- `o=` - Origin (session creator and session identifier)
- `s=` - Session name
- `c=` - Connection information
- `t=` - Timing (start and stop times)
- `m=` - Media description (type, port, protocol, format)
- `a=` - Attributes (codec parameters, ICE candidates, etc.)

### Resources

- **Specification:** [RFC 8866: SDP: Session Description Protocol](https://datatracker.ietf.org/doc/html/rfc8866)
- **IANA Registry:** [SDP Parameters](https://www.iana.org/assignments/sip-parameters/sip-parameters.xhtml)

## Multi-Party Video Conferencing

WebRTC supports two approaches for multi-party conferencing:

### Simulcast

Simulcast sends multiple simultaneous versions of the same source with different resolutions and bitrates in separate streams.

**How it works:**
- A Selective Forwarding Unit (SFU) forwards the appropriate stream based on each recipient's network conditions and device capabilities
- Uses frame dependency information to switch layers seamlessly
- VP8/VP9 codecs include frame dependency in payload descriptors
- AV1 uses Dependency Descriptor (DD) RTP Header Extension

### Scalable Video Coding (SVC)

SVC encodes the video source in a single stream with multiple layers that can be selectively decoded.

**How it works:**
- Layers can be selectively decoded for particular resolutions, bitrates, or quality levels
- The SFU forwards a subset of layers for each recipient
- Includes a base layer (minimum quality) plus enhancement layers for temporal/spatial scalability

**Codec Support:**
- VP8: Temporal layers only
- VP9: Both temporal and spatial layers
- Chrome 111+: Full SVC support
- Firefox: No SVC support (as of FF136)

### Dependency Descriptor RTP Header Extension

This is a codec-agnostic method to describe frame relationships in multi-layered video:
- Allows the SFU to select and forward appropriate packets
- Works with end-to-end encryption (E2EE) since it's in the header, not payload
- Browser support: Chrome and Firefox 136+

## Connection Types

### UDP Candidate Types

| Type | Description |
|------|-------------|
| `host` | Direct IP address of the remote peer |
| `srflx` | Server reflexive candidate (generated via STUN) |
| `prflx` | Peer reflexive candidate (from symmetric NAT) |
| `relay` | Relay candidate (generated via TURN server) |

### TCP Candidate Types

| Type | Description |
|------|-------------|
| `active` | Initiates outbound connections only |
| `passive` | Receives incoming connections only |
| `so` | Simultaneous open (attempts connection in both directions) |

## Best Practices

1. **Always provide STUN servers** - Essential for NAT traversal
2. **Include TURN servers for production** - Ensures connectivity when direct connections fail
3. **Don't inspect SDP manually** - Let WebRTC handle SDP generation and parsing
4. **Test on different networks** - NAT behavior varies across networks
5. **Monitor connection statistics** - Use `RTCStatsReport` to understand connection quality

## Related Resources

- [WebRTC Codecs](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/WebRTC_codecs)
- [Introduction to RTP](rtp.md)
- [Connectivity Guide](connectivity.md)

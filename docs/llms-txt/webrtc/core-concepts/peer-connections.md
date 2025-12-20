# Peer-to-peer Connections

4.1
Introduction

*This section is non-normative.*




An `RTCPeerConnection` instance allows an application to establish
peer-to-peer communications with another `RTCPeerConnection`
instance in another browser, or to another endpoint implementing the
required protocols. Communications are coordinated by the exchange of
control messages (called a signaling protocol) over a signaling
channel which is provided by unspecified means, but generally by a
script in the page via the server, e.g. using `WebSocket` or
	 `XMLHttpRequest`.



4.2
Configuration


4.2.1
`RTCConfiguration` Dictionary




The `RTCConfiguration` defines a set of parameters to configure
how the peer-to-peer communication established via
`RTCPeerConnection` is established or re-established.




```webidl
WebIDL ` dictionary RTCConfiguration` {
sequence <`RTCIceServer`> `iceServers` = [];
`RTCIceTransportPolicy` `iceTransportPolicy` = "all";
`RTCBundlePolicy` `bundlePolicy` = "balanced";
`RTCRtcpMuxPolicy` `rtcpMuxPolicy` = "require";
sequence <`RTCCertificate`> `certificates` = [];
[ EnforceRange ] octet `iceCandidatePoolSize` = 0;
};
```



Dictionary `RTCConfiguration` Members



**
`iceServers` of type sequence<`RTCIceServer`> ,
defaulting to `[]`.
**





An array of objects describing servers available to be used
by ICE, such as STUN and TURN servers.
If the number of ICE servers exceeds an
implementation-defined limit, ignore the ICE servers above
the threshold. This implementation defined limit *MUST* be
at least 32.





**
`iceTransportPolicy` of type
`RTCIceTransportPolicy` ,
defaulting to `"all"`.
**





Indicates which candidates the ICE Agent is allowed
to use.





**
`bundlePolicy` of type `RTCBundlePolicy` , defaulting to
`"balanced"`.
**





Indicates which media-bundling
policy to use when gathering ICE candidates.





**
`rtcpMuxPolicy` of type `RTCRtcpMuxPolicy` , defaulting to
`"require"`.
**





Indicates which rtcp-mux
policy to use when gathering ICE candidates.





**
`certificates` of type sequence<`RTCCertificate`> ,
defaulting to `[]`.
**





A set of certificates that the `RTCPeerConnection` uses
to authenticate.




Valid values for this parameter are created through calls
to the `generateCertificate``()`
function.




Although any given DTLS connection will use only one
certificate, this attribute allows the caller to provide
multiple certificates that support different algorithms.
The final certificate will be selected based on the DTLS
handshake, which establishes which certificates are
allowed. The `RTCPeerConnection` implementation selects
which of the certificates is used for a given connection;
how certificates are selected is outside the scope of this
specification.


Note

Existing implementations only utilize the first certificate
provided; the others are ignored.




If this value is absent, then a default set of certificates
is generated for each `RTCPeerConnection` instance.




This option allows applications to establish key
continuity. An `RTCCertificate` can be persisted in
[ INDEXEDDB ] and reused. Persistence and reuse also
avoids the cost of key generation.




The value for this configuration option cannot change after
its value is initially selected.





**
`iceCandidatePoolSize` of type
octet , defaulting to
`0`
**





Size of the prefetched ICE pool as defined in
[ RFC9429 ] (section 3.5.4. and section 4.1.1.) .








	
4.2.2
`RTCIceServer` Dictionary




The `RTCIceServer` dictionary is used to describe the STUN and
TURN servers that can be used by the ICE Agent to establish a
connection with a peer.




```webidl
WebIDL ` dictionary RTCIceServer` {
required (DOMString or sequence <DOMString>) `urls`;
DOMString `username`;
DOMString `credential`;
};
```



Dictionary `RTCIceServer` Members



**
`urls` of type (DOMString or
sequence<DOMString>) , required
**





STUN or TURN URI(s) as defined in [ RFC7064 ] and
[ RFC7065 ] or other URI types.





**
`username` of type DOMString
**





If this `RTCIceServer` object represents a TURN server,
then this attribute specifies the username to use with
that TURN server.





**
`credential` of type `DOMString`
**





If this `RTCIceServer` object represents a TURN server,
then this attribute specifies the credential to use with
that TURN server.




`credential` represents a long-term authentication
password, as described in [ RFC5389 ], Section 10.2.









An example array of `RTCIceServer` objects is:




Example 1

```
[
{ urls : 'stun:stun1.example.net' },
{ urls : [ 'turns:turn.example.org' , 'turn:turn.example.net' ],
username : 'user' ,
credential : 'myPassword' ,
];
```



4.2.3
`RTCIceTransportPolicy` Enum




As described in [ RFC9429 ] (section 4.1.1.) , if
the `iceTransportPolicy` member of the
`RTCConfiguration` is specified, it defines the ICE candidate policy [ RFC9429 ] (section 3.5.3.) the
browser uses to surface the permitted candidates to the
application; only these candidates will be used for connectivity
checks.




```webidl
WebIDL ` enum RTCIceTransportPolicy` {
"`relay`" ,
"`all`"
};
```


	 `RTCIceTransportPolicy` Enumeration description


		 Enum value Description
		




`relay`




The ICE Agent uses only media relay candidates such
as candidates passing through a TURN server.


Note
This can be used to prevent the remote endpoint from
learning the user's IP addresses, which may be desired in
certain use cases. For example, in a "call"-based
application, the application may want to prevent an
unknown caller from learning the callee's IP addresses
until the callee has consented in some way.





`all`




The ICE
# RTCConfiguration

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
<dfn data-idl="field" data-plurals="certificate" data-export="" data-dfn-type="dict-member" id="dom-rtcconfiguration-certificates" data-title="certificates" data-dfn-for="RTCC
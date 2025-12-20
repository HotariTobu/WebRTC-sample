# RTCDataChannel

The `RTCDataChannel` interface represents a bi-directional data
channel between two peers. An `RTCDataChannel` is created via a
factory method on an `RTCPeerConnection` object. The messages sent
between the browsers are described in [ RFC8831 ] and
[ RFC8832 ].




There are two ways to establish a connection with `RTCDataChannel`.
The first way is to simply create an `RTCDataChannel` at one of the
peers with the `negotiated`
`RTCDataChannelInit` dictionary member unset or set to its default
value false. This will announce the new channel in-band and trigger
an `RTCDataChannelEvent` with the corresponding `RTCDataChannel`
object at the other peer. The second way is to let the application
negotiate the `RTCDataChannel`. To do this, create an
`RTCDataChannel` object with the `negotiated`
`RTCDataChannelInit` dictionary member set to true, and signal
out-of-band (e.g. via a web server) to the other side that it *SHOULD*
create a corresponding `RTCDataChannel` with the
`negotiated` `RTCDataChannelInit` dictionary
member set to true and the same `id`. This will
connect the two separately created `RTCDataChannel` objects. The
second way makes it possible to create channels with asymmetric
properties and to create channels in a declarative way by specifying
matching `id`s.




Each `RTCDataChannel` has an associated underlying data transport that is used to
transport actual data to the other peer. In the case of SCTP data
channels utilizing an `RTCSctpTransport` (which represents the
state of the SCTP association), the underlying data transport is the
SCTP stream pair. The transport properties of the underlying data transport, such as in order delivery settings and reliability
mode, are configured by the peer as the channel is created. The
properties of a channel cannot change after the channel has been
created. The actual wire protocol between the peers is specified by
the WebRTC DataChannel Protocol specification [ RFC8831 ].




An `RTCDataChannel` can be configured to operate in different
reliability modes. A reliable channel ensures that the data is
delivered at the other peer through retransmissions. An unreliable
channel is configured to either limit the number of retransmissions (
`maxRetransmits` ) or set a time during which
transmissions (including retransmissions) are allowed (
`maxPacketLifeTime` ). These properties can not
be used simultaneously and an attempt to do so will result in an
error. Not setting any of these properties results in a reliable
channel.




An `RTCDataChannel`, created with
`createDataChannel` or dispatched via an
`RTCDataChannelEvent`, *MUST* initially be in the
"`connecting`" state. When the
`RTCDataChannel` object's underlying data transport is ready,
the user agent *MUST* announce the RTCDataChannel as open.
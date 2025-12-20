# RTCPeerConnection Interface

The [ RFC9429 ] specification, as a whole, describes the details of how
the `RTCPeerConnection` operates. References to specific
subsections of [ RFC9429 ] are provided as appropriate.


4.4.1
Operation




Calling new
`RTCPeerConnection`( configuration ) creates an
`RTCPeerConnection` object.




configuration .`iceServers` contains
information used to find and access the servers used by ICE. The
application can supply multiple servers of each type, and any TURN
server *MAY* also be used as a STUN server for the purposes of
gathering server reflexive candidates.




An `RTCPeerConnection` object has a
`[[SignalingState]]`, and the aggregated states
`[[ConnectionState]]`,
`[[IceGatheringState]]`, and
`[[IceConnectionState]]`.
These are initialized when the object is created.




The ICE protocol implementation of an `RTCPeerConnection` is
represented by an ICE agent [ RFC5245 ]. Certain
`RTCPeerConnection` methods involve interactions with the ICE Agent, namely `addIceCandidate`, `setConfiguration`,
`setLocalDescription`, `setRemoteDescription` and `close`.
These interactions are described in the relevant sections in this
document and in [ RFC9429 ]. The ICE Agent also provides
indications to the user agent when the state of its internal
representation of an `RTCIceTransport` changes, as described in
5.6
`RTCIceTransport` Interface .




The task source for the tasks listed in this section is the networking task source.


Note

The state of the SDP negotiation is represented by the internal variables
`[[SignalingState]]`,
`[[CurrentLocalDescription]]`,
`[[CurrentRemoteDescription]]`,
`[[PendingLocalDescription]]` and
`[[PendingRemoteDescription]]`. These are only set inside the
`setLocalDescription` and `setRemoteDescription` operations,
and modified by the `addIceCandidate` operation and the surface a candidate procedure. In each case, all the
modifications to all the five variables are completed before the
procedures fire any events or invoke any callbacks, so the
modifications are made visible at a single point in time.




As one of the unloading document cleanup steps, run the
following steps:





-


Let window be document 's relevant global object.




-


For each `RTCPeerConnection` object connection
whose relevant global object is window , close the connection with connection and the value `true`.





4.4.1.1
Constructor




When the `RTCPeerConnection.constructor()` is
invoked, the user agent *MUST* run the following steps:





-


If any of the steps enumerated below fails for a reason not
specified here, throw an `UnknownError`
with the `message` attribute set to an
appropriate description.




-


Let connection be a newly created
`RTCPeerConnection` object.




-


Let connection have a
[[DocumentOrigin]] internal slot, initialized to
the relevant settings object's
origin.




- Let configuration be the
method's first argument.


-


If the `certificates` value in
configuration is non-empty, run the following
steps for each certificate in certificates:





-


If the value of
certificate .`expires` is less
than the current time, throw an
`InvalidAccessError`.




-


If certificate .`[[Origin]]` is not
same origin with
connection .`[[DocumentOrigin]]`, throw an `InvalidAccessError`.




-


Store certificate .







-


Else, generate one or more new `RTCCertificate` instances
with this `RTCPeerConnection` instance and store them. This
*MAY* happen asynchronously and the value of
`certificates` remains
`undefined` for the subsequent steps. As noted in
Section 4.3.2.3 of [ RFC8826 ], WebRTC utilizes
self-signed rather than Public Key Infrastructure (PKI)
certificates, so that the expiration check is to ensure that
keys are not used indefinitely and additional certificate
checks are unnecessary.




-


Initialize connection 's ICE Agent.




-


Let connection have a
[[Configuration]]
internal slot, initialized to `null`.
Set the configuration specified by configuration .




-


Let connection have an [[IsClosed]]
internal slot, initialized to `false`.




-


Let connection have a
[[NegotiationNeeded]] internal slot, initialized
to `false`.




-


Let connection have an
[[SctpTransport]] internal slot, initialized to
`null`.




-


Let connection have a
[[DataChannels]] internal slot, initialized to
an empty ordered set.




-


Let connection have an [[Operations]]
internal slot, representing an operations chain,
initialized to an empty list.




-


Let connection have a
[[UpdateNegotiationNeededFlagOnEmptyChain]]
internal slot, initialized to `false`.




-


Let connection have an
[[LastCreatedOffer]] internal slot, initialized
to `""`.




-


Let connection have an
[[LastCreatedAnswer]] internal slot, initialized
to `""`.




-


Let connection have an
[[EarlyCandidates]] internal slot, initialized to
an empty list.




-


Let connection have an
[[SignalingState]]
internal slot, initialized to "`stable`".




-


Let connection have an
[[IceConnectionState]]
internal slot, initialized to "`new`".




-


Let connection have an
[[IceGatheringState]]
internal slot, initialized to "`new`".




-


Let connection have an
[[ConnectionState]]
internal slot, initialized to "`new`".




-


Let connection have a
[[PendingLocalDescription]] internal slot,
initialized to `null`.




-


Let connection have a
[[CurrentLocalDescription]] internal slot,
initialized to `null`.




-


Let connection have a
[[PendingRemoteDescription]] internal slot,
initialized to `null`.




-


Let connection have a
[[CurrentRemoteDescription]] internal slot,
initialized to `null`.




-


Let connection have a
[[LocalIceCredentialsToReplace]] internal slot,
initialized to an empty set.




-


Return connection .






4.4.1.2
Chain an asynchronous operation




An `RTCPeerConnection` object has an operations
chain , `[[Operations]]`, which ensures that only one
asynchronous operation in the chain executes concurrently. If
subsequent calls are made while the returned promise of a
previous call is still not settled, they are added to the
chain and executed when all the previous calls have finished
executing and their promises have settled.




To chain an operation to an
`RTCPeerConnection` object's operations chain, run the
following steps:





-


Let connection be the `RTCPeerConnection`
object.




-


If connection .`[[IsClosed]]` is
`true`, return a promise rejected with a
newly created `InvalidStateError`.




-


Let operation be the operation to be chained.




-


Let p be a new promise.




-


Append operation to `[[Operations]]`.




-


If the length of `[[Operations]]` is exactly 1, execute
operation .




-


Upon fulfillment or rejection of the promise
returned by the operation , run the following
steps:





-


If connection .`[[IsClosed]]` is
`true`, abort these steps.




-


If the promise returned by operation was fulfilled with a value, fulfill p
with that value.




-


If the promise returned by operation was rejected with a value, reject p with
that value.




-


Upon fulfillment or rejection of
p , execute the following steps:





-


If connection .`[[IsClosed]]` is
`true`, abort these steps.




-


Remove the first element of `[[Operations]]`.




-


If `[[Operations]]` is non-empty, execute the
operation represented by the first element of
`[[Operations]]`, and abort these steps.




-


If
connection .`[[UpdateNegotiationNeededFlagOnEmptyChain]]`
is `false`, abort these steps.




-


Set
connection .`[[UpdateNegotiationNeededFlagOnEmptyChain]]`
to `false`.




-


Update the negotiation-needed flag for
connection .










-


Return p .






4.4.1.3
Update the connection state




An `RTCPeerConnection` object has an aggregated
`[[ConnectionState]]`.
Whenever the state of an `RTCDtlsTransport` changes,
the user agent *MUST* queue a task that runs the following steps:





-


Let connection be this `RTCPeerConnection`
object associated with the `RTCDtlsTransport` object whose state changed.




-


If connection .`[[IsClosed]]` is
`true`, abort these steps.




-


Let newState be the value of deriving a new state
value as described by the `RTCPeerConnectionState` enum.




-


If connection .`[[ConnectionState]]` is equal to
newState , abort these steps.




-


Set connection .`[[ConnectionState]]` to
newState .




-


Fire an event named `connectionstatechange` at
connection .






4.4.1.4
Set the session description




To
set a local session description description on
an `RTCPeerConnection` object connection , set the session description
description on connection with the additional
value `false`.




To
set a remote session description description
on an `RTCPeerConnection` object connection , set the session description
description on connection with the additional
value `true`.




To set
a session description description on an
`RTCPeerConnection` object connection , given a
remote boolean, run the following steps:





-


Let p be a new promise.




-


If description .`type` is
"`rollback`" and
connection .`[[SignalingState]]`
is either "`stable`",
"`have-local-pranswer`", or
"`have-remote-pranswer`", then reject p with a newly created
`InvalidStateError` and abort these steps.




-


Let jsepSetOfTransceivers be a shallow copy of
connection 's set of transceivers.




-


In parallel, start the process to apply
description as described in [ RFC9
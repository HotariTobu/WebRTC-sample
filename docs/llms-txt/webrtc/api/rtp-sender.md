# RTCRtpSender

The `RTCRtpSender` interface allows an application to control how a
given `MediaStreamTrack` is encoded and transmitted to a remote
peer. When `setParameters` is called on an
`RTCRtpSender` object, the encoding is changed appropriately.




To create an RTCRtpSender with a `MediaStreamTrack`,
track , a string, kind , a list of
`MediaStream` objects, streams , and optionally a list of
`RTCRtpEncodingParameters` objects, sendEncodings , run
the following steps:





-


Let sender be a new `RTCRtpSender` object.




-


Let sender have a [[SenderTrack]] internal
slot initialized to track .




-


Let sender have a [[SenderTransport]]
internal slot initialized to `null`.




-


Let sender have a
[[LastStableStateSenderTransport]] internal slot
initialized to `null`.




-


Let sender have a [[Dtmf]] internal slot
initialized to `null`.




-


If kind is `"audio"` then create an
RTCDTMFSender dtmf and set the `[[Dtmf]]`
internal slot to dtmf .




-


Let sender have an
[[AssociatedMediaStreamIds]] internal slot,
representing a list of Ids of `MediaStream` objects that this
sender is to be associated with. The
`[[AssociatedMediaStreamIds]]` slot is used when
sender is represented in SDP as described in
[ RFC9429 ] (section 5.2.1.) .




-


Set sender .`[[AssociatedMediaStreamIds]]` to an
empty set.




-


For each stream in streams , add
stream.id to `[[AssociatedMediaStreamIds]]` if
it's not already there.




-


Let sender have a [[SendEncodings]]
internal slot, representing a list of
`RTCRtpEncodingParameters` dictionaries.




-


If sendEncodings is given as input to this algorithm,
and is non-empty, set the `[[SendEncodings]]` slot to
sendEncodings . Otherwise, set it to a list containing
a single new `RTCRtpEncodingParameters` dictionary, and if
kind is `"video"`, add a
`scaleResolutionDownBy` member with the
value `1.0` to that dictionary.


Note
`RTCRtpEncodingParameters` dictionaries contain
`active` members whose values are
`true` by default.




- Candidate Correction 13: Rollback restores ridless encoding trounced by sRD(simulcastOffer). (PR #2797) Show Current and Future Show Current Show Future


Let sender have a
[[LastStableRidlessSendEncodings]] internal slot
initialized to `null`.




-


Let sender have a [[SendCodecs]] internal
slot, representing a list of `RTCRtpCodecParameters`
dictionaries, and initialized to an empty list.




-


Let sender have a
[[LastReturnedParameters]] internal slot, which will
be used to match `getParameters` and
`setParameters` transactions.




-


Return sender .







```webidl
WebIDL [ Exposed=Window ]
interface `RTCRtpSender` {
readonly attribute MediaStreamTrack? `track`;
readonly attribute `RTCDtlsTransport`? `transport`;
static `RTCRtpCapabilities`? `getCapabilities`( DOMString kind );
Promise <undefined> `setParameters`( `RTCRtpSendParameters` parameters ,
optional `RTCSetParameterOptions` setParameterOptions = {});
`RTCRtpSendParameters` `getParameters`();
Promise <undefined> `replaceTrack`( MediaStreamTrack? withTrack );
undefined `setStreams`( MediaStream ... streams );
Promise <`RTCStatsReport`> `getStats`();
};
```
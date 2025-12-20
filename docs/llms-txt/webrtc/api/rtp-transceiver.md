# RTCRtpTransceiver

The `RTCRtpTransceiver` interface represents a combination of an
`RTCRtpSender` and an `RTCRtpReceiver` that share a common media stream "identification-tag". As defined in [ RFC9429 ] (section 3.4.1.) , an `RTCRtpTransceiver` is said
to be associated with a media description if its
"mid" property is non-null and matches a media stream "identification-tag" in the media description; otherwise it
is said to be disassociated with that media description.


Note


A `RTCRtpTransceiver` may become associated with a new pending
description in RFC9429 while still being disassociated with the
current description. This may happen in check if negotiation is needed.





The transceiver kind of an `RTCRtpTransceiver` is
defined by the kind of the associated `RTCRtpReceiver`'s
`MediaStreamTrack` object.




To create an RTCRtpTransceiver with an `RTCRtpReceiver`
object, receiver , `RTCRtpSender` object,
sender , and an `RTCRtpTransceiverDirection` value,
direction , run the following steps:





-


Let transceiver be a new `RTCRtpTransceiver` object.




-


Let transceiver have a [[Sender]] internal
slot, initialized to sender .




-


Let transceiver have a [[Receiver]]
internal slot, initialized to receiver .




-


Let transceiver have a [[Stopping]]
internal slot, initialized to `false`.




-


Let transceiver have a [[Stopped]]
internal slot, initialized to `false`.




-


Let transceiver have a [[Direction]]
internal slot, initialized to direction .




-


Let transceiver have a [[Receptive]]
internal slot, initialized to `false`.




-


Let transceiver have a
[[CurrentDirection]] internal slot, initialized to
`null`.




-


Let transceiver have a [[FiredDirection]]
internal slot, initialized to `null`.




-


Let transceiver have a [[PreferredCodecs]]
internal slot, initialized to an empty list.




-


Let transceiver have a [[JsepMid]]
internal slot, initialized to `null`. This is the
"RtpTransceiver mid property" defined in [ RFC9429 ] (section 5.2.1. and section 5.3.1.) , and is only
modified there.




-


Let transceiver have a [[Mid]] internal
slot, initialized to `null`.




-


Return transceiver .





Note
Creating a transceiver does not create the underlying
`RTCDtlsTransport` and `RTCIceTransport` objects. This will only
occur as part of the process of setting a session description.



```webidl
WebIDL [ Exposed=Window ]
interface `RTCRtpTransceiver` {
readonly attribute DOMString? `mid`;
[ SameObject ] readonly attribute `RTCRtpSender` `sender`;
[ SameObject ] readonly attribute `RTCRtpReceiver` `receiver`;
attribute `RTCRtpTransceiverDirection` `direction`;
readonly attribute `RTCRtpTransceiverDirection`? `currentDirection`;
undefined `stop`();
undefined `setCodecPreferences`( sequence <`RTCRtpCodec`> codecs );
};
```
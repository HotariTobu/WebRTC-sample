# DTMF

This section describes an interface on `RTCRtpSender` to send DTMF
(phone keypad) values across an `RTCPeerConnection`. Details of how
DTMF is sent to the other peer are described in [ RFC7874 ].


7.1
RTCRtpSender Interface Extensions




The Peer-to-peer DTMF API extends the `RTCRtpSender` interface as
described below.




```webidl
WebIDL ` partial interface RTCRtpSender` {
readonly attribute `RTCDTMFSender`? `dtmf`;
};
```



Attributes



**
`dtmf` of type `RTCDTMFSender` , readonly, nullable
**





On getting, the `dtmf` attribute returns the value of the
`[[Dtmf]]` internal slot, which represents a
`RTCDTMFSender` which can be used to send DTMF, or
`null` if unset. The `[[Dtmf]]` internal
slot is set when the kind of an `RTCRtpSender`'s
`[[SenderTrack]]` is `"audio"`.








7.2
`RTCDTMFSender`




To create an RTCDTMFSender , the user agent *MUST* run the
following steps:





-


Let dtmf be a newly created `RTCDTMFSender` object.




-


Let dtmf have a [[Duration]] internal
slot.




-


Let dtmf have a [[InterToneGap]] internal
slot.




-


Let dtmf have a [[ToneBuffer]] internal
slot.







```webidl
WebIDL [ Exposed=Window ]
interface `RTCDTMFSender` : EventTarget {
undefined `insertDTMF`( DOMString tones , optional unsigned long duration = 100, optional unsigned long interToneGap = 70);
attribute EventHandler `ontonechange`;
readonly attribute boolean `canInsertDTMF`;
readonly attribute DOMString `toneBuffer`;
};
```



Attributes



**
`ontonechange` of type EventHandler
**





The event type of this event handler is `tonechange`.





**
`canInsertDTMF` of type boolean , readonly
**





Whether the `RTCDTMFSender` dtmfSender is
capable of sending DTMF. On getting, the user agent *MUST*
return the result of running determine if DTMF can be sent for dtmfSender .





**
`toneBuffer` of type
DOMString , readonly
**





The `toneBuffer` attribute *MUST* return a list of the tones
remaining to be played out. For the syntax, content, and
interpretation of this list, see `insertDTMF`.








Methods



**
`insertDTMF`
**





An `RTCDTMFSender` object's `insertDTMF` method is used
to send DTMF tones.




The tones parameter is treated as a series o
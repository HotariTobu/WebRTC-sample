# ICE Candidates

This interface describes an ICE candidate, described in [ RFC5245 ]
Section 2. Other than `candidate`,
`sdpMid`,
`sdpMLineIndex`, and
`usernameFragment`, the remaining attributes
are derived from parsing the `candidate`
member in candidateInitDict , if it is well formed.



Candidate Addition 16: Add RTCIceCandidate.relayProtocol (PR #2763) Candidate Addition 23: Add RTCIceCandidate.url (PR #2773) Show Current and Future Show Current Show Future
```webidl
[Exposed=Window]
interface RTCIceCandidate {
constructor(optional RTCIceCandidateInit candidateInitDict = {});
readonly attribute DOMString candidate;
readonly attribute DOMString? sdpMid;
readonly attribute unsigned short? sdpMLineIndex;
readonly attribute DOMString? foundation;
readonly attribute RTCIceComponent? component;
readonly attribute unsigned long? priority;
readonly attribute DOMString? address;
readonly attribute RTCIceProtocol? protocol;
readonly attribute unsigned short? port;
readonly attribute RTCIceCandidateType? type;
readonly attribute RTCIceTcpCandidateType? tcpType;
readonly attribute DOMString? relatedAddress;
readonly attribute unsigned short? relatedPort;
readonly attribute DOMString? usernameFragment;
readonly attribute RTCIceServerTransportProtocol? relayProtocol;
readonly attribute DOMString? url;
RTCIceCandidateInit toJSON();
};
```



Constructor



**
`constructor()`
**





The `RTCIceCandidate()` constructor
takes a dictionary argument, candidateInitDict ,
whose content is used to initialize the new
`RTCIceCandidate` object.




When invoked, run the following steps:





- If both
the `sdpMid` and
`sdpMLineIndex` members of
candidateInitDict are `null`, throw a `TypeError`.


-


Return the result of creating an RTCIceCandidate
with candidateInitDict .







To create an
RTCIceCandidate with a candidateInitDict
dictionary, run the following steps:





- Let iceCandidate be a newly created
`RTCIceCandidate` object.


- Create internal slots for the following attributes of
iceCandidate , initilized to `null`:
`foundation`, `component`, `priority`, `address`,
`protocol`, `port`, `type`, `tcpType`,
`relatedAddress`, and `relatedPort`.


- Create internal slots for the following attributes of
iceCandidate , initilized to their namesakes in
candidateInitDict : `candidate`, `sdpMid`,
`sdpMLineIndex`, `usernameFragment`.


- Let candidate be the
`candidate` dictionary member of
candidateInitDict . If candidate is
not an empty string, run the following steps:



- Parse candidate using the `candidate-attribute` grammar.


- If parsing of `candidate-attribute` has failed,
abort these steps.


- If any field in the parse result represents an
invalid value for the corresponding attribute in
iceCandidate , abort these steps.


- Set the corresponding internal slots in
iceCandidate to the field values of the
parsed result.





- Return iceCandidate .



Note


The constructor for `RTCIceCandidate` only does basic
parsing and type checking for the dictionary members in
candidateInitDict . Detailed validation on the
well-formedness of `candidate`,
`sdpMid`,
`sdpMLineIndex`,
`usernameFragment` with the
corresponding session description is done when passing
the <a data-xref-type="_IDL_" data-link-type="idl" data-lt="RTCIce
# Statistics

8.1
Introduction




The basic statistics model is that the browser maintains a set of
statistics for monitored objects, in the form of stats objects.




A group of related objects may be referenced by a selector . The selector may, for example, be a
`MediaStreamTrack`. For a track to be a valid selector, it *MUST* be
a `MediaStreamTrack` that is sent or received by the
`RTCPeerConnection` object on which the stats request was issued.
The calling Web application provides the selector to the
`getStats``()` method and the browser emits (in the
JavaScript) a set of statistics that are relevant to the selector,
according to the stats selection algorithm. Note that that
algorithm takes the sender or receiver of a selector.





The statistics returned in stats objects are designed in such a
way that repeated queries can be linked by the `RTCStats`
`id` dictionary member. Thus, a Web application can make
measurements over a given time period by requesting measurements at
the beginning and end of that period.




With a few exceptions, monitored objects, once created, exist
for the duration of their associated `RTCPeerConnection`. This
ensures statistics from them are available in the result from
`getStats``()` even past the associated peer
connection being `close`d.





Only a few monitored objects have shorter
lifetimes . Statistics from these objects are no longer available
in subsequent getStats() results. The object descriptions in
[ WEBRTC-STATS ] describe when these monitored objects are deleted.



8.2
RTCPeerConnection Interface Extensions




The Statistics API extends the `RTCPeerConnection` interface as
described below.




```webidl
WebIDL ` partial interface RTCPeerConnection` {
Promise <`RTCStatsReport`> `getStats`(optional MediaStreamTrack? selector = null);
};
```



Methods



**

getStats
**






Gathers stats for the given selector and reports the
result asynchronously.




When the `getStats``()` method is invoked, the user agent
*MUST* run the following steps:





-


Let selectorArg be the method's first
argument.




-


Let connection be the `RTCPeerConnection`
object on which the method was invoked.




-


If selectorArg is `null`, let
selector be `null`.




-


If selectorArg is a `MediaStreamTrack` let
selector be an `RTCRtpSender` or
`RTCRtpReceiver` on connection which
`track` attribute matches
selectorArg . If no such sender or receiver
exists, or if more than one sender or receiver fit this
criteria, return a promise rejected with a newly created `InvalidAccessError`.




-


Let p be a new promise.





-


Run the following steps in parallel:





-


Gather the stats indicated by selector
according to the stats selection algorithm.




-


Queue a global task on the networking task source given the
current realm's global object as global to resolve
p with the resulting `RTCStatsReport` object,
containing the gathered stats.







-


Return p .











8.3
`RTCStatsReport` Object




The `getStats``()` method delivers a successful
result in the form of an `RTCStatsReport` object. An
`RTCStatsReport` object is a map between strings that identify the
inspected objects (`id` attribute in `RTCStats`
instances), and their corresponding `RTCStats`-derived
dictionaries.




An `RTCStatsReport` may be composed of several `RTCStats`-derived
dictionaries, each reporting stats for one underlying object that the
implementation thinks is relevant for the selector. One
achieves the total for the selector by summing over all the
stats of a certain type; for instance, if an `RTCRtpSender` uses
multiple SSRCs to carry its track over the network, the
`RTCStatsReport` may contain one `RTCStats`-derived dictionary
per SSRC (which can be distinguished by the value of the
`ssrc` stats attribute).




```webidl
WebIDL [ Exposed=Window ]
interface `RTCStatsReport` {
readonly maplike <DOMString, object >;
};
```



Use these to retrieve the various dictionaries descended from
`RTCStats` that this stats report is composed of. The set of
supported property names [ WEBIDL ] is defined as the ids of all
the `RTCStats`-derived dictionaries that have been generated for
this stats report.




8.4
`RTCStats` Dictionary




An `RTCStats` dictionary represents the stats object
constructed by inspecting a specific monitored object. The
`RTCStats` dictionary is a base type that specifies as set of
default attributes, such as `timestamp` and
`type`. Specific stats are added by extending the
`RTCStats` dictionary.




Note that while stats names are standardized, any given
implementation may be using experimental values or values not yet
known to the Web application. Thus, applications *MUST* be prepared to
deal with unknown stats.





Statistics need to be synchronized with each other in order to yield
reasonable values in computation; for instance, if
`bytesSent` and
`packetsSent` are both reported, they both
need to be reported over the same interval, so that "average packet
size" can be computed as "bytes / packets" - if the intervals are
different, this will yield errors. Thus implementations *MUST* return
synchronized values for all stats in an `RTCStats`-derived
dictionary.




```webidl
WebIDL ` dictionary RTCStats` {
required DOMHighResTimeStamp `timestamp`;
required RTCStatsType `type`;
required DOMString `id`;
};
```



Dictionary `RTCStats` Members



**
<dfn data-idl="field" data-export="" data-dfn-type="dict-member" id="dom-rtcstats-timestamp" data-title="timestamp" data-dfn-for="RTCStats" data-type="DOMHighResTimeStamp" tabindex="0" aria-h
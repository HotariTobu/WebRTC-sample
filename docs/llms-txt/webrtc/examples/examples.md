# Examples

*This section is non-normative.*


10.1
Simple Peer-to-peer Example





When two peers decide they are going to set up a connection to each
other, they both go through these steps. The STUN/TURN server
configuration describes a server they can use to get things like
their public IP address or to set up NAT traversal. They also have
to send data for the signaling channel to each other using the same
out-of-band mechanism they used to establish that they were going
to communicate in the first place.




Example 9

```
const signaling = new SignalingChannel (); // handles JSON.stringify/parse
const constraints = { audio : true , video : true };
const configuration = { iceServers : [{ urls : 'stun:stun.example.org' }]};
const pc = new RTCPeerConnection (configuration);

// send any ice candidates to the other peer
pc. onicecandidate = ( {candidate} ) => signaling. send ({candidate});

// let the "negotiationneeded" event trigger offer generation
pc. onnegotiationneeded = async () => {
try {
await pc. setLocalDescription ();
// send the offer to the other peer
signaling. send ({ description : pc. localDescription });
} catch (err) {
console . error (err);
}
};

pc. ontrack = ( {track, streams} ) => {
// once media for a remote track arrives, show it in the remote video element
track. onunmute = () => {
// don't set srcObject again if it is already set.
if (remoteView. srcObject ) return ;
remoteView. srcObject = streams[ 0 ];
};
};

// call start() to initiate
function start ( ) {
addCameraMic ();
}

// add camera and microphone to connection
async function addCameraMic ( ) {
try {
// get a local stream, show it in a self-view and add it to be sent
const stream = await navigator. mediaDevices . getUserMedia (constraints);
for ( const track of stream. getTracks ()) {
pc. addTrack (track, stream);
}
selfView. srcObject = stream;
} catch (err) {
console . error (err);
}
}

signaling. onmessage = async ({ data : {description, candidate}}) => {
try {
if (description) {
await pc. setRemoteDescription (description);
// if we got an offer, we need to reply with an answer
if (description. type == 'offer' ) {
if (!selfView. srcObject ) {
// blocks negotiation on permission (not recommended in production code)
await addCameraMic ();
}
await pc. setLocalDescription ();
signaling. send ({ description : pc. localDescription });
}
} else if (candidate) {
await pc. addIceCandidate (candidate);
}
} catch (err) {
console . error (err);
}
};
```




10.2
Advanced Peer-to-peer Example with Warm-up





When two peers decide they are going to set up a connection to each
other and want to have the ICE, DTLS, and media connections "warmed
up" such that they are ready to send and receive media immediately,
they both go through these steps.




Example 10

```
const signaling = new SignalingChannel (); // handles JSON.stringify/parse
const constraints = { audio : true , video : true };
const configuration = { iceServers : [{ urls : 'stun:stun.example.org' }]};
let pc;
let audio;
let video;
let started = false ;

// Call warmup() before media is ready, to warm-up ICE, DTLS, and media.
async function warmup ( isAnswerer ) {
pc = new RTCPeerConnection (configuration);
if (!isAnswerer) {
audio = pc. addTransceiver ( 'audio' );
video = pc. addTransceiver ( 'video' );
}

// send any ice candidates to the other peer
pc. onicecandidate = ( {candidate} ) => signaling. send ({candidate});

// let the "negotiationneeded" event trigger offer generation
pc. onnegotiationneeded = async () => {
try {
await pc. setLocalDescription ();
// send the offer to the other peer
signaling. send ({ description : pc. localDescription });
} catch (err) {
console . error (err);
}
};

pc. ontrack = async ({track, transceiver}) => {
try {
// once media for the remote track arrives, show it in the video element
event. track . onunmute = () => {
// don't set srcObject again if it is already set.
if (!remoteView. srcObject ) {
remoteView. srcObject = new MediaStream ();
}
remoteView. srcObject . addTrack (track);
}

if (isAnswerer) {
if (track. kind == 'audio' ) {
audio = transceiver;
} else if (track. kind == 'video' ) {
video = transceiver;
}
if (started) await addCameraMicWarmedUp ();
}
} catch (err) {
console . error (err);
}
};

try {
// get a local stream, show it in a self-view and add it to be sent
selfView. srcObject = await navigator. mediaDevices . getUserMedia (constraints);
if (started) await addCameraMicWarmedUp ();
} catch (err) {
console . error (err);
}
}

// call start() after warmup() to begin transmitting media from both ends
function start ( ) {
signaling. send ({ start : true });
signaling. onmessage ({ data : { start : true }});
}

// add camera and microphone to already warmed-up connection
async function addCameraMicWarmedUp ( ) {
const stream = selfView. srcObject ;
if (audio && video && stream) {
await Promise . all ([
audio. sender . replaceTrack (stream. getAudioTracks ()[ 0 ]),
video. sender . replaceTrack (stream. getVideoTracks ()[ 0 ]),
]);
}
}

signaling. onmessage = async ({ data : {start, description, candidate}}) => {
if (!pc) warmup ( true );

try {
if (start) {
started = true ;
await addCameraMicWarmedUp ();
} else if (description) {
await pc. setRemoteDescription (description);
// if we got an offer, we need to reply with an answer
if (description. type == 'offer' ) {
await pc. setLocalDescription ();
signaling. send ({ description : pc. localDescription });
}
} else {
await pc. addIceCandidate (candidate);
}
} catch (err) {
console . error (err);
}
};
```




10.3
Simulcast Example





A client wants to send multiple RTP encodings (simulcast) to a
server.




Example 11

```
const signaling = new SignalingChannel (); // handles JSON.stringify/parse
const constraints = { audio : true , video : true };
const configuration = { 'iceServers' : [{ 'urls' : 'stun:stun.example.org' }]};
let pc;

// call start() to initiate
async function start ( ) {
pc = new RTCPeerConnection (configuration);

// let the "negotiationneeded" event trigger offer generation
pc. onnegotiationneeded = async () => {
try {
await pc. setLocalDescription ();
// send the offer to the other peer
signaling. send ({ description : pc. localDescription });
} catch (err) {
console . error (err);
}
};

try {
// get a local stream, show it in a self-view and add it to be sent
const stream = await navigator. mediaDevices . getUserMedia (constraints);
selfView. srcObject = stream;
pc. addTransceiver (stream. getAudioTracks ()[ 0 ], { direction : 'sendonly' });
pc. addTransceiver (stream. getVideoTracks ()[ 0 ], {
direction : 'sendonly' ,
sendEncodings : [
{ rid : 'q' , scaleResolutionDownBy : 4.0 }
{ rid : 'h' , scaleResolutionDownBy : 2.0 },
{ rid : 'f' },
]
});
} catch (err) {
console . error (err);
}
}

signaling. onmessage = async ({ data : {description, candidate}}) => {
try {
if (description) {
await pc. setRemoteDescription (description);
// if we got an offer, we need to reply with an answer
if (description. type == 'offer' ) {
await pc. setLocalDescription ();
signaling. send ({ description : pc. localDescription });
}
} else if (candidate) {
await pc. addIceCandidate (candidate);
}
} catch (err) {
console . error (err);
}
};
```




10.4
Peer-to-peer Data Example





This example shows how to create an `RTCDataChannel` object and
perform the offer/answer exchange required to connect the channel
to the other peer. The `RTCDataChannel` is used in the context of
a simple chat application using an `input` field for
user input.




Example 12

```
const signaling = new SignalingChannel (); // handles JSON.stringify/parse
const configuration = { iceServers : [{ urls : 'stun:stun.example.org' }]};
let pc, channel;

// call start() to initiate
function start ( ) {
pc = new RTCPeerConnection (configuration);

// send any ice candidates to the other peer
pc. onicecandidate = ( {candidate} ) => signaling. send ({candidate});

// let the "negotiationneeded" event trigger offer generation
pc. onnegotiationneeded = async () => {
try {
await pc. setLocalDescription ();
// send the offer to the other peer
signaling. send ({ description : pc. localDescription });
} catch (err) {
console . error (err);
}
};

// create data channel and setup chat using "negotiated" pattern
channel = pc. createDataChannel ( 'chat' , { negotiated : true , id : 0 });
channel. onopen = () => input. disabled = false ;
channel. onmessage = ( {data} ) => showChatMessage (data);

input. onkeydown = ( {key} ) => {
if (key != 'Enter' ) return ;
channel. send (input. value );
}
}

signaling. onmessage = async ({ data : {description, candidate}}) => {
if (!pc) start ();

try {
if (description) {
await pc. setRemoteDescription (description);
// if we got an offer, we need to reply with an answer
if (description. type == 'offer' ) {
await pc. setLocalDescription ();
signaling. send ({ description : pc. localDescription });
}
} else if (candidate) {
await pc. addIceCandidate (candidate);
}
} catch (err) {
console . error (err);
}
};
```




10.5
Call Flow Browser to Browser




This shows an example of one possible call flow between two browsers.
This does not show the procedure to get access to local media or
every callback that gets fired but instead tries to reduce it down to
only show the key events and messages.








10.6
DTMF Example




Examples assume that sender is an `RTCRtpSender`.




Sending the DTMF signal "1234" with 500 ms duration per tone:




Example 13

```
if (sender. dtmf . canInsertDTMF ) {
const duration = 500 ;
sender. dtmf . insertDTMF ( '1234' , duration);
} else {
console . log ( 'DTMF function not available' );
}
```




Send the DTMF signal "123" and abort after sending "2".




Example 14

```
async function sendDTMF ( ) {
if (sender. dtmf . canInsertDTMF ) {
sender. dtmf . insertDTMF ( '123' );
await new Promise ( r => sender. dtmf . ontonechange = e => e. tone == '2' && r ());
// empty the buffer to not play any tone after "2"
sender. dtmf . insertDTMF ( '' );
} else {
console . log ( 'DTMF function not available' );
}
}
```




Send the DTMF signal "1234", and light up the active key using
`lightKey(key)` while the tone is playing
(assuming that `lightKey("")` will darken
all the keys):




Example 15

```
const wait = ms => new Promise ( resolve => setTimeout (resolve, ms));

if (sender. dtmf . canInsertDTMF ) {
const duration = 500 ; // ms
sender. dtmf . insertDTMF (sender. dtmf . toneBuffer + '1234' , duration);
sender. dtmf . ontonechange = async ({tone}) => {
if (!tone) return ;
lightKey (tone); // light up the key when playout starts
await wait (duration);
lightKey ( '' ); // turn off the light after tone duration
};
} else {
console . log ( 'DTMF function not available' );
}
```




It is always safe to append to the tone buffer. This example appends
before any tone playout has started as well as during playout.




Example 16

```
if (sender. dtmf . canInsertDTMF ) {
sender. dtmf . insertDTMF ( '123' );
// append more tones to the tone buffer before playout has begun
sender. dtmf . insertDTMF (sender. dtmf . toneBuffer + '456' );

sender. dtmf . ontonechange = ( {tone} ) => {
// append more tones when playout has begun
if (tone != '1' ) return ;
sender. dtmf . insertDTMF (sender. dtmf . toneBuffer + '789' );
};
} else {
console . log ( 'DTMF function not available' );
}
```




Send a 1-second "1" tone followed by a 2-second "2" tone:




Example 17

```
if (sender. dtmf . canInsertDTMF ) {
sender. dtmf . ontonechange = ( {tone} ) => {
if (tone == '1' ) {
sender. dtmf . insertDTMF (sender. dtmf . toneBuffer + '2' , 2000 );
}
};
sender. dtmf . insertDTMF (sender. dtmf . toneBuffer + '1' , 1000 );
} else {
console . log ( 'DTMF function not available' );
}
```



10.7
Perfect Negotiation Example




Perfect negotiation is a recommended pattern to manage negotiation
transparently, abstracting this asymmetric task away from the rest of
an application. This pattern has advantages over one side always
being the offerer, as it lets applications operate on both peer
connection objects simultaneously without risk of glare (an offer
coming in outside of "`stable`" state). The rest
of the application may use any and all modification methods and
attributes, without worrying about signaling state races.




It designates different roles to the two peers, with behavior to
resolve signaling collisions between them:





-


The polite peer uses rollback to avoid collision with
an incoming offer.




-


The impolite peer ignores an incoming offer when this
would collide with its own.







Together, they manage signaling for the rest of the application in a
manner that doesn't deadlock. The example assumes a
polite boolean variable indicating the designated role:




Example 18

const signaling = new SignalingChannel (); // handles JSON.stringify/parse
const constraints = { audio : true , video : true };
const configuration = { iceServers : [{<span class="hljs-attr
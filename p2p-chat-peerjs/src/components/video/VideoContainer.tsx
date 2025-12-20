import { useAtomValue } from 'jotai';
import { mediaConnectionAtom } from '@/atoms';
import { useMediaStream, useMediaCall, useDataConnection, useNotifications } from '@/hooks';
import { VideoPlayer } from './VideoPlayer';
import { VideoControls } from './VideoControls';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui';

export function VideoContainer() {
  const mediaConnection = useAtomValue(mediaConnectionAtom);
  const {
    localStream,
    remoteStream,
    isVideoEnabled,
    isAudioEnabled,
    isCameraActive,
    startLocalStream,
    stopLocalStream,
    toggleVideo,
    toggleAudio,
  } = useMediaStream();
  const { isInCall, call, hangUp, answer } = useMediaCall();
  const { remotePeerId, isConnected } = useDataConnection();
  const { success, error } = useNotifications();

  const handleStartCamera = async () => {
    try {
      await startLocalStream();
      success('Camera started');
    } catch {
      error('Failed to start camera');
    }
  };

  const handleStopCamera = () => {
    stopLocalStream();
    if (isInCall) {
      hangUp();
    }
    success('Camera stopped');
  };

  const handleCall = () => {
    if (remotePeerId && localStream) {
      call(remotePeerId, localStream);
      success('Calling...');
    }
  };

  const handleHangUp = () => {
    hangUp();
    success('Call ended');
  };

  // Handle incoming call
  const handleAnswerCall = () => {
    if (mediaConnection && localStream) {
      answer(mediaConnection, localStream);
      success('Call answered');
    }
  };

  const hasIncomingCall = mediaConnection && !isInCall && !mediaConnection.open;

  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">Video Call</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Video Grid */}
        <div className="grid grid-cols-2 gap-2">
          <VideoPlayer
            stream={localStream}
            muted
            label="You"
            className="aspect-video"
          />
          <VideoPlayer
            stream={remoteStream}
            label="Remote"
            className="aspect-video"
          />
        </div>

        {/* Incoming Call Alert */}
        {hasIncomingCall && (
          <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
            <span className="text-sm">Incoming call from {mediaConnection.peer}</span>
            <button
              onClick={handleAnswerCall}
              className="px-3 py-1 text-sm bg-green-500 text-white rounded hover:bg-green-600"
            >
              Answer
            </button>
          </div>
        )}

        {/* Controls */}
        <VideoControls
          isVideoEnabled={isVideoEnabled}
          isAudioEnabled={isAudioEnabled}
          isCameraActive={isCameraActive}
          isInCall={isInCall}
          onToggleVideo={toggleVideo}
          onToggleAudio={toggleAudio}
          onStartCamera={handleStartCamera}
          onStopCamera={handleStopCamera}
          onCall={handleCall}
          onHangUp={handleHangUp}
          canCall={isConnected && !!remotePeerId}
        />
      </CardContent>
    </Card>
  );
}

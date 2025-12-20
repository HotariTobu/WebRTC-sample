import { Card } from '@/components/ui/card';
import { LocalVideo } from './LocalVideo';
import { RemoteVideo } from './RemoteVideo';
import { VideoControls } from './VideoControls';
import { useWebRTCContext } from '@/contexts/WebRTCContext';

export function VideoContainer() {
  const {
    localStream,
    remoteStream,
    isAudioEnabled,
    isVideoEnabled,
    isConnected,
    toggleAudio,
    toggleVideo,
    hangUp,
    mediaError,
  } = useWebRTCContext();

  return (
    <Card className="grid h-full overflow-hidden p-0 [grid-template-areas:'video'] [&>*]:[grid-area:video]">
      {/* Remote video (main view) - fills entire card */}
      <div className="z-0 h-full w-full bg-black">
        <RemoteVideo stream={remoteStream} />
      </div>

      {/* Overlay layer */}
      <div className="pointer-events-none z-10 flex flex-col">
        {/* Top: Error message */}
        <div className="p-4">
          {mediaError && (
            <div className="pointer-events-auto inline-block rounded-md bg-destructive/90 px-3 py-2 text-sm text-destructive-foreground">
              {mediaError}
            </div>
          )}
        </div>

        {/* Middle: Spacer */}
        <div className="flex-1" />

        {/* Bottom: Local video */}
        <div className="flex justify-end px-4 pb-2">
          <div className="pointer-events-auto h-32 w-48 overflow-hidden rounded-lg border-2 border-background shadow-lg">
            <LocalVideo stream={localStream} />
          </div>
        </div>

        {/* Video controls */}
        <div className="pointer-events-auto bg-gradient-to-t from-black/70 to-transparent">
          <VideoControls
            isAudioEnabled={isAudioEnabled}
            isVideoEnabled={isVideoEnabled}
            isConnected={isConnected}
            onToggleAudio={toggleAudio}
            onToggleVideo={toggleVideo}
            onHangUp={hangUp}
          />
        </div>
      </div>
    </Card>
  );
}

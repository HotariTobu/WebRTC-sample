import { Button } from '@/components/ui/button';
import {
  MicIcon,
  MicOffIcon,
  VideoIcon,
  VideoOffIcon,
  PhoneOffIcon,
} from '@/components/icons';

interface VideoControlsProps {
  isAudioEnabled: boolean;
  isVideoEnabled: boolean;
  isConnected: boolean;
  onToggleAudio: () => void;
  onToggleVideo: () => void;
  onHangUp: () => void;
}

export function VideoControls({
  isAudioEnabled,
  isVideoEnabled,
  isConnected,
  onToggleAudio,
  onToggleVideo,
  onHangUp,
}: VideoControlsProps) {
  return (
    <div className="flex items-center justify-center gap-4 p-4">
      <Button
        variant={isAudioEnabled ? 'secondary' : 'destructive'}
        size="lg"
        onClick={onToggleAudio}
        className="h-12 w-12 rounded-full p-0 shadow-lg"
        title={isAudioEnabled ? 'Mute microphone' : 'Unmute microphone'}
      >
        {isAudioEnabled ? (
          <MicIcon className="h-5 w-5" />
        ) : (
          <MicOffIcon className="h-5 w-5" />
        )}
      </Button>

      <Button
        variant={isVideoEnabled ? 'secondary' : 'destructive'}
        size="lg"
        onClick={onToggleVideo}
        className="h-12 w-12 rounded-full p-0 shadow-lg"
        title={isVideoEnabled ? 'Turn off camera' : 'Turn on camera'}
      >
        {isVideoEnabled ? (
          <VideoIcon className="h-5 w-5" />
        ) : (
          <VideoOffIcon className="h-5 w-5" />
        )}
      </Button>

      {isConnected && (
        <Button
          variant="destructive"
          size="lg"
          onClick={onHangUp}
          className="h-12 w-12 rounded-full p-0 shadow-lg"
          title="End call"
        >
          <PhoneOffIcon className="h-5 w-5" />
        </Button>
      )}
    </div>
  );
}

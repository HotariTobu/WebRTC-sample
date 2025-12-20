import { Video, VideoOff, Mic, MicOff, Phone, PhoneOff, Camera, CameraOff } from 'lucide-react';
import { Button } from '@/components/ui';

interface VideoControlsProps {
  isVideoEnabled: boolean;
  isAudioEnabled: boolean;
  isCameraActive: boolean;
  isInCall: boolean;
  onToggleVideo: () => void;
  onToggleAudio: () => void;
  onStartCamera: () => void;
  onStopCamera: () => void;
  onCall: () => void;
  onHangUp: () => void;
  canCall: boolean;
}

export function VideoControls({
  isVideoEnabled,
  isAudioEnabled,
  isCameraActive,
  isInCall,
  onToggleVideo,
  onToggleAudio,
  onStartCamera,
  onStopCamera,
  onCall,
  onHangUp,
  canCall,
}: VideoControlsProps) {
  return (
    <div className="flex items-center justify-center gap-2 p-4">
      {/* Camera Start/Stop */}
      <Button
        variant={isCameraActive ? 'destructive' : 'default'}
        size="icon"
        onClick={isCameraActive ? onStopCamera : onStartCamera}
        title={isCameraActive ? 'Stop camera' : 'Start camera'}
      >
        {isCameraActive ? <CameraOff className="h-4 w-4" /> : <Camera className="h-4 w-4" />}
      </Button>

      {/* Video Toggle */}
      <Button
        variant={isVideoEnabled ? 'secondary' : 'outline'}
        size="icon"
        onClick={onToggleVideo}
        disabled={!isCameraActive}
        title={isVideoEnabled ? 'Turn off video' : 'Turn on video'}
      >
        {isVideoEnabled ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
      </Button>

      {/* Audio Toggle */}
      <Button
        variant={isAudioEnabled ? 'secondary' : 'outline'}
        size="icon"
        onClick={onToggleAudio}
        disabled={!isCameraActive}
        title={isAudioEnabled ? 'Mute' : 'Unmute'}
      >
        {isAudioEnabled ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
      </Button>

      {/* Call/Hang Up */}
      {isInCall ? (
        <Button
          variant="destructive"
          size="icon"
          onClick={onHangUp}
          title="Hang up"
        >
          <PhoneOff className="h-4 w-4" />
        </Button>
      ) : (
        <Button
          variant="default"
          size="icon"
          onClick={onCall}
          disabled={!canCall || !isCameraActive}
          title="Start call"
        >
          <Phone className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}

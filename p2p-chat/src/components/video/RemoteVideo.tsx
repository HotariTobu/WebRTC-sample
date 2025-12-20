import { Video } from './Video';

interface RemoteVideoProps {
  stream: MediaStream | null;
}

export function RemoteVideo({ stream }: RemoteVideoProps) {
  return (
    <Video
      stream={stream}
      placeholder="Waiting for remote video..."
      placeholderClassName="bg-black text-muted-foreground"
    />
  );
}

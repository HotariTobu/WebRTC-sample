import { Video } from './Video';

interface LocalVideoProps {
  stream: MediaStream | null;
}

export function LocalVideo({ stream }: LocalVideoProps) {
  return (
    <Video
      stream={stream}
      muted
      mirrored
      placeholder="Camera off"
      placeholderClassName="bg-muted text-muted-foreground"
    />
  );
}

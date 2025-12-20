import { useEffect, useRef } from 'react';

interface LocalVideoProps {
  stream: MediaStream | null;
}

export function LocalVideo({ stream }: LocalVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  if (!stream) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-muted text-muted-foreground">
        <p className="text-sm">Camera off</p>
      </div>
    );
  }

  return (
    <video
      ref={videoRef}
      autoPlay
      muted
      playsInline
      className="h-full w-full object-cover"
      style={{ transform: 'scaleX(-1)' }} // Mirror effect
    />
  );
}

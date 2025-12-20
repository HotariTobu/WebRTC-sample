import { useEffect, useRef } from 'react';

interface RemoteVideoProps {
  stream: MediaStream | null;
}

export function RemoteVideo({ stream }: RemoteVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  if (!stream) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-black text-muted-foreground">
        <p>Waiting for remote video...</p>
      </div>
    );
  }

  return (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      className="h-full w-full object-cover"
    />
  );
}

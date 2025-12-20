import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

interface VideoProps {
  /** MediaStream to display */
  stream: MediaStream | null;
  /** Mute the video element (default: false) */
  muted?: boolean;
  /** Mirror the video horizontally (default: false) */
  mirrored?: boolean;
  /** Placeholder text when no stream is available */
  placeholder?: string;
  /** Additional class names for the placeholder container */
  placeholderClassName?: string;
  /** Additional class names for the video element */
  className?: string;
}

/**
 * Generic video component for displaying MediaStream content.
 *
 * @example
 * ```tsx
 * // Local video (mirrored, muted)
 * <Video stream={localStream} muted mirrored placeholder="Camera off" />
 *
 * // Remote video
 * <Video stream={remoteStream} placeholder="Waiting for video..." />
 * ```
 */
export function Video({
  stream,
  muted = false,
  mirrored = false,
  placeholder = 'No video',
  placeholderClassName,
  className,
}: VideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  if (!stream) {
    return (
      <div
        className={cn(
          'flex h-full w-full items-center justify-center',
          placeholderClassName
        )}
      >
        <p className="text-sm">{placeholder}</p>
      </div>
    );
  }

  return (
    <video
      ref={videoRef}
      autoPlay
      muted={muted}
      playsInline
      className={cn('h-full w-full object-cover', className)}
      style={mirrored ? { transform: 'scaleX(-1)' } : undefined}
    />
  );
}

import { cn } from '@/lib/utils';
import { formatTime } from '@/utils';
import type { ChatMessage } from '@/types';

interface MessageBubbleProps {
  message: ChatMessage;
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const isLocal = message.isLocal;

  return (
    <div
      className={cn(
        'flex flex-col max-w-[80%]',
        isLocal ? 'ml-auto items-end' : 'mr-auto items-start'
      )}
    >
      <div
        className={cn(
          'px-3 py-2 rounded-lg text-sm',
          isLocal
            ? 'bg-primary text-primary-foreground'
            : 'bg-muted text-foreground'
        )}
      >
        {message.content}
      </div>
      <span className="text-xs text-muted-foreground mt-1">
        {formatTime(message.timestamp)}
      </span>
    </div>
  );
}

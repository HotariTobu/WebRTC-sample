import { Copy, Check } from 'lucide-react';
import { useState } from 'react';
import { Button, Badge } from '@/components/ui';
import type { PeerState } from '@/types';

interface PeerIdDisplayProps {
  peerId: string;
  peerState: PeerState;
}

export function PeerIdDisplay({ peerId, peerState }: PeerIdDisplayProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (peerId) {
      await navigator.clipboard.writeText(peerId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const stateColors: Record<PeerState, 'default' | 'secondary' | 'destructive' | 'outline'> = {
    idle: 'outline',
    connecting: 'secondary',
    open: 'default',
    closed: 'outline',
    error: 'destructive',
  };

  return (
    <div className="flex items-center gap-2">
      <Badge variant={stateColors[peerState]}>
        {peerState === 'open' ? 'Online' : peerState}
      </Badge>
      {peerId && (
        <div className="flex items-center gap-1">
          <code className="text-sm bg-muted px-2 py-1 rounded">
            {peerId}
          </code>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={handleCopy}
          >
            {copied ? (
              <Check className="h-3 w-3 text-green-500" />
            ) : (
              <Copy className="h-3 w-3" />
            )}
          </Button>
        </div>
      )}
    </div>
  );
}

import { Button } from '@/components/ui/button';
import { useWebRTCContext } from '@/contexts';
import { useClipboard } from '@/hooks';

export function PeerIdDisplay() {
  const { localPeerId } = useWebRTCContext();
  const { copied, copy } = useClipboard();

  return (
    <div className="flex items-center gap-2">
      <span className="text-sm text-muted-foreground">Your ID:</span>
      <code className="rounded bg-muted px-2 py-1 text-sm font-mono">{localPeerId}</code>
      <Button variant="outline" size="sm" onClick={() => copy(localPeerId)}>
        {copied ? 'Copied!' : 'Copy'}
      </Button>
    </div>
  );
}

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useWebRTCContext } from '@/contexts/WebRTCContext';

export function PeerIdDisplay() {
  const { localPeerId } = useWebRTCContext();
  const [copied, setCopied] = useState(false);

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(localPeerId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <span className="text-sm text-muted-foreground">Your ID:</span>
      <code className="rounded bg-muted px-2 py-1 text-sm font-mono">{localPeerId}</code>
      <Button variant="outline" size="sm" onClick={copyToClipboard}>
        {copied ? 'Copied!' : 'Copy'}
      </Button>
    </div>
  );
}

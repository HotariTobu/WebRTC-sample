import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useClipboard } from '@/hooks';

interface LocalSDPDisplayProps {
  localSDP: string;
}

export function LocalSDPDisplay({ localSDP }: LocalSDPDisplayProps) {
  const { copied, copy } = useClipboard();

  if (!localSDP) {
    return null;
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium">Local SDP (copy this):</label>
        <Button variant="outline" size="sm" onClick={() => copy(localSDP)}>
          {copied ? 'Copied!' : 'Copy'}
        </Button>
      </div>
      <Textarea
        value={localSDP}
        readOnly
        className="h-32 font-mono text-xs"
      />
    </div>
  );
}

import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

interface RemoteSDPInputProps {
  remoteSDP: string;
  hasRemoteDescription: boolean;
  onRemoteSDPChange: (value: string) => void;
  onApply: () => void;
}

export function RemoteSDPInput({
  remoteSDP,
  hasRemoteDescription,
  onRemoteSDPChange,
  onApply,
}: RemoteSDPInputProps) {
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium">Remote SDP (paste here):</label>
      {hasRemoteDescription ? (
        <div className="rounded-md bg-green-500/10 p-3 text-sm text-green-600">
          Remote SDP applied. Click "Create Answer" to respond.
        </div>
      ) : (
        <>
          <Textarea
            value={remoteSDP}
            onChange={(e) => onRemoteSDPChange(e.target.value)}
            placeholder="Paste the remote SDP JSON here..."
            className="h-32 font-mono text-xs"
          />
          <Button
            onClick={onApply}
            disabled={!remoteSDP.trim()}
            className="w-full"
          >
            Apply Remote SDP
          </Button>
        </>
      )}
    </div>
  );
}

import { Button } from '@/components/ui/button';
import { useClipboard } from '@/hooks';

interface IceCandidatesDisplayProps {
  iceCandidates: RTCIceCandidateInit[];
}

export function IceCandidatesDisplay({ iceCandidates }: IceCandidatesDisplayProps) {
  const { copy } = useClipboard();

  if (iceCandidates.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium">
          ICE Candidates ({iceCandidates.length}):
        </label>
        <Button
          variant="outline"
          size="sm"
          onClick={() => copy(JSON.stringify(iceCandidates))}
        >
          Copy All
        </Button>
      </div>
    </div>
  );
}

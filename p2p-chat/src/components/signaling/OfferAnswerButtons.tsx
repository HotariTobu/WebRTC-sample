import { Button } from '@/components/ui/button';

interface OfferAnswerButtonsProps {
  isGathering: boolean;
  isConnecting: boolean;
  hasRemoteDescription: boolean;
  onGenerateOffer: () => void;
  onGenerateAnswer: () => void;
}

export function OfferAnswerButtons({
  isGathering,
  isConnecting,
  hasRemoteDescription,
  onGenerateOffer,
  onGenerateAnswer,
}: OfferAnswerButtonsProps) {
  return (
    <div className="flex gap-2">
      <Button
        onClick={onGenerateOffer}
        disabled={isGathering || isConnecting}
        className="flex-1"
      >
        {isGathering ? 'Generating...' : 'Create Offer'}
      </Button>
      <Button
        onClick={onGenerateAnswer}
        disabled={isGathering || isConnecting || !hasRemoteDescription}
        variant="secondary"
        className="flex-1"
      >
        Create Answer
      </Button>
    </div>
  );
}

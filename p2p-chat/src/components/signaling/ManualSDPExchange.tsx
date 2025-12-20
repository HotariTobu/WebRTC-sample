import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useWebRTCContext } from '@/contexts';
import { OfferAnswerButtons } from './OfferAnswerButtons';
import { LocalSDPDisplay } from './LocalSDPDisplay';
import { IceCandidatesDisplay } from './IceCandidatesDisplay';
import { RemoteSDPInput } from './RemoteSDPInput';

export function ManualSDPExchange() {
  const {
    localSDP,
    iceCandidates,
    isGathering,
    generateOffer,
    generateAnswer,
    applyRemoteSDP,
    connectionState,
  } = useWebRTCContext();

  const [remoteSDP, setRemoteSDP] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [hasRemoteDescription, setHasRemoteDescription] = useState(false);

  const handleGenerateOffer = async () => {
    setError(null);
    setHasRemoteDescription(false);
    const sdp = await generateOffer();
    if (!sdp) {
      setError('Failed to generate offer');
    }
  };

  const handleGenerateAnswer = async () => {
    setError(null);
    const sdp = await generateAnswer();
    if (!sdp) {
      setError('Failed to generate answer');
    }
  };

  const handleApplyRemoteSDP = async () => {
    setError(null);
    const success = await applyRemoteSDP(remoteSDP);
    if (!success) {
      setError('Failed to apply remote SDP. Make sure it is valid JSON.');
    } else {
      setRemoteSDP('');
      setHasRemoteDescription(true);
    }
  };

  const isConnecting = connectionState === 'connecting' || connectionState === 'connected';

  return (
    <Card>
      <CardHeader>
        <CardTitle>Manual SDP Exchange</CardTitle>
        <CardDescription>
          Exchange SDP offers and answers manually via copy/paste
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        )}

        <OfferAnswerButtons
          isGathering={isGathering}
          isConnecting={isConnecting}
          hasRemoteDescription={hasRemoteDescription}
          onGenerateOffer={handleGenerateOffer}
          onGenerateAnswer={handleGenerateAnswer}
        />

        <LocalSDPDisplay localSDP={localSDP} />

        <IceCandidatesDisplay iceCandidates={iceCandidates} />

        <RemoteSDPInput
          remoteSDP={remoteSDP}
          hasRemoteDescription={hasRemoteDescription}
          onRemoteSDPChange={setRemoteSDP}
          onApply={handleApplyRemoteSDP}
        />
      </CardContent>
    </Card>
  );
}

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useWebRTCContext } from '@/contexts/WebRTCContext';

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
  const [copied, setCopied] = useState(false);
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

  const copyLocalSDP = async () => {
    try {
      await navigator.clipboard.writeText(localSDP);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const copyIceCandidates = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(iceCandidates));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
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
          <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{error}</div>
        )}

        <div className="flex gap-2">
          <Button
            onClick={handleGenerateOffer}
            disabled={isGathering || isConnecting}
            className="flex-1"
          >
            {isGathering ? 'Generating...' : 'Create Offer'}
          </Button>
          <Button
            onClick={handleGenerateAnswer}
            disabled={isGathering || isConnecting || !hasRemoteDescription}
            variant="secondary"
            className="flex-1"
          >
            Create Answer
          </Button>
        </div>

        {localSDP && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium">Local SDP (copy this):</label>
              <Button variant="outline" size="sm" onClick={copyLocalSDP}>
                {copied ? 'Copied!' : 'Copy'}
              </Button>
            </div>
            <Textarea
              value={localSDP}
              readOnly
              className="h-32 font-mono text-xs"
            />
          </div>
        )}

        {iceCandidates.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium">
                ICE Candidates ({iceCandidates.length}):
              </label>
              <Button variant="outline" size="sm" onClick={copyIceCandidates}>
                Copy All
              </Button>
            </div>
          </div>
        )}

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
                onChange={(e) => setRemoteSDP(e.target.value)}
                placeholder='Paste the remote SDP JSON here...'
                className="h-32 font-mono text-xs"
              />
              <Button
                onClick={handleApplyRemoteSDP}
                disabled={!remoteSDP.trim()}
                className="w-full"
              >
                Apply Remote SDP
              </Button>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

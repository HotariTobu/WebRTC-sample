import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useWebRTCContext } from '@/contexts/WebRTCContext';

export function WebSocketConfig() {
  const {
    localPeerId,
    remotePeers,
    isSignalingConnected,
    connectToSignalingServer,
    disconnectFromSignalingServer,
    callPeer,
    connectionState,
  } = useWebRTCContext();

  const [targetPeerId, setTargetPeerId] = useState('');

  const handleConnect = () => {
    connectToSignalingServer(localPeerId);
  };

  const handleDisconnect = () => {
    disconnectFromSignalingServer();
  };

  const handleCall = async () => {
    if (targetPeerId.trim()) {
      await callPeer(targetPeerId.trim());
    }
  };

  const isCallable =
    isSignalingConnected &&
    targetPeerId.trim() &&
    connectionState !== 'connecting' &&
    connectionState !== 'connected';

  return (
    <Card>
      <CardHeader>
        <CardTitle>WebSocket Signaling</CardTitle>
        <CardDescription>Connect to the signaling server to find peers</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!isSignalingConnected ? (
          <Button onClick={handleConnect} className="w-full">
            Connect to Server
          </Button>
        ) : (
          <>
            <Button onClick={handleDisconnect} variant="outline" className="w-full">
              Disconnect
            </Button>

            {remotePeers.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium">Online Peers:</p>
                <div className="flex flex-wrap gap-2">
                  {remotePeers.map((peerId) => (
                    <Button
                      key={peerId}
                      variant="secondary"
                      size="sm"
                      onClick={() => setTargetPeerId(peerId)}
                    >
                      {peerId}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Input
                placeholder="Enter peer ID to call"
                value={targetPeerId}
                onChange={(e) => setTargetPeerId(e.target.value)}
              />
              <Button onClick={handleCall} disabled={!isCallable} className="w-full">
                Call Peer
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

import { useEffect } from 'react';
import { usePeerJS, useDataConnection, useNotifications, usePeerDiscovery } from '@/hooks';
import { PeerIdDisplay } from './PeerIdDisplay';
import { PeerList } from './PeerList';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, Button } from '@/components/ui';
import { Unlink } from 'lucide-react';

export function ConnectionPanel() {
  const { localPeerId, peerState, initializePeer, isOpen } = usePeerJS();
  const {
    remotePeerId,
    isConnected,
    connect,
    disconnect,
  } = useDataConnection();
  const { peers, isLoading, refreshPeers } = usePeerDiscovery();
  const { success, error, info } = useNotifications();

  // Initialize peer on mount
  useEffect(() => {
    if (peerState === 'idle') {
      initializePeer();
      info('Connecting to peer server...');
    }
  }, [peerState, initializePeer, info]);

  // Notify on peer state changes
  useEffect(() => {
    if (peerState === 'open') {
      success('Connected to peer server');
    } else if (peerState === 'error') {
      error('Failed to connect to peer server');
    }
  }, [peerState, success, error]);

  const handleConnect = (peerId: string) => {
    connect(peerId);
    info(`Connecting to ${peerId}...`);
  };

  const handleDisconnect = () => {
    disconnect();
    success('Disconnected from peer');
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg">Connection</CardTitle>
        <CardDescription>
          Select a peer from the list to connect
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Local Peer ID */}
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">Your Peer ID:</p>
          <PeerIdDisplay peerId={localPeerId} peerState={peerState} />
        </div>

        {/* Connected Status */}
        {isConnected && remotePeerId && (
          <div className="flex items-center justify-between p-3 rounded-md bg-green-50 border border-green-200">
            <div className="text-sm">
              Connected to: <code className="bg-green-100 px-1 rounded">{remotePeerId}</code>
            </div>
            <Button variant="destructive" size="sm" onClick={handleDisconnect}>
              <Unlink className="h-4 w-4 mr-1" />
              Disconnect
            </Button>
          </div>
        )}

        {/* Peer List */}
        {isOpen && !isConnected && (
          <PeerList
            peers={peers}
            isLoading={isLoading}
            onRefresh={refreshPeers}
            onConnect={handleConnect}
            isConnected={isConnected}
            currentRemotePeerId={remotePeerId}
          />
        )}
      </CardContent>
    </Card>
  );
}

import { RefreshCw, User } from 'lucide-react';
import { Button, Badge } from '@/components/ui';

interface PeerListProps {
  peers: string[];
  isLoading: boolean;
  onRefresh: () => void;
  onConnect: (peerId: string) => void;
  isConnected: boolean;
  currentRemotePeerId: string | null;
}

export function PeerList({
  peers,
  isLoading,
  onRefresh,
  onConnect,
  isConnected,
  currentRemotePeerId,
}: PeerListProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">Available Peers:</p>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6"
          onClick={onRefresh}
          disabled={isLoading}
        >
          <RefreshCw className={`h-3 w-3 ${isLoading ? 'animate-spin' : ''}`} />
        </Button>
      </div>

      {peers.length === 0 ? (
        <p className="text-sm text-muted-foreground italic">
          No other peers online
        </p>
      ) : (
        <div className="space-y-1">
          {peers.map((peerId) => {
            const isCurrentConnection = isConnected && currentRemotePeerId === peerId;
            return (
              <div
                key={peerId}
                className="flex items-center justify-between p-2 rounded-md bg-muted/50"
              >
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <code className="text-sm">{peerId}</code>
                </div>
                {isCurrentConnection ? (
                  <Badge variant="default">Connected</Badge>
                ) : (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onConnect(peerId)}
                    disabled={isConnected}
                  >
                    Connect
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

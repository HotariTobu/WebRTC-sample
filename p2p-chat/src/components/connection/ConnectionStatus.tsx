import { Badge } from '@/components/ui/badge';
import { useWebRTCContext } from '@/contexts/WebRTCContext';

export function ConnectionStatus() {
  const { connectionState, isSignalingConnected, signalingMode } = useWebRTCContext();

  const getStatusColor = () => {
    switch (connectionState) {
      case 'connected':
        return 'bg-green-500';
      case 'connecting':
        return 'bg-yellow-500';
      case 'disconnected':
      case 'failed':
        return 'bg-red-500';
      default:
        return 'bg-gray-500';
    }
  };

  const getSignalingColor = () => {
    return isSignalingConnected ? 'bg-green-500' : 'bg-gray-500';
  };

  return (
    <div className="flex items-center gap-2">
      <Badge variant="outline" className="flex items-center gap-1.5">
        <span className={`h-2 w-2 rounded-full ${getStatusColor()}`} />
        <span className="capitalize">{connectionState}</span>
      </Badge>

      {signalingMode === 'websocket' && (
        <Badge variant="outline" className="flex items-center gap-1.5">
          <span className={`h-2 w-2 rounded-full ${getSignalingColor()}`} />
          <span>{isSignalingConnected ? 'Server Connected' : 'Server Disconnected'}</span>
        </Badge>
      )}
    </div>
  );
}

import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useWebRTCContext } from '@/contexts/WebRTCContext';
import type { SignalingMode } from '@/types/signaling';

export function SignalingModeSelector() {
  const { signalingMode, setSignalingMode, connectionState } = useWebRTCContext();

  const isDisabled = connectionState === 'connecting' || connectionState === 'connected';

  return (
    <Tabs
      value={signalingMode}
      onValueChange={(value) => setSignalingMode(value as SignalingMode)}
      className="w-full"
    >
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value="websocket" disabled={isDisabled}>
          WebSocket
        </TabsTrigger>
        <TabsTrigger value="manual" disabled={isDisabled}>
          Manual
        </TabsTrigger>
      </TabsList>
    </Tabs>
  );
}

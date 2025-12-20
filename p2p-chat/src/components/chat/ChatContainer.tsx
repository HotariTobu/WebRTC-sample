import { Card } from '@/components/ui/card';
import { MessageList } from './MessageList';
import { MessageInput } from './MessageInput';
import { useWebRTCContext } from '@/contexts/WebRTCContext';

export function ChatContainer() {
  const { messages, sendMessage, isConnected } = useWebRTCContext();

  return (
    <Card className="flex h-full flex-col overflow-hidden p-0">
      <div className="flex-1 overflow-hidden">
        <MessageList messages={messages} />
      </div>
      <MessageInput onSend={sendMessage} disabled={!isConnected} />
    </Card>
  );
}

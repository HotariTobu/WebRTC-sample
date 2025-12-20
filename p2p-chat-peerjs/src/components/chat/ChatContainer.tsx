import { useChat } from '@/hooks';
import { MessageList } from './MessageList';
import { MessageInput } from './MessageInput';
import { Card, CardContent, CardHeader, CardTitle, Badge } from '@/components/ui';

export function ChatContainer() {
  const { messages, messageCount, isConnected, sendMessage } = useChat();

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Chat</CardTitle>
          <div className="flex items-center gap-2">
            {messageCount > 0 && (
              <Badge variant="secondary">{messageCount}</Badge>
            )}
            <Badge variant={isConnected ? 'default' : 'outline'}>
              {isConnected ? 'Connected' : 'Disconnected'}
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col p-0 overflow-hidden">
        <MessageList messages={messages} />
        <MessageInput onSend={sendMessage} disabled={!isConnected} />
      </CardContent>
    </Card>
  );
}

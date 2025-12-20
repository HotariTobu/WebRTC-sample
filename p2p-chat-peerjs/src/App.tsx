import { Toaster } from 'sonner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui';
import { ConnectionPanel } from '@/components/connection';
import { ChatContainer } from '@/components/chat';
import { VideoContainer } from '@/components/video';

function App() {
  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-6xl mx-auto space-y-4">
        {/* Header */}
        <header className="text-center py-4">
          <h1 className="text-2xl font-bold">P2P Chat (PeerJS)</h1>
          <p className="text-sm text-muted-foreground">
            WebRTC-based peer-to-peer communication
          </p>
        </header>

        {/* Connection Panel */}
        <ConnectionPanel />

        {/* Main Content Tabs */}
        <Tabs defaultValue="chat" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="chat">Chat</TabsTrigger>
            <TabsTrigger value="video">Video</TabsTrigger>
          </TabsList>
          <TabsContent value="chat" className="h-[500px]">
            <ChatContainer />
          </TabsContent>
          <TabsContent value="video" className="h-[500px]">
            <VideoContainer />
          </TabsContent>
        </Tabs>
      </div>

      {/* Sonner Toaster */}
      <Toaster position="top-right" richColors />
    </div>
  );
}

export default App;

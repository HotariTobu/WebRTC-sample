import { WebRTCProvider, useWebRTCContext } from '@/contexts/WebRTCContext';
import { ConnectionStatus } from '@/components/connection/ConnectionStatus';
import { PeerIdDisplay } from '@/components/connection/PeerIdDisplay';
import { IncomingCallDialog } from '@/components/connection/IncomingCallDialog';
import { SignalingModeSelector } from '@/components/signaling/SignalingModeSelector';
import { WebSocketConfig } from '@/components/signaling/WebSocketConfig';
import { ManualSDPExchange } from '@/components/signaling/ManualSDPExchange';
import { VideoContainer } from '@/components/video/VideoContainer';
import { ChatContainer } from '@/components/chat/ChatContainer';

function AppContent() {
  const { signalingMode } = useWebRTCContext();

  return (
    <div className="flex h-screen flex-col">
      {/* Header */}
      <header className="flex items-center justify-between border-b px-6 py-4">
        <h1 className="text-xl font-bold">P2P Chat</h1>
        <div className="flex items-center gap-4">
          <ConnectionStatus />
          <PeerIdDisplay />
        </div>
      </header>

      {/* Main content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside className="w-80 flex-shrink-0 overflow-y-auto border-r p-4">
          <div className="space-y-4">
            <SignalingModeSelector />

            {signalingMode === 'websocket' ? (
              <WebSocketConfig />
            ) : (
              <ManualSDPExchange />
            )}
          </div>
        </aside>

        {/* Main area */}
        <main className="flex flex-1 gap-4 overflow-hidden p-4">
          {/* Video section */}
          <div className="flex-1 min-h-0">
            <VideoContainer />
          </div>

          {/* Chat section */}
          <div className="w-96 flex-shrink-0 min-h-0">
            <ChatContainer />
          </div>
        </main>
      </div>

      {/* Incoming call dialog */}
      <IncomingCallDialog />
    </div>
  );
}

function App() {
  return (
    <WebRTCProvider>
      <AppContent />
    </WebRTCProvider>
  );
}

export default App;

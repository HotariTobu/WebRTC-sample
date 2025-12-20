import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useWebRTCContext } from '@/contexts/WebRTCContext';

export function IncomingCallDialog() {
  const { incomingCall, acceptCall, rejectCall } = useWebRTCContext();

  if (!incomingCall) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <Card className="w-80">
        <CardHeader>
          <CardTitle>Incoming Call</CardTitle>
          <CardDescription>
            <span className="font-mono">{incomingCall.from}</span> is calling you
          </CardDescription>
        </CardHeader>
        <CardContent className="flex gap-4">
          <Button
            variant="destructive"
            className="flex-1"
            onClick={rejectCall}
          >
            Reject
          </Button>
          <Button
            className="flex-1"
            onClick={acceptCall}
          >
            Accept
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

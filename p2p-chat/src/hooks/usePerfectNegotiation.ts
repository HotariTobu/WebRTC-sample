import { useCallback, useEffect, useRef, useState } from 'react';

interface SendSignalingMessage {
  (message: { description?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit }): void;
}

interface UsePerfectNegotiationOptions {
  getPc: () => RTCPeerConnection | null;
  polite: boolean;
  sendSignalingMessage: SendSignalingMessage;
}

interface UsePerfectNegotiationReturn {
  handleNegotiationNeeded: () => Promise<void>;
  handleSignalingMessage: (message: {
    description?: RTCSessionDescriptionInit;
    candidate?: RTCIceCandidateInit;
  }) => Promise<void>;
  makingOffer: boolean;
}

export function usePerfectNegotiation({
  getPc,
  polite,
  sendSignalingMessage,
}: UsePerfectNegotiationOptions): UsePerfectNegotiationReturn {
  const [makingOffer, setMakingOffer] = useState(false);
  const ignoreOfferRef = useRef(false);
  const isSettingRemoteAnswerPendingRef = useRef(false);

  // Keep refs for latest values to avoid stale closures
  const getPcRef = useRef(getPc);
  const politeRef = useRef(polite);
  const sendSignalingMessageRef = useRef(sendSignalingMessage);
  const makingOfferRef = useRef(makingOffer);

  useEffect(() => {
    getPcRef.current = getPc;
  }, [getPc]);

  useEffect(() => {
    politeRef.current = polite;
  }, [polite]);

  useEffect(() => {
    sendSignalingMessageRef.current = sendSignalingMessage;
  }, [sendSignalingMessage]);

  useEffect(() => {
    makingOfferRef.current = makingOffer;
  }, [makingOffer]);

  // Handle negotiation needed event
  const handleNegotiationNeeded = useCallback(async () => {
    const currentPc = getPcRef.current();
    console.log('[handleNegotiationNeeded] Starting, PC:', currentPc?.signalingState);
    if (!currentPc || currentPc.signalingState === 'closed') {
      console.log('[handleNegotiationNeeded] Skipped - no PC or closed');
      return;
    }

    try {
      setMakingOffer(true);
      makingOfferRef.current = true;
      console.log('[handleNegotiationNeeded] Creating offer via setLocalDescription');
      // setLocalDescription() without arguments creates offer automatically
      await currentPc.setLocalDescription();
      console.log('[handleNegotiationNeeded] Local description set:', currentPc.localDescription?.type);
      if (currentPc.localDescription) {
        console.log('[handleNegotiationNeeded] Sending description');
        sendSignalingMessageRef.current({ description: currentPc.localDescription });
      }
    } catch (err) {
      console.error('[handleNegotiationNeeded] Negotiation failed:', err);
    } finally {
      setMakingOffer(false);
      makingOfferRef.current = false;
    }
  }, []);

  // Handle incoming signaling messages
  const handleSignalingMessage = useCallback(
    async (message: { description?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit }) => {
      const currentPc = getPcRef.current();
      console.log('[handleSignalingMessage] Starting, PC state:', currentPc?.signalingState, 'message:', message.description?.type || 'candidate');
      if (!currentPc || currentPc.signalingState === 'closed') {
        console.log('[handleSignalingMessage] Skipped - no PC or closed');
        return;
      }

      const { description, candidate } = message;

      try {
        if (description) {
          // Determine if we can accept an offer
          const readyForOffer =
            !makingOfferRef.current &&
            (currentPc.signalingState === 'stable' || isSettingRemoteAnswerPendingRef.current);

          const offerCollision = description.type === 'offer' && !readyForOffer;

          // Impolite peer ignores collision offers
          ignoreOfferRef.current = !politeRef.current && offerCollision;
          if (ignoreOfferRef.current) {
            console.log('[handleSignalingMessage] Ignoring colliding offer (impolite peer)');
            return;
          }

          // Track if we're setting a remote answer
          console.log('[handleSignalingMessage] Setting remote description:', description.type);
          isSettingRemoteAnswerPendingRef.current = description.type === 'answer';
          await currentPc.setRemoteDescription(description);
          isSettingRemoteAnswerPendingRef.current = false;
          console.log('[handleSignalingMessage] Remote description set, signalingState:', currentPc.signalingState);

          // If we received an offer, create and send answer
          if (description.type === 'offer') {
            console.log('[handleSignalingMessage] Creating answer');
            // setLocalDescription() without arguments creates answer automatically
            await currentPc.setLocalDescription();
            if (currentPc.localDescription) {
              console.log('[handleSignalingMessage] Sending answer');
              sendSignalingMessageRef.current({ description: currentPc.localDescription });
            }
          }
        } else if (candidate) {
          try {
            console.log('[handleSignalingMessage] Adding ICE candidate');
            await currentPc.addIceCandidate(candidate);
          } catch (err) {
            // Ignore errors from candidates that belong to ignored offers
            if (!ignoreOfferRef.current) {
              throw err;
            }
          }
        }
      } catch (err) {
        console.error('[handleSignalingMessage] Signaling message handling failed:', err);
      }
    },
    []
  );

  return {
    handleNegotiationNeeded,
    handleSignalingMessage,
    makingOffer,
  };
}

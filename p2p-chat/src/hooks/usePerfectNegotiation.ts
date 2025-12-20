import { useCallback, useRef, useState } from 'react';
import { useLatestRef } from './useLatestRef';
import { loggers } from '@/utils';

const log = loggers.perfectNegotiation;

/**
 * Function type for sending signaling messages.
 */
export type SignalingMessageSender = (message: {
  description?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
}) => void;

interface UsePerfectNegotiationOptions {
  getPc: () => RTCPeerConnection | null;
  polite: boolean;
  sendSignalingMessage: SignalingMessageSender;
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
  const makingOfferRef = useRef(false); // Manually managed for immediate updates

  // Keep refs for latest values to avoid stale closures
  const getPcRef = useLatestRef(getPc);
  const politeRef = useLatestRef(polite);
  const sendSignalingMessageRef = useLatestRef(sendSignalingMessage);

  // Handle negotiation needed event
  const handleNegotiationNeeded = useCallback(async () => {
    const currentPc = getPcRef.current();
    log.debug('handleNegotiationNeeded: Starting, PC:', currentPc?.signalingState);
    if (!currentPc || currentPc.signalingState === 'closed') {
      log.debug('handleNegotiationNeeded: Skipped - no PC or closed');
      return;
    }

    try {
      setMakingOffer(true);
      makingOfferRef.current = true;
      log.debug('handleNegotiationNeeded: Creating offer via setLocalDescription');
      // setLocalDescription() without arguments creates offer automatically
      await currentPc.setLocalDescription();
      log.debug('handleNegotiationNeeded: Local description set:', currentPc.localDescription?.type);
      if (currentPc.localDescription) {
        log.debug('handleNegotiationNeeded: Sending description');
        sendSignalingMessageRef.current({ description: currentPc.localDescription });
      }
    } catch (err) {
      log.error('handleNegotiationNeeded: Negotiation failed:', err);
    } finally {
      setMakingOffer(false);
      makingOfferRef.current = false;
    }
  }, [getPcRef, sendSignalingMessageRef]);

  // Handle incoming signaling messages
  const handleSignalingMessage = useCallback(
    async (message: { description?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit }) => {
      const currentPc = getPcRef.current();
      log.debug('handleSignalingMessage: Starting, PC state:', currentPc?.signalingState, 'message:', message.description?.type || 'candidate');
      if (!currentPc || currentPc.signalingState === 'closed') {
        log.debug('handleSignalingMessage: Skipped - no PC or closed');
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
            log.debug('handleSignalingMessage: Ignoring colliding offer (impolite peer)');
            return;
          }

          // Track if we're setting a remote answer
          log.debug('handleSignalingMessage: Setting remote description:', description.type);
          isSettingRemoteAnswerPendingRef.current = description.type === 'answer';
          await currentPc.setRemoteDescription(description);
          isSettingRemoteAnswerPendingRef.current = false;
          log.debug('handleSignalingMessage: Remote description set, signalingState:', currentPc.signalingState);

          // If we received an offer, create and send answer
          if (description.type === 'offer') {
            log.debug('handleSignalingMessage: Creating answer');
            // setLocalDescription() without arguments creates answer automatically
            await currentPc.setLocalDescription();
            if (currentPc.localDescription) {
              log.debug('handleSignalingMessage: Sending answer');
              sendSignalingMessageRef.current({ description: currentPc.localDescription });
            }
          }
        } else if (candidate) {
          try {
            log.debug('handleSignalingMessage: Adding ICE candidate');
            await currentPc.addIceCandidate(candidate);
          } catch (err) {
            // Ignore errors from candidates that belong to ignored offers
            if (!ignoreOfferRef.current) {
              throw err;
            }
          }
        }
      } catch (err) {
        log.error('handleSignalingMessage: Signaling message handling failed:', err);
      }
    },
    [getPcRef, politeRef, sendSignalingMessageRef]
  );

  return {
    handleNegotiationNeeded,
    handleSignalingMessage,
    makingOffer,
  };
}

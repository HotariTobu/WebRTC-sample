// Utility exports

export {
  addTracksWithDeduplication,
  removeAllTracks,
  stopAllTracks,
} from './trackUtils';

export {
  waitForIceGathering,
  isIceGatheringComplete,
} from './iceUtils';

export {
  generatePeerId,
  generateMessageId,
} from './idGenerator';

export {
  createLogger,
  setLogLevel,
  getLogLevel,
  loggers,
} from './logger';
export type { Logger, LogLevel } from './logger';

export {
  clearAllEventHandlers,
  isConnectionClosed,
  createGuardedHandler,
  guardedConnectionStateHandler,
  guardedIceGatheringHandler,
  guardedSignalingStateHandler,
  guardedIceCandidateHandler,
  guardedTrackHandler,
  guardedDataChannelHandler,
  guardedNegotiationHandler,
  setupPeerConnectionHandlers,
} from './peerConnectionUtils';
export type { PeerConnectionHandlerCallbacks } from './peerConnectionUtils';

export {
  parseSignalingMessage,
  parseSDPJson,
  parseCandidateJson,
} from './validation';

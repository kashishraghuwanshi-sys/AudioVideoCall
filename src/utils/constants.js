// Call state constants
export const CALL_STATES = {
  IDLE: "idle",
  INCOMING_RINGING: "incoming-ringing",
  OUTGOING_RINGING: "outgoing-ringing",
  ACTIVE_AUDIO: "active-audio",
  ACTIVE_VIDEO: "active-video"
};

// Call types
export const CALL_TYPES = {
  AUDIO: "audio",
  VIDEO: "video"
};

// Socket event names
export const SOCKET_EVENTS = {
  JOIN: "join",
  USER_JOINED: "user-joined",
  CALL_REQUEST: "call-request",
  INCOMING_CALL: "incoming-call",
  CALL_ACCEPT: "call-accept",
  CALL_ACCEPTED: "call-accepted",
  CALL_REJECT: "call-reject",
  CALL_REJECTED: "call-rejected",
  CALL_END: "call-end",
  CALL_ENDED: "call-ended",
  ADD_VIDEO: "add-video",
  VIDEO_ADDED: "video-added",
  REMOVE_VIDEO: "remove-video",
  VIDEO_REMOVED: "video-removed",
  SIGNAL: "signal"
};

// WebRTC configuration
export const ICE_SERVERS = [
  { urls: "stun:stun.l.google.com:19302" }
];

// Media constraints
export const AUDIO_CONSTRAINTS = {
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: true
};

export const VIDEO_CONSTRAINTS = {
  width: { ideal: 1280 },
  height: { ideal: 720 },
  facingMode: "user"
};


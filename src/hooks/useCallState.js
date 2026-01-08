import { useState, useCallback } from "react";
import { CALL_STATES } from "../utils/constants";

/**
 * Custom hook for managing call state
 * @returns {Object} Call state and state management functions
 */
export const useCallState = () => {
  const [callState, setCallState] = useState(CALL_STATES.IDLE);
  const [incomingCall, setIncomingCall] = useState(null);
  const [hasAudio, setHasAudio] = useState(false);
  const [hasVideo, setHasVideo] = useState(false);
  const [status, setStatus] = useState("Ready");
  const [audioOrigin, setAudioOrigin] = useState(false);
  const [showAllControls, setShowAllControls] = useState(false);

  const resetCallState = useCallback(() => {
    setCallState(CALL_STATES.IDLE);
    setIncomingCall(null);
    setHasAudio(false);
    setHasVideo(false);
    setAudioOrigin(false);
    setShowAllControls(false);
    setStatus("Ready");
  }, []);

  const setOutgoingRinging = useCallback((callType) => {
    setCallState(CALL_STATES.OUTGOING_RINGING);
    setStatus("Ringing...");
    setHasAudio(true);
    setHasVideo(callType === "video");
    setAudioOrigin(callType === "audio");
  }, []);

  const setIncomingRinging = useCallback((callData) => {
    setIncomingCall(callData);
    setCallState(CALL_STATES.INCOMING_RINGING);
    setStatus(`Incoming ${callData.callType} call`);
  }, []);

  const setActiveCall = useCallback((hasVideo) => {
    setCallState(hasVideo ? CALL_STATES.ACTIVE_VIDEO : CALL_STATES.ACTIVE_AUDIO);
    setHasVideo(hasVideo);
    setStatus("Call active");
    setIncomingCall(null);
  }, []);

  const setConnectionLost = useCallback(() => {
    setStatus("Connection lost");
    setCallState(CALL_STATES.IDLE);
  }, []);

  return {
    callState,
    incomingCall,
    hasAudio,
    hasVideo,
    status,
    audioOrigin,
    showAllControls,
    setCallState,
    setIncomingCall,
    setHasAudio,
    setHasVideo,
    setStatus,
    setAudioOrigin,
    setShowAllControls,
    resetCallState,
    setOutgoingRinging,
    setIncomingRinging,
    setActiveCall,
    setConnectionLost
  };
};


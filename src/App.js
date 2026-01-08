import { useEffect, useRef, useState, useCallback } from "react";
import { useCallState } from "./hooks/useCallState";
import { useMediaStream } from "./hooks/useMediaStream";
import { useWebRTC } from "./hooks/useWebRTC";
import { useSocket } from "./hooks/useSocket";
import { CallControls, CallButton, IncomingCallModal } from "./components/CallControls";
import { LocalVideo, RemoteVideo } from "./components/VideoDisplay";
import DebugPanel from "./components/DebugPanel";
import StatusBar from "./components/StatusBar";
import { CALL_STATES, CALL_TYPES } from "./utils/constants";

function App() {
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const [localMuted, setLocalMuted] = useState(false);
  const [remoteMuted, setRemoteMuted] = useState(false);
  const [remoteStream, setRemoteStream] = useState(null);
  const [localStreamState, setLocalStreamState] = useState(null);
  const webrtcHandlersRef = useRef(null);

  // Call state management
  const {
    callState,
    incomingCall,
    hasAudio,
    hasVideo,
    status,
    audioOrigin,
    showAllControls,
    setStatus,
    setHasVideo,
    setCallState,
    setIncomingCall,
    resetCallState,
    setOutgoingRinging,
    setIncomingRinging,
    setActiveCall,
    setConnectionLost,
    setShowAllControls
  } = useCallState();

  // Media stream management
  const {
    localStream,
    getAudio,
    getVideo,
    getMediaForCallType,
    stopLocalStream,
    toggleMute,
    addVideo: addVideoToStream,
    removeVideo: removeVideoFromStream,
    listVideoDevices,
    switchCamera
  } = useMediaStream(localMuted);

  // Socket event handlers - defined as callbacks
  const handleIncomingCall = useCallback((message) => {
      try {
        console.log("handleIncomingCall received:", message);
      if (!message || typeof message !== "object") {
          console.log("Invalid incoming call message");
          return;
        }
        const { from, callType } = message;
        if (!from || !callType) {
          console.log("Incomplete incoming call data:", { from, callType });
          return;
        }
        console.log("Incoming call from:", from, "type:", callType);
      setIncomingRinging({ from, callType });
      } catch (err) {
        console.error("Incoming call handler error:", err);
      }
  }, [setIncomingRinging]);

  const handleCallAccepted = useCallback(async (message) => {
      try {
        console.log("handleCallAccepted received:", message);
      if (!message || typeof message !== "object") {
          console.log("Invalid call accepted message");
          return;
        }
        console.log("=== CALL ACCEPTED - CALLER CREATING OFFER ===");
      setActiveCall(hasVideo);
      setStatus("Call active - connecting...");
      // Caller creates offer after receiver accepts (receiver has initialized their PC)
      if (webrtcHandlersRef.current) {
        // Verify tracks are added before creating offer
        const pc = webrtcHandlersRef.current.pc;
        if (pc) {
          const senders = pc.getSenders();
          console.log(`Caller: About to create offer. Current senders: ${senders.length}`);
          senders.forEach((sender, idx) => {
            if (sender.track) {
              console.log(`  Caller sender ${idx}: ${sender.track.kind} (${sender.track.id})`);
            }
          });
        }
      }
      if (webrtcHandlersRef.current) {
        setTimeout(async () => {
          try {
            await webrtcHandlersRef.current.createOffer();
          } catch (err) {
            console.error("Error creating offer after accept:", err);
            setStatus("Error creating offer: " + err.message);
          }
        }, 100);
      }
      } catch (err) {
        console.error("Call accepted handler error:", err);
      }
  }, [hasVideo, setActiveCall, setStatus]);

  const handleCallRejected = useCallback(() => {
      try {
        console.log("Call rejected");
      resetCallState();
        setStatus("Call rejected");
      } catch (err) {
        console.error("Call rejected handler error:", err);
      }
  }, [resetCallState, setStatus]);

  const endCallRef = useRef(null);

  const handleCallEnded = useCallback(() => {
      try {
        console.log("Call ended by peer");
      if (endCallRef.current) {
        endCallRef.current();
        }
      } catch (err) {
        console.error("Call ended handler error:", err);
      }
  }, []);

  const handleVideoAdded = useCallback(() => {
      try {
        console.log("Peer added video");
        setHasVideo(true);
      setCallState(CALL_STATES.ACTIVE_VIDEO);
      } catch (err) {
        console.error("Video added handler error:", err);
      }
  }, [setHasVideo, setCallState]);

  const handleVideoRemoved = useCallback(() => {
      try {
        console.log("Peer removed video");
        setHasVideo(false);
      setCallState(CALL_STATES.ACTIVE_AUDIO);
      } catch (err) {
        console.error("Video removed handler error:", err);
      }
  }, [setHasVideo, setCallState]);

  const handleSignalMessage = useCallback(async (message) => {
      try {
        if (!message) {
          console.warn("Empty signal message received");
          return;
        }
        console.log("Raw signal message:", message, "typeof:", typeof message);
        
        let signalData = null;
      if (typeof message === "object" && message !== null) {
          signalData = message.data || message;
        }
        
        console.log("Extracted signal data:", signalData);
      if (signalData && typeof signalData === "object" && webrtcHandlersRef.current) {
        await webrtcHandlersRef.current.handleSignal(signalData);
        if (signalData.type === "answer") {
          setActiveCall(hasVideo);
          setStatus("Call connected");
          console.log("=== CALL CONNECTED ===");
        } else if (signalData.type === "offer") {
          console.log("Offer received, will respond with answer");
        }
        } else {
        console.warn("Invalid signal data type or webrtc not ready:", typeof signalData, signalData);
        if (!webrtcHandlersRef.current) {
          console.error("WebRTC handlers not initialized - cannot process signal");
        }
        }
      } catch (err) {
        console.error("Signal handler error:", err, "message:", message);
        setStatus(`Signal processing error: ${err.message}`);
      }
  }, [hasVideo, setActiveCall, setStatus]);

  // Socket connection and events
  const {
    emitCallRequest,
    emitCallAccept,
    emitCallReject,
    emitCallEnd,
    emitAddVideo,
    emitRemoveVideo,
    emitSignal
  } = useSocket({
    onIncomingCall: handleIncomingCall,
    onCallAccepted: handleCallAccepted,
    onCallRejected: handleCallRejected,
    onCallEnded: handleCallEnded,
    onVideoAdded: handleVideoAdded,
    onVideoRemoved: handleVideoRemoved,
    onSignal: handleSignalMessage
  });

  // WebRTC management - use emitSignal from socket
  const webrtcHandlers = useWebRTC({
    onRemoteStream: (stream) => {
      setRemoteStream(stream);
    },
    onConnectionStateChange: (state) => {
      if (state === "failed" || state === "disconnected") {
        setConnectionLost();
      }
    },
    onSignal: emitSignal,
    onAnswerCreated: emitSignal,
    onOfferCreated: emitSignal
  });

  // Store webrtc handlers in ref for signal handler
  useEffect(() => {
    webrtcHandlersRef.current = webrtcHandlers;
  }, [webrtcHandlers]);

  const {
    setRemoteVideoRef,
    initializePeerConnection,
    addStreamToPeerConnection,
    removeVideoFromPeerConnection,
    handleSignal,
    createOffer,
    closePeerConnection
  } = webrtcHandlers;

  // Set up remote video ref
  useEffect(() => {
    setRemoteVideoRef(remoteVideoRef);
  }, [setRemoteVideoRef]);

  // Sync localStreamState with localStream.current when it changes
  useEffect(() => {
    if (localStream.current && localStream.current !== localStreamState) {
      setLocalStreamState(localStream.current);
    }
  }, [callState, hasVideo, localStreamState]);

  // Global error handler
  useEffect(() => {
    const handleUnhandledRejection = (event) => {
      console.error("UNHANDLED REJECTION:", event.reason);
    };
    window.addEventListener("unhandledrejection", handleUnhandledRejection);
    return () => {
      window.removeEventListener("unhandledrejection", handleUnhandledRejection);
    };
  }, []);

  // Call actions
  const startAudioCall = async () => {
    try {
      console.log("=== STARTING AUDIO CALL ===");
      setStatus("Getting audio...");
      const stream = await getAudio();
      if (!stream || stream.getAudioTracks().length === 0) {
        throw new Error("Failed to get audio stream - no audio tracks available");
      }
      initializePeerConnection(stream);
      setOutgoingRinging(CALL_TYPES.AUDIO);
      emitCallRequest(CALL_TYPES.AUDIO);
      console.log("=== AUDIO CALL INITIATED ===");
      setStatus("Calling...");
    } catch (error) {
      console.error("Audio call error:", error);
      const errorMsg = error.name === "NotAllowedError" 
        ? "Microphone permission denied. Please allow microphone access."
        : error.name === "NotFoundError"
        ? "No microphone found. Please connect a microphone."
        : `Error starting audio call: ${error.message}`;
      setStatus(errorMsg);
    }
  };

  const startVideoCall = async () => {
    try {
      console.log("=== STARTING VIDEO CALL ===");
      setStatus("Getting video...");
      const stream = await getVideo();
      if (!stream) {
        throw new Error("Failed to get video stream");
      }
      if (stream.getVideoTracks().length === 0) {
        throw new Error("No video tracks available in stream");
      }
      setOutgoingRinging(CALL_TYPES.VIDEO);
      
      // Show local preview immediately for caller
      setLocalStreamState(stream);

      initializePeerConnection(stream);
      emitCallRequest(CALL_TYPES.VIDEO);
      console.log("=== VIDEO CALL INITIATED ===");
      setStatus("Calling...");
    } catch (error) {
      console.error("Video call error:", error);
      const errorMsg = error.name === "NotAllowedError" 
        ? "Camera/microphone permission denied. Please allow access."
        : error.name === "NotFoundError"
        ? "No camera found. Please connect a camera."
        : `Error starting video call: ${error.message}`;
      setStatus(errorMsg);
    }
  };

  const acceptCall = async () => {
    try {
      console.log("=== ACCEPTING CALL ===");
      const { callType } = incomingCall;
      if (!callType) {
        throw new Error("Invalid call type in incoming call");
      }
      setStatus(`Getting ${callType}...`);

      const stream = await getMediaForCallType(callType);
      if (!stream) {
        throw new Error(`Failed to get ${callType} stream`);
      }
      if (callType === CALL_TYPES.AUDIO && stream.getAudioTracks().length === 0) {
        throw new Error("No audio tracks available");
      }
      if (callType === CALL_TYPES.VIDEO && stream.getVideoTracks().length === 0) {
        throw new Error("No video tracks available");
      }
      
      setActiveCall(callType === CALL_TYPES.VIDEO);
      if (callType === CALL_TYPES.VIDEO) {
        setLocalStreamState(stream); // Update state to trigger re-render for video
      }

      initializePeerConnection(stream);
      emitCallAccept();
      
      // Receiver waits for offer from caller, then responds with answer
      // (handled in handleSignal when offer is received)
      console.log("=== CALL ACCEPTED - Waiting for offer ===");
      setStatus("Call accepted - connecting...");
    } catch (error) {
      console.error("Accept call error:", error);
      const errorMsg = error.name === "NotAllowedError" 
        ? "Permission denied. Please allow camera/microphone access."
        : `Error accepting call: ${error.message}`;
      setStatus(errorMsg);
      // Reset call state on error
      resetCallState();
    }
  };

  const rejectCall = () => {
    emitCallReject();
    setIncomingCall(null);
    resetCallState();
    setStatus("Call rejected");
  };

  const endCall = useCallback(() => {
    closePeerConnection();
    stopLocalStream();
    emitCallEnd();
    resetCallState();
    setLocalStreamState(null);
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
    setRemoteStream(null);
    
    // Auto-refresh after 2 seconds
    setTimeout(() => {
      window.location.reload();
    }, 2000);
  }, [closePeerConnection, stopLocalStream, emitCallEnd, resetCallState]);

  // Store endCall in ref for handlers
  useEffect(() => {
    endCallRef.current = endCall;
  }, [endCall]);

  const addVideo = async () => {
    try {
      if (audioOrigin) {
        setStatus("Cannot add video: call was started as audio-only");
        console.warn("Add video prevented on audio-originated call");
        return;
      }
      setStatus("Adding video...");
      await addVideoToStream();
      setLocalStreamState(localStream.current); // Update state to trigger re-render
      addStreamToPeerConnection(localStream.current);
      setHasVideo(true);
      setCallState(CALL_STATES.ACTIVE_VIDEO);
      emitAddVideo();
      
      // Renegotiate connection to transmit new video track
      if (webrtcHandlersRef.current) {
        try {
          console.log("Creating offer to renegotiate for video...");
          await webrtcHandlersRef.current.createOffer();
          setStatus("Video added - renegotiating...");
        } catch (err) {
          console.error("Error renegotiating for video:", err);
          const errorMsg = `Video added but renegotiation failed: ${err.message}`;
          setStatus(errorMsg);
          // Keep video state but warn user
          console.warn("Video track added locally but may not transmit to peer");
        }
      } else {
        console.warn("WebRTC handlers not available for renegotiation");
        setStatus("Video added (connection issue)");
      }
    } catch (error) {
      console.error("Add video error:", error);
      setStatus("Error: " + error.message);
    }
  };

  const removeVideo = async () => {
    try {
      setStatus("Removing video...");
      removeVideoFromStream();
      removeVideoFromPeerConnection(localStream.current);
      setHasVideo(false);
      setCallState(CALL_STATES.ACTIVE_AUDIO);
      setLocalStreamState(localStream.current); // Update state to reflect video removal
      emitRemoveVideo();
      
      // Renegotiate connection to stop transmitting video track
      if (webrtcHandlersRef.current) {
        try {
          console.log("Creating offer to renegotiate after removing video...");
          await webrtcHandlersRef.current.createOffer();
          setStatus("Video removed - renegotiating...");
        } catch (err) {
          console.error("Error renegotiating after removing video:", err);
          setStatus("Video removed (renegotiation issue)");
        }
      } else {
        setStatus("Video removed");
      }
    } catch (error) {
      console.error("Remove video error:", error);
      setStatus("Error removing video: " + error.message);
    }
  };

  const toggleLocalMuted = (muted) => {
    setLocalMuted(muted);
    toggleMute(muted);
  }; 

  const handleSwitchCamera = async () => {
    try {
      setStatus("Switching camera...");
      const devices = await listVideoDevices();
      if (!devices || devices.length === 0) {
        setStatus("No cameras found");
        return;
      }

      const currentDeviceId = localStream.current && localStream.current.getVideoTracks().length
        ? localStream.current.getVideoTracks()[0].getSettings().deviceId
        : null;

      const idx = devices.findIndex(d => d.deviceId === currentDeviceId);
      const next = devices[(idx + 1) % devices.length];

      const { newStream, newTrack } = await switchCamera(next.deviceId);

      if (webrtcHandlersRef.current) {
        try {
          await webrtcHandlersRef.current.replaceVideoTrack(newTrack);
          await webrtcHandlersRef.current.createOffer();
          setStatus("Camera switched");
        } catch (err) {
          console.error("Error replacing track/renegotiating:", err);
          setStatus("Camera switched locally but failed to renegotiate: " + err.message);
        }
      } else {
        setStatus("Camera switched (no peer connected)");
      }

      // Ensure LocalVideo updates (new stream reference)
      setLocalStreamState(newStream);
    } catch (err) {
      console.error("Switch camera error:", err);
      setStatus("Error switching camera: " + err.message);
    }
  };

  return (
    <div
      style={{
        padding: 20,
        fontFamily: "Arial",
        backgroundColor: "#f5f5f5",
        minHeight: "100vh"
      }}
    >
      <h1 style={{ color: "#333" }}>WhatsApp-Style Call</h1>
      <StatusBar status={status} />

      {/* Debug Panel */}
      {(callState === CALL_STATES.ACTIVE_AUDIO ||
        callState === CALL_STATES.ACTIVE_VIDEO) && (
        <DebugPanel
          localStream={localStream.current}
          remoteStream={remoteStream}
          remoteMuted={remoteMuted}
          onRemoteMuteChange={(e) => {
              setRemoteMuted(e.target.checked);
            if (remoteVideoRef.current) {
              remoteVideoRef.current.muted = e.target.checked;
            }
          }}
        />
      )}

      {/* Idle State - Start Call Buttons */}
      {callState === CALL_STATES.IDLE && (
        <div>
          <CallButton
            onClick={startAudioCall}
            label="Start Audio Call"
            icon="🎤"
            style={{ backgroundColor: "#4CAF50" }}
          />
          <CallButton
            onClick={startVideoCall}
            label="Start Video Call"
            icon="📹"
            style={{ backgroundColor: "#2196F3" }}
          />
        </div>
      )}

      {/* Incoming Call */}
      {callState === CALL_STATES.INCOMING_RINGING && (
        <IncomingCallModal
          incomingCall={incomingCall}
          onAccept={acceptCall}
          onReject={rejectCall}
        />
      )}

      {/* Outgoing Ringing */}
      {callState === CALL_STATES.OUTGOING_RINGING && (
        <CallButton
          onClick={endCall}
          label="Cancel Call"
          style={{ backgroundColor: "#f44336", fontSize: "14px" }}
        />
      )}

      {/* Active Call Controls */}
      {(callState === CALL_STATES.ACTIVE_AUDIO ||
        callState === CALL_STATES.ACTIVE_VIDEO) && (
        <CallControls
          hasVideo={hasVideo}
          audioOrigin={audioOrigin}
          showAllControls={showAllControls}
          localMuted={localMuted}
          onToggleMute={toggleLocalMuted}
          onRemoveVideo={removeVideo}
          onEndCall={endCall}
          onToggleControls={() => setShowAllControls(!showAllControls)}
        />
      )}

      {/* Video Display */}
      {(callState === CALL_STATES.ACTIVE_AUDIO ||
        callState === CALL_STATES.ACTIVE_VIDEO) && (
        <div
          style={{
            marginTop: 20,
            display: "flex",
            gap: "20px",
            flexWrap: "wrap"
          }}
        >
          {hasVideo && <LocalVideo stream={localStreamState || localStream.current} />}
          <RemoteVideo
            stream={remoteStream}
            hasVideo={hasVideo}
            muted={remoteMuted}
            onMutedChange={(muted) => {
              setRemoteMuted(muted);
              if (remoteVideoRef.current) {
                remoteVideoRef.current.muted = muted;
              }
            }}
          />
        </div>
      )}
    </div>
  );
}

export default App;

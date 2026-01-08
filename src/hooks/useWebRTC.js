import { useRef, useCallback, useEffect } from "react";
import {
  createPeerConnection,
  addTracksIfNotExists,
  removeVideoTracks,
  processSignal,
  createAndSendOffer
} from "../services/webrtcService";

/**
 * Custom hook for managing WebRTC peer connection
 * @param {Object} options - Configuration options
 * @param {Function} options.onRemoteStream - Callback when remote stream is received
 * @param {Function} options.onConnectionStateChange - Callback for connection state changes
 * @param {Function} options.onSignal - Callback to send signaling data
 * @param {Function} options.onAnswerCreated - Callback when answer is created
 * @param {Function} options.onOfferCreated - Callback when offer is created
 * @returns {Object} WebRTC management functions
 */
export const useWebRTC = ({
  onRemoteStream,
  onConnectionStateChange,
  onSignal,
  onAnswerCreated,
  onOfferCreated
}) => {
  const pc = useRef(null);
  const remoteVideoRef = useRef(null);
  const pendingRemoteStream = useRef(null);

  const setRemoteVideoRef = useCallback((ref) => {
    // Accept either a DOM element or a ref object
    if (ref && typeof ref === 'object') {
      if ('current' in ref) {
        // It's a ref object - store the ref object itself
        remoteVideoRef.current = ref.current;
      } else if (typeof ref.srcObject !== 'undefined' || ref.nodeName) {
        // It's a DOM element (video/audio)
        remoteVideoRef.current = ref;
      } else {
        // Unknown type, just store it
        remoteVideoRef.current = ref;
      }
    } else {
      remoteVideoRef.current = ref;
    }
  }, []);

  const handleRemoteTrack = useCallback((e, stream) => {
    // Just notify about the stream - the RemoteVideo component will handle attaching it to the video element
    if (stream) {
      if (stream.getAudioTracks().length > 1) {
        console.warn("Remote stream has multiple audio tracks:", stream.getAudioTracks().map(t => t.id));
      }
      console.log("Remote track received, notifying component");
      
      // Notify parent component about the stream
      // The RemoteVideo component will handle setting srcObject and calling play() via its own useEffect
      // We don't manipulate the DOM element here - RemoteVideo handles it via props
      if (onRemoteStream) {
        onRemoteStream(stream);
      }
    }
  }, [onRemoteStream]);

  const handleIceCandidate = useCallback((candidate) => {
    if (onSignal) {
      onSignal(candidate);
    }
  }, [onSignal]);

  const handleConnectionStateChange = useCallback((state) => {
    if (state === "failed" || state === "disconnected") {
      if (onConnectionStateChange) {
        onConnectionStateChange(state);
      }
    }
  }, [onConnectionStateChange]);

  const initializePeerConnection = useCallback((stream) => {
    if (pc.current) {
      console.warn("Peer connection already exists, closing old one");
      pc.current.close();
    }

    pc.current = createPeerConnection({
      onIceCandidate: handleIceCandidate,
      onTrack: handleRemoteTrack,
      onConnectionStateChange: handleConnectionStateChange
    });

    if (stream) {
      const audioTracks = stream.getAudioTracks();
      const videoTracks = stream.getVideoTracks();
      console.log(`initializePeerConnection: Stream has ${audioTracks.length} audio and ${videoTracks.length} video tracks`);
      addTracksIfNotExists(pc.current, stream);
    } else {
      console.warn("initializePeerConnection: No stream provided");
    }

    return pc.current;
  }, [handleIceCandidate, handleRemoteTrack, handleConnectionStateChange]);

  const addStreamToPeerConnection = useCallback((stream) => {
    if (pc.current && stream) {
      addTracksIfNotExists(pc.current, stream);
    }
  }, []);

  const removeVideoFromPeerConnection = useCallback((stream) => {
    if (pc.current && stream) {
      removeVideoTracks(pc.current, stream);
    }
  }, []);

  const handleSignal = useCallback(async (signalData) => {
    if (!pc.current) {
      console.log("PC not ready, skipping signal");
      return;
    }

    try {
      await processSignal(pc.current, signalData, (answer) => {
        if (onAnswerCreated) {
          onAnswerCreated(answer);
        }
      });
    } catch (error) {
      console.error("Error processing signal:", error);
    }
  }, [onAnswerCreated]);

  const createOffer = useCallback(async () => {
    if (!pc.current) {
      console.warn("PC not initialized");
      return;
    }

    try {
      await createAndSendOffer(pc.current, (offer) => {
        if (onOfferCreated) {
          onOfferCreated(offer);
        }
      });
    } catch (error) {
      console.error("Error creating offer:", error);
      throw error;
    }
  }, [onOfferCreated]);

  const replaceVideoTrack = useCallback(async (newTrack) => {
    if (!pc.current) {
      console.warn("PC not initialized for replaceVideoTrack");
      return false;
    }
    try {
      const senders = pc.current.getSenders();
      const videoSender = senders.find(s => (s.track && s.track.kind === "video"));
      if (videoSender) {
        await videoSender.replaceTrack(newTrack);
        console.log("Replaced video sender track with new track id:", newTrack.id);
      } else {
        // No video sender found - add track directly
        pc.current.addTrack(newTrack);
        console.log("No video sender found; added track directly");
      }
      return true;
    } catch (err) {
      console.error("Error replacing video track:", err);
      throw err;
    }
  }, []);

  const closePeerConnection = useCallback(() => {
    if (pc.current) {
      pc.current.close();
      pc.current = null;
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      closePeerConnection();
    };
  }, [closePeerConnection]);

  return {
    pc: pc.current,
    setRemoteVideoRef,
    initializePeerConnection,
    addStreamToPeerConnection,
    removeVideoFromPeerConnection,
    handleSignal,
    createOffer,
    replaceVideoTrack,
    closePeerConnection,
    getSenders: () => pc.current ? pc.current.getSenders() : []
  };
};


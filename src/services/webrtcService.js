import { ICE_SERVERS } from "../utils/constants";

// ICE candidate queue per peer connection (using WeakMap for automatic cleanup)
const iceCandidateQueues = new WeakMap();

/**
 * Get or create ICE candidate queue for a peer connection
 * @param {RTCPeerConnection} pc - Peer connection
 * @returns {Array} Queue of ICE candidates
 */
const getIceCandidateQueue = (pc) => {
  if (!iceCandidateQueues.has(pc)) {
    iceCandidateQueues.set(pc, []);
  }
  return iceCandidateQueues.get(pc);
};

/**
 * Process queued ICE candidates for a peer connection
 * @param {RTCPeerConnection} pc - Peer connection
 * @returns {Promise<void>}
 */
const processQueuedIceCandidates = async (pc) => {
  const queue = getIceCandidateQueue(pc);
  if (queue.length === 0) return;

  console.log(`Processing ${queue.length} queued ICE candidates...`);
  const candidates = queue.splice(0); // Clear queue and get all candidates
  
  for (const candidate of candidates) {
    try {
      await pc.addIceCandidate(new RTCIceCandidate(candidate));
      console.log("Added queued ICE candidate");
    } catch (e) {
      console.log("Error adding queued ICE candidate:", e.message);
    }
  }
};

/**
 * Create a new RTCPeerConnection with configured ICE servers
 * @param {Function} onIceCandidate - Callback for ICE candidates
 * @param {Function} onTrack - Callback for remote tracks
 * @param {Function} onConnectionStateChange - Callback for connection state changes
 * @returns {RTCPeerConnection} Peer connection instance
 */
export const createPeerConnection = ({
  onIceCandidate,
  onTrack,
  onConnectionStateChange,
  onSignalingStateChange,
  onIceConnectionStateChange
}) => {
  console.log("=== Creating PeerConnection ===");
  
  const pc = new RTCPeerConnection({
    iceServers: ICE_SERVERS
  });

  if (onIceCandidate) {
    pc.onicecandidate = (e) => {
      console.log("ICE candidate:", e.candidate ? "got candidate" : "gathering complete");
      if (e.candidate && onIceCandidate) {
        onIceCandidate(e.candidate);
      }
    };
  }

  if (onTrack) {
    pc.ontrack = (e) => {
      try {
        const stream = (e.streams && e.streams[0]) || null;
        const trackIds = stream ? stream.getTracks().map(t => t.id).join(',') : '';
        console.log("=== ONTRACK FIRED ===", "kind:", e.track.kind, "streams:", e.streams.length, "trackIds:", trackIds);
        onTrack(e, stream);
      } catch (err) {
        console.error("ontrack handler error:", err);
      }
    };
  }

  if (onConnectionStateChange) {
    pc.onconnectionstatechange = () => {
      console.log("Connection state:", pc.connectionState);
      onConnectionStateChange(pc.connectionState);
    };
  }

  if (onSignalingStateChange) {
    pc.onsignalingstatechange = () => {
      console.log("Signaling state:", pc.signalingState);
      onSignalingStateChange(pc.signalingState);
    };
  }

  if (onIceConnectionStateChange) {
    pc.oniceconnectionstatechange = () => {
      console.log("ICE connection state:", pc.iceConnectionState);
      onIceConnectionStateChange(pc.iceConnectionState);
    };
  }

  console.log("PeerConnection created successfully");
  return pc;
};

/**
 * Add tracks from stream to peer connection if they don't already exist
 * @param {RTCPeerConnection} pc - Peer connection
 * @param {MediaStream} stream - Stream containing tracks to add
 */
export const addTracksIfNotExists = (pc, stream) => {
  if (!pc || !stream) {
    console.warn("addTracksIfNotExists: PC or stream is null", { pc: !!pc, stream: !!stream });
    return;
  }
  
  const tracks = stream.getTracks();
  console.log(`addTracksIfNotExists: Stream has ${tracks.length} tracks:`, 
    tracks.map(t => `${t.kind}:${t.id}:${t.enabled ? 'enabled' : 'disabled'}`).join(', '));
  
  const senders = pc.getSenders() || [];
  let addedCount = 0;
  tracks.forEach(track => {
    const exists = senders.some(s => s.track && s.track.id === track.id);
    if (!exists) {
      try {
        pc.addTrack(track, stream);
        console.log(`✓ Added ${track.kind} track: ${track.id}`);
        addedCount++;
      } catch (e) {
        console.error(`✗ Failed to add ${track.kind} track:`, e.message);
      }
    } else {
      console.log(`- Skipped duplicate ${track.kind} track: ${track.id}`);
    }
  });
  
  console.log(`addTracksIfNotExists: Added ${addedCount} new tracks. Total senders: ${pc.getSenders().length}`);
};

/**
 * Remove video tracks from peer connection
 * @param {RTCPeerConnection} pc - Peer connection
 * @param {MediaStream} stream - Stream containing video tracks to remove
 */
export const removeVideoTracks = (pc, stream) => {
  if (!pc || !stream) return;
  
  stream.getVideoTracks().forEach(track => {
    pc.getSenders().forEach(sender => {
      if (sender.track === track) {
        pc.removeTrack(sender);
      }
    });
  });
};

/**
 * Process WebRTC signaling data (offer/answer/ICE candidate)
 * @param {RTCPeerConnection} pc - Peer connection
 * @param {Object} signalData - Signaling data (offer, answer, or ICE candidate)
 * @param {Function} onAnswerCreated - Callback when answer is created (for offer handler)
 * @returns {Promise<void>}
 */
export const processSignal = async (pc, signalData, onAnswerCreated) => {
  if (!pc || !signalData) {
    console.warn("PC or signal data missing");
    return;
  }

  try {
    if (signalData.type === "offer") {
      console.log("=== RECEIVED OFFER ===");
      if (!signalData.sdp) {
        console.warn("Offer missing sdp");
        return;
      }
      console.log("Setting remote description (offer)...");
      await pc.setRemoteDescription(new RTCSessionDescription(signalData));
      // Process any queued ICE candidates now that remote description is set
      await processQueuedIceCandidates(pc);
      console.log("Creating answer...");
      const answer = await pc.createAnswer();
      console.log("Setting local description (answer)...");
      await pc.setLocalDescription(answer);
      console.log("Sending answer...");
      if (onAnswerCreated) {
        onAnswerCreated(answer);
      }
      console.log("=== ANSWER SENT ===");
    } else if (signalData.type === "answer") {
      console.log("=== RECEIVED ANSWER ===");
      if (!signalData.sdp) {
        console.warn("Answer missing sdp");
        return;
      }
      console.log("Setting remote description (answer)...");
      await pc.setRemoteDescription(new RTCSessionDescription(signalData));
      // Process any queued ICE candidates now that remote description is set
      await processQueuedIceCandidates(pc);
      console.log("=== ANSWER SET ===");
    } else if (signalData.candidate) {
      console.log("Adding ICE candidate...");
      // Check if remote description is set, if not, queue the candidate
      if (!pc.remoteDescription || pc.remoteDescription.type === null) {
        console.log("Remote description not set, queueing ICE candidate");
        const queue = getIceCandidateQueue(pc);
        queue.push(signalData);
      } else {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(signalData));
          console.log("ICE candidate added successfully");
        } catch (e) {
          console.log("ICE error (may be late):", e.message);
        }
      }
    } else {
      console.log("Unknown signal type:", signalData);
    }
  } catch (error) {
    console.error("Signal processing error:", error, "data:", signalData);
    throw error;
  }
};

/**
 * Create and send offer
 * @param {RTCPeerConnection} pc - Peer connection
 * @param {Function} onOfferCreated - Callback with the created offer
 * @returns {Promise<void>}
 */
export const createAndSendOffer = async (pc, onOfferCreated) => {
  if (!pc) {
    console.warn("PC not initialized");
    return;
  }
  
  try {
    const senders = pc.getSenders();
    console.log("=== CREATING OFFER ===");
    console.log(`Current senders before offer: ${senders.length}`);
    senders.forEach((sender, index) => {
      if (sender.track) {
        console.log(`  Sender ${index}: ${sender.track.kind} track (${sender.track.id}) - ${sender.track.enabled ? 'enabled' : 'disabled'}`);
      } else {
        console.log(`  Sender ${index}: no track`);
      }
    });
    
    const offer = await pc.createOffer();
    
    // Check if offer SDP contains video
    const hasVideo = offer.sdp && offer.sdp.includes('m=video');
    const hasAudio = offer.sdp && offer.sdp.includes('m=audio');
    console.log(`Offer created - Contains video: ${hasVideo}, Contains audio: ${hasAudio}`);
    
    console.log("Setting as local description...");
    await pc.setLocalDescription(offer);
    console.log("Sending offer...");
    if (onOfferCreated) {
      onOfferCreated(offer);
    }
    console.log("=== OFFER SENT ===");
  } catch (error) {
    console.error("Error creating offer:", error);
    throw error;
  }
};


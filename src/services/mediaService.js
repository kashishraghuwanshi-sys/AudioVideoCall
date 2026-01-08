import { AUDIO_CONSTRAINTS, VIDEO_CONSTRAINTS } from "../utils/constants";

/**
 * Get user media stream with specified constraints
 * @param {Object} options - Media constraints
 * @param {boolean} options.audio - Whether to request audio
 * @param {boolean} options.video - Whether to request video
 * @returns {Promise<MediaStream>} Media stream
 */
export const getUserMedia = async ({ audio = false, video = false }) => {
  const constraints = {
    audio: audio ? AUDIO_CONSTRAINTS : false,
    video: video ? VIDEO_CONSTRAINTS : false
  };

  return await navigator.mediaDevices.getUserMedia(constraints);
};

/**
 * Get audio-only stream
 * @returns {Promise<MediaStream>} Audio stream
 */
export const getAudioStream = async () => {
  return await getUserMedia({ audio: true, video: false });
};

/**
 * Get video stream (with audio)
 * @returns {Promise<MediaStream>} Video stream
 */
export const getVideoStream = async () => {
  return await getUserMedia({ audio: true, video: true });
};

/**
 * Stop all tracks in a stream
 * @param {MediaStream} stream - Stream to stop
 */
export const stopStream = (stream) => {
  if (stream) {
    stream.getTracks().forEach(track => track.stop());
  }
};

/**
 * Enable or disable audio tracks in a stream
 * @param {MediaStream} stream - Stream to modify
 * @param {boolean} enabled - Whether to enable tracks
 */
export const setAudioEnabled = (stream, enabled) => {
  if (stream) {
    stream.getAudioTracks().forEach(track => {
      track.enabled = enabled;
    });
  }
};

/**
 * Get video track from stream
 * @param {MediaStream} stream - Stream to get video from
 * @returns {MediaStreamTrack|null} Video track or null
 */
export const getVideoTrack = (stream) => {
  if (!stream) return null;
  const tracks = stream.getVideoTracks();
  return tracks.length > 0 ? tracks[0] : null;
};

/**
 * Add video track to existing stream
 * @param {MediaStream} stream - Stream to add video to
 * @returns {Promise<MediaStream>} Updated stream with video
 */
export const addVideoToStream = async (stream) => {
  const videoStream = await getUserMedia({ audio: false, video: true });
  const videoTrack = getVideoTrack(videoStream);
  
  if (videoTrack && stream) {
    try {
      stream.addTrack(videoTrack);
    } catch (e) {
      console.warn('Could not add track to stream:', e.message);
    }
  }
  
  // Stop the temporary video stream (track is now in main stream)
  videoStream.getTracks().forEach(track => {
    if (track !== videoTrack) track.stop();
  });
  
  return stream;
};

/**
 * Remove video tracks from stream
 * @param {MediaStream} stream - Stream to remove video from
 */
export const removeVideoFromStream = (stream) => {
  if (stream) {
    stream.getVideoTracks().forEach(track => track.stop());
  }
};

/**
 * Enumerate available video input devices
 * @returns {Promise<Array<{deviceId:string,label:string}>>}
 */
export const enumerateVideoDevices = async () => {
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices
      .filter(d => d.kind === 'videoinput')
      .map(d => ({ deviceId: d.deviceId, label: d.label }));
  } catch (err) {
    console.error('Error enumerating devices:', err);
    return [];
  }
};

/**
 * Get a video stream from a specific deviceId
 * @param {string} deviceId
 * @returns {Promise<MediaStream>} Video-only stream (no audio)
 */
export const getVideoStreamByDevice = async (deviceId) => {
  const constraints = {
    audio: false,
    video: {
      ...VIDEO_CONSTRAINTS,
      deviceId: { exact: deviceId }
    }
  };

  return await navigator.mediaDevices.getUserMedia(constraints);
};


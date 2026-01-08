import { useRef, useCallback } from "react";
import {
  getAudioStream,
  getVideoStream,
  getVideoStreamByDevice,
  enumerateVideoDevices,
  stopStream,
  setAudioEnabled,
  addVideoToStream,
  removeVideoFromStream
} from "../services/mediaService";

/**
 * Custom hook for managing local media stream
 * @param {boolean} localMuted - Whether local audio is muted
 * @returns {Object} Media stream management functions
 */
export const useMediaStream = (localMuted = false) => {
  const localStream = useRef(null);

  const getAudio = useCallback(async () => {
    try {
      const stream = await getAudioStream();
      setAudioEnabled(stream, !localMuted);
      localStream.current = stream;
      return stream;
    } catch (error) {
      console.error("Error getting audio stream:", error);
      throw error;
    }
  }, [localMuted]);

  const getVideo = useCallback(async () => {
    try {
      const stream = await getVideoStream();
      setAudioEnabled(stream, !localMuted);
      localStream.current = stream;
      return stream;
    } catch (error) {
      console.error("Error getting video stream:", error);
      throw error;
    }
  }, [localMuted]);

  const getMediaForCallType = useCallback(async (callType) => {
    if (callType === "video") {
      return await getVideo();
    } else {
      return await getAudio();
    }
  }, [getAudio, getVideo]);

  const stopLocalStream = useCallback(() => {
    if (localStream.current) {
      stopStream(localStream.current);
      localStream.current = null;
    }
  }, []);

  const toggleMute = useCallback((muted) => {
    if (localStream.current) {
      setAudioEnabled(localStream.current, !muted);
    }
  }, []);

  const addVideo = useCallback(async () => {
    if (!localStream.current) {
      throw new Error("No local stream available");
    }
    await addVideoToStream(localStream.current);
    return localStream.current;
  }, []);

  const removeVideo = useCallback(() => {
    if (localStream.current) {
      removeVideoFromStream(localStream.current);
    }
  }, []);

  const listVideoDevices = useCallback(async () => {
    try {
      return await enumerateVideoDevices();
    } catch (error) {
      console.error("Error listing video devices:", error);
      return [];
    }
  }, []);

  const switchCamera = useCallback(async (deviceId) => {
    try {
      const tmpStream = await getVideoStreamByDevice(deviceId);
      const newTrack = tmpStream.getVideoTracks()[0];
      if (!newTrack) throw new Error("No video track available from device");

      // Preserve existing audio tracks (if any)
      const existingAudioTracks = localStream.current ? localStream.current.getAudioTracks() : [];

      // Stop only the old video tracks (do not stop audio)
      if (localStream.current) {
        localStream.current.getVideoTracks().forEach(t => t.stop());
      }

      // Build a new MediaStream so React sees a new object reference
      const newLocalStream = new MediaStream();
      existingAudioTracks.forEach(t => newLocalStream.addTrack(t));
      newLocalStream.addTrack(newTrack);

      // Stop extra tracks from temporary stream (if any)
      tmpStream.getTracks().forEach(t => { if (t !== newTrack) t.stop(); });

      // Replace reference
      localStream.current = newLocalStream;

      return { newStream: newLocalStream, newTrack };
    } catch (error) {
      console.error("Error switching camera:", error);
      throw error;
    }
  }, []);

  return {
    localStream,
    getAudio,
    getVideo,
    getMediaForCallType,
    stopLocalStream,
    toggleMute,
    addVideo,
    removeVideo,
    listVideoDevices,
    switchCamera
  };
};


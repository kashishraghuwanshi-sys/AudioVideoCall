import { useEffect, useRef, useCallback } from "react";
import { SocketService } from "../services/socketService";
import { SOCKET_EVENTS } from "../utils/constants";
import { ROOM_ID } from "../utils/config";

/**
 * Custom hook for managing Socket.IO connection and events
 * @param {Object} handlers - Event handler functions
 * @returns {Object} Socket instance and emit functions
 */
export const useSocket = (handlers = {}) => {
  const socketService = useRef(new SocketService());
  const socket = useRef(null);

  useEffect(() => {
    // Connect socket
    socket.current = socketService.current.connect();
    socket.current.emit(SOCKET_EVENTS.JOIN, ROOM_ID);

    // Register event handlers
    const {
      onIncomingCall,
      onCallAccepted,
      onCallRejected,
      onCallEnded,
      onVideoAdded,
      onVideoRemoved,
      onSignal,
      onUserJoined
    } = handlers;

    if (onIncomingCall) {
      socket.current.on(SOCKET_EVENTS.INCOMING_CALL, onIncomingCall);
    }

    if (onCallAccepted) {
      socket.current.on(SOCKET_EVENTS.CALL_ACCEPTED, onCallAccepted);
    }

    if (onCallRejected) {
      socket.current.on(SOCKET_EVENTS.CALL_REJECTED, onCallRejected);
    }

    if (onCallEnded) {
      socket.current.on(SOCKET_EVENTS.CALL_ENDED, onCallEnded);
    }

    if (onVideoAdded) {
      socket.current.on(SOCKET_EVENTS.VIDEO_ADDED, onVideoAdded);
    }

    if (onVideoRemoved) {
      socket.current.on(SOCKET_EVENTS.VIDEO_REMOVED, onVideoRemoved);
    }

    if (onSignal) {
      socket.current.on(SOCKET_EVENTS.SIGNAL, onSignal);
    }

    if (onUserJoined) {
      socket.current.on(SOCKET_EVENTS.USER_JOINED, onUserJoined);
    }

    // Cleanup
    return () => {
      if (socket.current) {
        socket.current.off(SOCKET_EVENTS.INCOMING_CALL, onIncomingCall);
        socket.current.off(SOCKET_EVENTS.CALL_ACCEPTED, onCallAccepted);
        socket.current.off(SOCKET_EVENTS.CALL_REJECTED, onCallRejected);
        socket.current.off(SOCKET_EVENTS.CALL_ENDED, onCallEnded);
        socket.current.off(SOCKET_EVENTS.VIDEO_ADDED, onVideoAdded);
        socket.current.off(SOCKET_EVENTS.VIDEO_REMOVED, onVideoRemoved);
        socket.current.off(SOCKET_EVENTS.SIGNAL, onSignal);
        socket.current.off(SOCKET_EVENTS.USER_JOINED, onUserJoined);
      }
    };
  }, [
    handlers.onIncomingCall,
    handlers.onCallAccepted,
    handlers.onCallRejected,
    handlers.onCallEnded,
    handlers.onVideoAdded,
    handlers.onVideoRemoved,
    handlers.onSignal,
    handlers.onUserJoined
  ]);

  const emitCallRequest = useCallback((callType) => {
    if (socket.current) {
      socket.current.emit(SOCKET_EVENTS.CALL_REQUEST, { roomId: ROOM_ID, callType });
    }
  }, []);

  const emitCallAccept = useCallback(() => {
    if (socket.current) {
      socket.current.emit(SOCKET_EVENTS.CALL_ACCEPT, { roomId: ROOM_ID });
    }
  }, []);

  const emitCallReject = useCallback(() => {
    if (socket.current) {
      socket.current.emit(SOCKET_EVENTS.CALL_REJECT, { roomId: ROOM_ID });
    }
  }, []);

  const emitCallEnd = useCallback(() => {
    if (socket.current) {
      socket.current.emit(SOCKET_EVENTS.CALL_END, { roomId: ROOM_ID });
    }
  }, []);

  const emitAddVideo = useCallback(() => {
    if (socket.current) {
      socket.current.emit(SOCKET_EVENTS.ADD_VIDEO, { roomId: ROOM_ID });
    }
  }, []);

  const emitRemoveVideo = useCallback(() => {
    if (socket.current) {
      socket.current.emit(SOCKET_EVENTS.REMOVE_VIDEO, { roomId: ROOM_ID });
    }
  }, []);

  const emitSignal = useCallback((data) => {
    if (socket.current) {
      socket.current.emit(SOCKET_EVENTS.SIGNAL, { roomId: ROOM_ID, data });
    }
  }, []);

  return {
    socket: socket.current,
    emitCallRequest,
    emitCallAccept,
    emitCallReject,
    emitCallEnd,
    emitAddVideo,
    emitRemoveVideo,
    emitSignal
  };
};


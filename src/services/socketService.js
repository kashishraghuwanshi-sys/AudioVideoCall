import io from "socket.io-client";
import { SIGNALING_SERVER } from "../utils/config";

/**
 * Creates and manages Socket.IO connection
 * @returns {Object} Socket instance
 */
export const createSocketConnection = () => {
  return io(SIGNALING_SERVER);
};

/**
 * Socket service wrapper for managing connection lifecycle
 */
export class SocketService {
  constructor() {
    this.socket = null;
  }

  connect() {
    if (!this.socket) {
      this.socket = createSocketConnection();
    }
    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  getSocket() {
    return this.socket;
  }

  isConnected() {
    return this.socket && this.socket.connected;
  }
}


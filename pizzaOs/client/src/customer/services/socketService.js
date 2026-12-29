import { io } from "socket.io-client";

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

let socket = null;
let activeToken = null;
let listeners = new Map();

export const connectSocket = (token) => {
  if (!token) {
    return null;
  }

  // Reuse existing socket for the same token if it is connected.
  if (socket && activeToken === token && !socket.disconnected) {
    return socket;
  }

  // Different token or disconnected socket: reset and reconnect.
  disconnectSocket();

  socket = io(SOCKET_URL, {
    auth: { token },
    transports: ["websocket", "polling"],
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
  });

  activeToken = token;

  socket.on("connect", () => {
    // Connection established; server-side auth middleware handles room join.
  });

  socket.on("disconnect", () => {
    // Auto-reconnect is handled by socket.io client.
  });

  socket.on("connect_error", (error) => {
    // Surface via useOrderTracking listener.
  });

  return socket;
};

export const getSocket = () => socket;

export const isSocketConnected = () => !!socket && !socket.disconnected;

export const on = (event, handler) => {
  const s = getSocket();
  if (!s) return;
  s.on(event, handler);
  listeners.set(event, handler);
};

export const off = (event) => {
  const s = getSocket();
  if (!s) return;
  const handler = listeners.get(event);
  if (handler) {
    s.off(event, handler);
    listeners.delete(event);
  }
};

export const disconnectSocket = () => {
  listeners.forEach((handler, event) => {
    if (socket) socket.off(event, handler);
  });
  listeners.clear();
  if (socket) {
    socket.disconnect();
    socket = null;
  }
  activeToken = null;
};

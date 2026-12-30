import { io } from "socket.io-client";

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

let socket = null;
let activeToken = null;
const listeners = new Map();

export const connectKitchenSocket = (token) => {
  if (!token) return null;

  if (socket && activeToken === token && !socket.disconnected) {
    return socket;
  }

  disconnectKitchenSocket();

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
    // Connected; server-side auth handles room join.
  });

  socket.on("disconnect", () => {
    // Auto-reconnect handled by socket.io client.
  });

  socket.on("connect_error", () => {
    // Surface via Kitchen page connection indicator.
  });

  return socket;
};

export const getKitchenSocket = () => socket;

export const isKitchenSocketConnected = () =>
  !!socket && !socket.disconnected;

export const onKitchenEvent = (event, handler) => {
  const s = getKitchenSocket();
  if (!s) return;
  // Prevent duplicate listeners for the same event.
  const existing = listeners.get(event);
  if (existing) {
    s.off(event, existing);
  }
  s.on(event, handler);
  listeners.set(event, handler);
};

export const offKitchenEvent = (event) => {
  const s = getKitchenSocket();
  if (!s) return;
  const handler = listeners.get(event);
  if (handler) {
    s.off(event, handler);
    listeners.delete(event);
  }
};

export const disconnectKitchenSocket = () => {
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
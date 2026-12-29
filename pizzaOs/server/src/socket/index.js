import { Server } from "socket.io";
import trackingAuth from "./auth.js";
import handleConnection from "./events.js";

let io = null;

export const initSocket = (httpServer, options = {}) => {
  if (io) {
    return io;
  }

  const allowedOrigins = (
    process.env.CLIENT_URL || ""
  )
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  io = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error("Origin not allowed by CORS"));
      },
      credentials: true,
    },
    ...options,
  });

  io.use(trackingAuth);
  io.on("connection", handleConnection);

  return io;
};

export const getIO = () => {
  if (!io) {
    throw new Error("Socket.IO not initialized");
  }
  return io;
};

export default { initSocket, getIO };

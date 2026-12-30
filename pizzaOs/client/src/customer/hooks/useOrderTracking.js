import { useState, useEffect, useRef, useCallback } from "react";
import axios from "axios";

import {
  connectSocket,
  disconnectSocket,
  isSocketConnected,
} from "../services/socketService";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const trackingApi = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

export const useOrderTracking = (orderNumber, token) => {
  const [status, setStatus] = useState(null);
  const [order, setOrder] = useState(null);
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState(null);
  const [reconnecting, setReconnecting] = useState(false);

  const socketRef = useRef(null);
  const mountedRef = useRef(true);

  const fetchSummary = useCallback(async () => {
    if (!token) return;
    try {
      const response = await trackingApi.get("/public/orders/tracking-summary", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (response.data && response.data.success && response.data.order) {
        const summary = response.data.order;
        setOrder(summary);
        setStatus(summary.orderStatus);
      }
    } catch (err) {
      // summary fetch is best-effort; socket still provides live updates
    }
  }, [token]);

  useEffect(() => {
    mountedRef.current = true;

    if (!token || !orderNumber) {
      setError("Order tracking is not available.");
      setConnecting(false);
      return;
    }

    setConnecting(true);
    setError(null);

    const socket = connectSocket(token);
    socketRef.current = socket;

    if (!socket) {
      setConnecting(false);
      setError("Unable to establish tracking connection.");
      return;
    }

    const handleConnected = (data) => {
      setConnecting(false);
      setConnected(true);
      setReconnecting(false);
      setError(null);
      if (data && data.status) {
        setStatus(data.status);
      }
      if (data && data.orderNumber) {
        fetchSummary();
      }
    };

    const handleStatusUpdated = (payload) => {
      if (!payload) return;
      if (payload.orderNumber && payload.orderNumber !== orderNumber) return;
      setConnected(true);
      setConnecting(false);
      setReconnecting(false);
      setStatus(payload.currentStatus);
      setOrder((prev) =>
        prev
          ? {
              ...prev,
              orderStatus: payload.currentStatus,
              updatedAt: payload.updatedAt,
            }
          : prev
      );
    };

    const handleDisconnect = () => {
      setConnected(false);
      setConnecting(false);
      setReconnecting(true);
    };

    const handleReconnect = () => {
      setConnected(true);
      setConnecting(false);
      setReconnecting(false);
      fetchSummary();
    };

    const handleConnectError = (err) => {
      setConnecting(false);
      setConnected(false);
      setError(err && err.message ? err.message : "Tracking connection failed.");
    };

    socket.on("tracking:connected", handleConnected);
    socket.on("order:statusUpdated", handleStatusUpdated);
    socket.on("disconnect", handleDisconnect);
    socket.on("reconnect", handleReconnect);
    socket.on("connect_error", handleConnectError);

    fetchSummary();

    // Polling: fetch summary every 15s as fallback (always active)
    const pollInterval = setInterval(() => {
      fetchSummary();
    }, 15000);

    return () => {
      mountedRef.current = false;
      clearInterval(pollInterval);
      socket.off("tracking:connected", handleConnected);
      socket.off("order:statusUpdated", handleStatusUpdated);
      socket.off("disconnect", handleDisconnect);
      socket.off("reconnect", handleReconnect);
      socket.off("connect_error", handleConnectError);
    };
  }, [orderNumber, token, fetchSummary]);

  useEffect(() => {
    return () => {
      mountedRef.current = false;
    };
  }, []);

  return {
    status,
    order,
    connected,
    connecting,
    reconnecting,
    error,
    isConnected: isSocketConnected(),
  };
};

export default useOrderTracking;

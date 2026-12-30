const ORDER_ROOM = (orderId) => `order:${orderId}`;
const RESTAURANT_ROOM = (restaurantId) => `restaurant:${restaurantId}`;

export default (socket) => {
  if (socket.isStaff) {
    const room = RESTAURANT_ROOM(socket.restaurantId);
    socket.join(room);

    socket.emit("kitchen:connected", {
      restaurantId: socket.restaurantId,
      role: socket.role,
      room,
    });

    socket.on("disconnect", () => {
      socket.leave(room);
    });

    socket.on("error", () => {
      socket.disconnect(true);
    });

    return;
  }

  // Customer tracking (existing behavior)
  const room = ORDER_ROOM(socket.orderId);

  socket.join(room);

  socket.emit("tracking:connected", {
    orderNumber: socket.orderNumber,
    status: socket.orderStatus,
    room,
  });

  socket.on("disconnect", () => {
    socket.leave(room);
  });

  socket.on("error", () => {
    socket.disconnect(true);
  });
};
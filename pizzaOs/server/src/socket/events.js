const ORDER_ROOM = (orderId) => `order:${orderId}`;

export default (socket) => {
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

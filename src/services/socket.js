module.exports = (io) => {
  io.on('connection', (socket) => {
    console.log('🔌 Client connected:', socket.id);

    // Join personal room for messages
    socket.on('join_user', (userId) => {
      socket.join(userId);
      console.log('👤 User joined room:', userId);
    });

    // Join ride room for tracking
    socket.on('join_ride', (rideId) => {
      socket.join('ride_' + rideId);
      console.log('🚗 Joined ride room:', rideId);
    });

    // Driver location update
    socket.on('driver_location', (data) => {
      socket.to('ride_' + data.rideId).emit('location_update', {
        ...data, timestamp: new Date().toISOString()
      });
    });

    // Passenger sends message
    socket.on('send_message', (data) => {
      socket.to(data.recipientId).emit('new_message', {
        ...data, timestamp: new Date().toISOString()
      });
    });

    // Driver accepts booking
    socket.on('booking_accepted', (data) => {
      socket.to(data.passengerId).emit('booking_confirmed', data);
    });

    // SOS alert
    socket.on('sos_alert', (data) => {
      console.log('🆘 SOS from:', data.userId, 'at ride:', data.rideId);
      io.emit('sos_alert', { ...data, timestamp: new Date().toISOString() });
    });

    socket.on('disconnect', () => {
      console.log('🔌 Client disconnected:', socket.id);
    });
  });
};

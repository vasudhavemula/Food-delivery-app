// backend/socketHandler.js
const Order = require('./models/Order');
const { dynamicOrdersDB, updateCachedOrderItems } = require('./mockDb');
const messagesDB = new Map(); 

module.exports = (io, socket) => {
  console.log(`⚡ Client connected to real-time layer: ${socket.id}`);

  socket.on('joinOrderRoom', (orderId) => {
    socket.join(orderId);
    console.log(`🔌 Client joined communications room: ${orderId}`);
  });

  // 📡 REAL-TIME GPS STREAM TRACKING CHANNEL
  socket.on('updateDriverLocation', ({ orderId, location }) => {
    console.log(`📍 [GPS Active Stream] Order ${orderId}: Lat ${location.lat.toFixed(5)}, Lng ${location.lng.toFixed(5)}`);
    // Relay location changes safely to monitoring client UIs in the same room
    socket.to(orderId).emit('driverLocationChanged', { orderId, location });
  });

  // 🛡️ DUAL-LAYER STATE UPDATE ENGINE
  socket.on('updateStatus', async ({ orderId, status }) => {
    try {
      let statusUpdated = false;
      let finalStatus = status;

      const mockOrder = dynamicOrdersDB.find(o => o._id === orderId);
      if (mockOrder) {
        mockOrder.status = status;
        finalStatus = mockOrder.status;
        statusUpdated = true;
        console.log(`🧠 [Cache Layer Sync]: Order ${orderId} shifted status to -> ${status}`);
      }

      if (!statusUpdated && Order) {
        if (orderId.match(/^[0-9a-fA-F]{24}$/)) {
          const updatedOrder = await Order.findByIdAndUpdate(orderId, { status }, { new: true });
          if (updatedOrder) {
            finalStatus = updatedOrder.status;
            statusUpdated = true;
            console.log(`🗄️ [Database Layer Sync]: MongoDB Order ${orderId} shifted status to -> ${status}`);
          }
        }
      }

      if (statusUpdated) {
        io.to(orderId).emit('statusChanged', { orderId, status: finalStatus });
        io.emit('orderStatusUpdated', { _id: orderId, status: finalStatus });
      }
    } catch (error) {
      console.error("🔴 Real-time sync event failure:", error.message);
    }
  });

  // 🔄 SUDDEN ITEM ALTERATION ROUTING PIPELINE
  socket.on('modifyOrderItems', ({ orderId, items }) => {
    console.log(`🔄 [Item Change Request] Updating payload matrix for Order ID: ${orderId}`);
    
    // Process modification inside the memory data tier
    const updatedOrder = updateCachedOrderItems(orderId, items);
    
    if (updatedOrder) {
      // Sync all frontends by broadcasting the new item array and updated bill total
      io.emit('orderItemsAltered', { 
        orderId, 
        items: updatedOrder.items, 
        totalPrice: updatedOrder.totalPrice 
      });
      console.log(`✅ [Item Change Sync complete] Structural changes broadcasted.`);
    }
  });

  socket.on('sendMessage', ({ orderId, message, sender }) => {
    const freshMessage = { orderId, sender, message, timestamp: new Date() };
    if (!messagesDB.has(orderId)) messagesDB.set(orderId, []);
    messagesDB.get(orderId).push(freshMessage);
    io.to(orderId).emit('receiveMessage', freshMessage);
  });

  socket.on('getMessages', (orderId) => {
    socket.emit('previousMessages', messagesDB.get(orderId) || []);
  });

  socket.on('disconnect', () => {
    console.log(`🛑 Client disconnected: ${socket.id}`);
  });
};
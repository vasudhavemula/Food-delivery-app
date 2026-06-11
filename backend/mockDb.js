// backend/mockDb.js

// Shared in-memory dataset array for active delivery tracking
const dynamicOrdersDB = [];

// Helper utility to safely alter item structures and recalculate total bills in real-time
const updateCachedOrderItems = (orderId, newItems) => {
  const order = dynamicOrdersDB.find(o => o._id === orderId);
  if (order) {
    order.items = newItems;
    // Recalculate total bill automatically using an item array reduce loop ($12 base flat fee per unit)
    order.totalPrice = newItems.reduce((acc, item) => acc + (12.00 * item.quantity), 0);
    return order;
  }
  return null;
};

module.exports = { dynamicOrdersDB, updateCachedOrderItems };
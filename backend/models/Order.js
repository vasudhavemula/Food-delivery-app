const mongoose = require('mongoose');

const OrderSchema = new mongoose.Schema({
  items: { type: Array, required: true },
  totalPrice: { type: Number, required: true },
  status: { 
    type: String, 
    enum: ['Placed', 'Arrived at Restaurant', 'Order Picked Up', 'Out for Delivery', 'Delivered'],
    default: 'Placed' 
  },
  deliveryLocation: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true }
  },
  customerName: String,
  customerId: String,
  driverId: String,
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Order', OrderSchema);
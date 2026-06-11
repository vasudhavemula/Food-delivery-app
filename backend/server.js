// backend/server.js
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "http://localhost:5173", methods: ["GET", "POST"] }
});

// Real-Time System Databases
let orders = [];
let activeChats = [];

let mockRestaurants = [
  {
    id: "rest_1",
    name: "The Royal Biryani Kitchen",
    cuisine: "Nizami Mughlai, Biryani",
    rating: 4.8,
    reviews: ["The Chicken Biryani is incredibly fragrant!", "Perfect spice levels, best in town."],
    menu: [
      { name: "Hyderabadi Chicken Biryani (Premium)", price: 14.50 },
      { name: "Mutton Juicy Biryani (Family Pack)", price: 22.00 },
      { name: "Mirchi Ka Salan Side", price: 3.50 }
    ]
  },
  {
    id: "rest_2",
    name: "The Cold Stone Creamery",
    cuisine: "Desserts, Ice Creams",
    rating: 4.7,
    reviews: ["Belgian chocolate was super rich and thick."],
    menu: [
      { name: "Belgian Chocolate Ice Cream scoop", price: 4.75 },
      { name: "Roasted Almond Fudge Premium Tub", price: 9.50 },
      { name: "Classic Vanilla Bean Sundae", price: 5.20 }
    ]
  }
];

// Seed initial active tracking order on startup
orders.push({
  _id: "order_999",
  driverId: "driver_123",
  restaurantName: "The Royal Biryani Kitchen",
  deliveryAddress: "786 Innovation Way, Tech Park",
  totalPrice: 36.50,
  status: "Preparing Your Meal",
  roadStatusText: "Rider is currently waiting at the restaurant kitchen loop.",
  items: [
    { name: "Hyderabadi Chicken Biryani (Premium)", quantity: 2 },
    { name: "Belgian Chocolate Ice Cream scoop", quantity: 1 }
  ]
});

// --- REST API ENDPOINTS ---
app.get('/api/orders', (req, res) => res.json(orders));

app.get('/api/restaurants', (req, res) => {
  const query = (req.query.search || "").toLowerCase();
  const filtered = mockRestaurants.filter(r => 
    r.name.toLowerCase().includes(query) || r.cuisine.toLowerCase().includes(query)
  );
  res.json(filtered);
});

// POST handling endpoint allowing customers to append feedback dynamically
app.post('/api/restaurants/:id/reviews', (req, res) => {
  const { id } = req.params;
  const { reviewText, rating } = req.body;
  
  const rest = mockRestaurants.find(r => r.id === id);
  if (rest) {
    rest.reviews.unshift(reviewText);
    // Recalculate basic average ranking score safely
    rest.rating = parseFloat(((rest.rating * 4 + rating) / 5).toFixed(1));
    io.emit('restaurantDataUpdated', mockRestaurants);
    return res.json({ success: true, restaurants: mockRestaurants });
  }
  res.status(404).json({ error: "Restaurant not located." });
});

// Quick recovery point endpoint
app.get('/api/test-seed', (req, res) => {
  orders = [{
    _id: "order_999",
    driverId: "driver_123",
    restaurantName: "The Royal Biryani Kitchen",
    deliveryAddress: "786 Innovation Way, Tech Park",
    totalPrice: 36.50,
    status: "Preparing Your Meal",
    roadStatusText: "Rider is currently waiting at the restaurant kitchen loop.",
    items: [
      { name: "Hyderabadi Chicken Biryani (Premium)", quantity: 2 },
      { name: "Belgian Chocolate Ice Cream scoop", quantity: 1 }
    ]
  }];
  res.json({ message: "Database re-seeded safely!", order: orders[0] });
});

// --- CORE GATEWAY SOCKET ROUTER ---
io.on('connection', (socket) => {
  console.log(`🔌 Attached active pipeline: ${socket.id}`);

  socket.on('updateStatus', ({ orderId, status, roadStatusText }) => {
    orders = orders.map(o => o._id === orderId ? { ...o, status, roadStatusText } : o);
    io.emit('orderStatusUpdated', { _id: orderId, status, roadStatusText });
  });

  socket.on('sendMessage', (msg) => {
    io.emit('receiveMessage', msg);
  });
});

server.listen(5000, () => console.log('🚀 Core backend engine running safely on port 5000'));
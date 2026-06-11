// frontend/src/components/CustomerPortal.jsx
import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';

const socket = io('http://localhost:5000');

const CustomerPortal = () => {
  const [restaurants, setRestaurants] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedRest, setSelectedRest] = useState(null);
  const [orderTracking, setOrderTracking] = useState(null);
  
  // Cart Management States
  const [cart, setCart] = useState([]);
  
  // Interactive Reviews States
  const [newReviewText, setNewReviewText] = useState('');
  const [userRating, setUserRating] = useState(5);
  
  const [chatInput, setChatInput] = useState('');
  const [chatLog, setChatLog] = useState([]);

  const loadRestaurants = () => {
    fetch(`http://localhost:5000/api/restaurants?search=${search}`)
      .then(res => res.json())
      .then(data => {
        setRestaurants(data);
        if(data.length > 0 && !selectedRest) setSelectedRest(data[0]);
        if(selectedRest) {
          const updatedSelection = data.find(r => r.id === selectedRest.id);
          setSelectedRest(updatedSelection);
        }
      });
  };

  useEffect(() => {
    loadRestaurants();
  }, [search]);

  useEffect(() => {
    fetch('http://localhost:5000/api/orders')
      .then(res => res.json())
      .then(data => { if(data.length > 0) setOrderTracking(data[0]); });

    socket.on('orderStatusUpdated', (updatedOrder) => {
      setOrderTracking(prev => prev && prev._id === updatedOrder._id ? { ...prev, status: updatedOrder.status, roadStatusText: updatedOrder.roadStatusText } : prev);
    });

    socket.on('restaurantDataUpdated', (freshData) => {
      setRestaurants(freshData);
      setSelectedRest(prev => prev ? freshData.find(r => r.id === prev.id) : null);
    });

    socket.on('receiveMessage', (msg) => {
      setChatLog(prev => [...prev, msg]);
    });

    return () => {
      socket.off('orderStatusUpdated');
      socket.off('restaurantDataUpdated');
      socket.off('receiveMessage');
    };
  }, [selectedRest]);

  // Cart Helper Operations
  const addToCart = (item) => {
    setCart(prevCart => {
      const existing = prevCart.find(i => i.name === item.name);
      if (existing) {
        return prevCart.map(i => i.name === item.name ? { ...i, qty: i.qty + 1 } : i);
      }
      return [...prevCart, { ...item, qty: 1 }];
    });
  };

  const removeFromCart = (itemName) => {
    setCart(prevCart => {
      const existing = prevCart.find(i => i.name === itemName);
      if (existing.qty === 1) {
        return prevCart.filter(i => i.name !== itemName);
      }
      return prevCart.map(i => i.name === itemName ? { ...i, qty: i.qty - 1 } : i);
    });
  };

  const clearCart = () => setCart([]);

  const getCartTotal = () => {
    return cart.reduce((total, item) => total + (item.price * item.qty), 0).toFixed(2);
  };

  const handleSendChat = (e) => {
    e.preventDefault();
    if(!chatInput.trim()) return;
    socket.emit('sendMessage', { sender: 'Customer', text: chatInput.trim() });
    setChatInput('');
  };

  const handleSubmitReview = (e) => {
    e.preventDefault();
    if(!newReviewText.trim()) return;

    fetch(`http://localhost:5000/api/restaurants/${selectedRest.id}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reviewText: newReviewText, rating: userRating })
    })
    .then(res => res.json())
    .then(() => {
      setNewReviewText('');
      alert("Review posted successfully! Thank you.");
    });
  };

  return (
    <div style={{ padding: '32px', background: '#F8FAFC', minHeight: '100vh', fontFamily: '"Inter", sans-serif', color: '#1E293B' }}>
      <div style={{ maxWidth: '1440px', margin: '0 auto' }}>
        
        {/* APP BRAND HEADER BAR */}
        <h2 style={{ color: '#EF4444', fontWeight: '900', fontSize: '32px', margin: '0 0 24px 0', letterSpacing: '-0.5px' }}>🍔 Hungry Hub</h2>
        
        {/* LIVE SEARCH FIELD */}
        <div style={{ marginBottom: '32px' }}>
          <input 
            type="text" 
            placeholder="🔍 Craving something? Search for 'Biryani', 'Ice Cream', or restaurant names..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: '100%', padding: '18px 24px', borderRadius: '16px', border: '1px solid #CBD5E1', fontSize: '16px', boxSizing: 'border-box', boxShadow: '0 4px 12px rgba(0,0,0,0.03)', outline: 'none', transition: 'all 0.2s' }}
          />
        </div>

        {/* THREE COLUMN GRID LAYOUT */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr 1fr', gap: '28px' }}>
          
          {/* COLUMN 1: RESTAURANT LIST */}
          <div>
            <h3 style={{ fontSize: '18px', fontWeight: '800', marginBottom: '16px', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Available Kitchens</h3>
            {restaurants.length === 0 ? (
              <p style={{ color: '#64748B', fontSize: '14px' }}>No matches found. Try searching for 'Biryani' or 'Ice cream'!</p>
            ) : (
              restaurants.map(r => (
                <div key={r.id} onClick={() => { setSelectedRest(r); clearCart(); }} style={{ padding: '20px', background: '#FFF', borderRadius: '16px', border: '2px solid', borderColor: selectedRest?.id === r.id ? '#EF4444' : 'transparent', cursor: 'pointer', marginBottom: '16px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.02)', transition: 'all 0.2s' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: '700', fontSize: '16px' }}>
                    <span>{r.name}</span>
                    <span style={{ color: '#FFF', background: '#10B981', padding: '4px 10px', borderRadius: '8px', fontSize: '13px' }}>⭐ {r.rating}</span>
                  </div>
                  <p style={{ color: '#64748B', fontSize: '14px', margin: '8px 0 0 0', fontWeight: '500' }}>{r.cuisine}</p>
                </div>
              ))
            )}
          </div>

          {/* COLUMN 2: ACTIVE MENU & DYNAMIC BASKET SELECTION */}
          <div>
            {selectedRest ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                
                {/* MENU VIEW PANEL */}
                <div style={{ background: '#FFF', padding: '24px', borderRadius: '16px', border: '1px solid #E2E8F0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.02)' }}>
                  <h3 style={{ margin: '0 0 4px 0', fontSize: '20px', fontWeight: '800' }}>📖 {selectedRest.name}</h3>
                  <p style={{ color: '#64748B', fontSize: '14px', margin: '0 0 20px 0' }}>Click "Add to Order" to compile items into your food tray safely.</p>
                  
                  {selectedRest.menu.map((item, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 0', borderBottom: '1px solid #F1F5F9' }}>
                      <div>
                        <div style={{ fontWeight: '600', fontSize: '15px', color: '#1E293B' }}>{item.name}</div>
                        <div style={{ color: '#EF4444', fontWeight: '700', marginTop: '4px', fontSize: '14px' }}>${item.price.toFixed(2)}</div>
                      </div>
                      <button onClick={() => addToCart(item)} style={{ background: '#FFF', color: '#10B981', border: '1px solid #10B981', padding: '8px 16px', borderRadius: '10px', fontWeight: '700', cursor: 'pointer', fontSize: '13px', transition: 'all 0.1s' }}>
                        + Add to Order
                      </button>
                    </div>
                  ))}
                </div>

                {/* THE UN-CONFUSING SEPARATE SELECTED ITEMS CART PANEL */}
                <div style={{ background: '#FFF', padding: '24px', borderRadius: '16px', border: '2px dashed #CBD5E1', boxSizing: 'border-box' }}>
                  <h4 style={{ margin: '0 0 6px 0', fontSize: '16px', fontWeight: '800', color: '#334155' }}>🛒 Selected Basket Summary</h4>
                  {cart.length === 0 ? (
                    <p style={{ color: '#94A3B8', fontSize: '14px', margin: '12px 0 0 0' }}>Your tray is empty. Tap an item above to add it here.</p>
                  ) : (
                    <div>
                      <div style={{ margin: '16px 0' }}>
                        {cart.map((item, idx) => (
                          <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid #F1F5F9', fontSize: '14px' }}>
                            <span style={{ fontWeight: '600', color: '#1E293B', width: '200px' }}>{item.name}</span>
                            
                            {/* ITEM MODIFIER CONTROL BUTTONS */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <button onClick={() => removeFromCart(item.name)} style={{ background: '#F1F5F9', border: 'none', width: '26px', height: '26px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', color: '#EF4444' }}>-</button>
                              <span style={{ fontWeight: '700', fontSize: '14px', minWidth: '18px', textAlign: 'center' }}>{item.qty}</span>
                              <button onClick={() => addToCart(item)} style={{ background: '#F1F5F9', border: 'none', width: '26px', height: '26px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', color: '#10B981' }}>+</button>
                            </div>

                            <strong style={{ color: '#475569', minWidth: '60px', textAlign: 'right' }}>
                              ${(item.price * item.qty).toFixed(2)}
                            </strong>
                          </div>
                        ))}
                      </div>

                      {/* CART CHECKOUT CALCULATION HUD */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '12px', borderTop: '2px solid #F1F5F9', fontWeight: '800' }}>
                        <span style={{ fontSize: '15px', color: '#475569' }}>Total Order Cost:</span>
                        <span style={{ fontSize: '19px', color: '#EF4444' }}>${getCartTotal()}</span>
                      </div>
                      
                      <button onClick={() => { alert("Order received successfully! Kitchen routing channels initialized."); clearCart(); }} style={{ width: '100%', background: '#EF4444', color: 'white', border: 'none', padding: '14px', borderRadius: '12px', fontWeight: '700', fontSize: '15px', marginTop: '16px', cursor: 'pointer' }}>
                        🚀 Place Order via Hungry Hub
                      </button>
                    </div>
                  )}
                </div>

              </div>
            ) : (
              <p style={{ color: '#64748B' }}>Select a local kitchen hub to open its live interactive menu card.</p>
            )}
          </div>

          {/* COLUMN 3: REAL-TIME TRACKING HUD & CHAT PANEL */}
          <div>
            <h3 style={{ fontSize: '18px', fontWeight: '800', marginBottom: '16px', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Tracking Terminal</h3>
            {orderTracking ? (
              <div style={{ background: '#FFF', padding: '24px', borderRadius: '16px', border: '1px solid #E2E8F0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.04)' }}>
                <h4 style={{ margin: '0 0 6px 0', fontSize: '14px', color: '#64748B', fontWeight: '500' }}>Live Step Status: <span style={{ color: '#EF4444', fontWeight: '700' }}>{orderTracking.status}</span></h4>
                
                {/* THE CLEAN English TRACKER SENTENCE */}
                <div style={{ padding: '16px', background: '#EFF6FF', borderRadius: '12px', fontSize: '14px', fontWeight: '600', color: '#1E40AF', borderLeft: '5px solid #3B82F6', margin: '16px 0', lineHeight: '1.4' }}>
                  🛵 {orderTracking.roadStatusText || "The kitchen is actively assembling your order parameters..."}
                </div>

                {/* DRIVER CHAT COMPONENT */}
                <h4 style={{ marginTop: '24px', fontSize: '14px', fontWeight: '700', color: '#475569' }}>💬 Chat with your Rider</h4>
                <div style={{ height: '140px', overflowY: 'auto', background: '#F8FAFC', padding: '12px', borderRadius: '12px', marginBottom: '16px', display: 'flex', flexDirection: 'column', gap: '8px', border: '1px solid #F1F5F9' }}>
                  {chatLog.map((m, i) => (
                    <div key={i} style={{ alignSelf: m.sender === 'Customer' ? 'flex-end' : 'flex-start', background: m.sender === 'Customer' ? '#EF4444' : '#E2E8F0', color: m.sender === 'Customer' ? '#FFF' : '#1E293B', padding: '10px 14px', borderRadius: '14px', fontSize: '13px', maxWidth: '80%' }}>
                      <strong>{m.sender}:</strong> {m.text}
                    </div>
                  ))}
                </div>
                <form onSubmit={handleSendChat} style={{ display: 'flex', gap: '8px' }}>
                  <input type="text" value={chatInput} onChange={e => setChatInput(e.target.value)} placeholder="Type a message..." style={{ flexGrow: 1, padding: '12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13px', outline: 'none' }} />
                  <button type="submit" style={{ background: '#EF4444', color: '#FFF', border: 'none', padding: '12px 18px', borderRadius: '10px', fontWeight: '700', cursor: 'pointer', fontSize: '13px' }}>Send</button>
                </form>
              </div>
            ) : (
              <p style={{ color: '#64748B', fontSize: '14px' }}>No active orders under tracking currently.</p>
            )}
          </div>

        </div>

        {/* --- REVIEWS MOVED TO BREAKOUT PANEL AT BOTTOM OUT OF THE WAY --- */}
        {selectedRest && (
          <div style={{ marginTop: '40px', background: '#FFF', padding: '32px', borderRadius: '20px', border: '1px solid #E2E8F0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.02)' }}>
            <h3 style={{ margin: '0 0 20px 0', fontSize: '20px', fontWeight: '800' }}>⭐ Customer Feedback Panel for {selectedRest.name}</h3>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: '40px' }}>
              
              {/* FEEDBACK POST FORM */}
              <form onSubmit={handleSubmitReview} style={{ display: 'flex', flexDirection: 'column', gap: '14px', background: '#F8FAFC', padding: '20px', borderRadius: '16px', border: '1px solid #F1F5F9', height: 'fit-content' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <label style={{ fontSize: '14px', fontWeight: '600', color: '#475569' }}>Rate Your Experience:</label>
                  <select value={userRating} onChange={e => setUserRating(Number(e.target.value))} style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', outline: 'none', background: '#FFF', fontWeight: '600' }}>
                    <option value="5">⭐⭐⭐⭐⭐ (Excellent)</option>
                    <option value="4">⭐⭐⭐⭐ (Good)</option>
                    <option value="3">⭐⭐⭐ (Average)</option>
                    <option value="2">⭐⭐ (Disappointing)</option>
                    <option value="1">⭐ (Very Poor)</option>
                  </select>
                </div>
                <textarea value={newReviewText} onChange={e => setNewReviewText(e.target.value)} placeholder="Share details about the flavor profile, quantity, or delivery service quality..." style={{ width: '100%', height: '80px', padding: '14px', borderRadius: '12px', border: '1px solid #CBD5E1', boxSizing: 'border-box', outline: 'none', fontFamily: 'inherit', fontSize: '14px', resize: 'none' }} />
                <button type="submit" style={{ background: '#EF4444', color: 'white', border: 'none', padding: '14px', borderRadius: '12px', fontWeight: '700', cursor: 'pointer', fontSize: '14px' }}>Submit Review Log</button>
              </form>

              {/* REVIEWS FEED ARCHIVE */}
              <div>
                <h4 style={{ margin: '0 0 12px 0', fontSize: '16px', fontWeight: '700', color: '#475569' }}>Community Reviews Log</h4>
                <div style={{ maxHeight: '260px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px', paddingRight: '8px' }}>
                  {selectedRest.reviews.map((rev, i) => (
                    <p key={i} style={{ background: '#F8FAFC', padding: '16px', borderRadius: '12px', fontSize: '14px', margin: '0', fontStyle: 'italic', color: '#334155', borderLeft: '4px solid #CBD5E1', lineHeight: '1.5' }}>
                      "{rev}"
                    </p>
                  ))}
                </div>
              </div>

            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default CustomerPortal;
// frontend/src/components/DriverApp.jsx
import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

const socket = io('http://localhost:5000');

const DriverApp = () => {
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isDriving, setIsDriving] = useState(false);
  
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState([
    { sender: 'System', text: 'Chat line connected successfully.' }
  ]);
  
  const movementTimerRef = useRef(null);

  useEffect(() => {
    fetch('http://localhost:5000/api/orders')
      .then(res => res.json())
      .then(data => {
        setOrders(data);
        if(data.length > 0) setSelectedOrder(data[0]);
      });

    socket.on('orderStatusUpdated', ({ _id, status, roadStatusText }) => {
      setOrders(prev => prev.map(o => o._id === _id ? { ...o, status, roadStatusText } : o));
      setSelectedOrder(prev => prev && prev._id === _id ? { ...prev, status, roadStatusText } : prev);
    });

    socket.on('receiveMessage', (msg) => {
      setMessages(prev => [...prev, msg]);
    });

    return () => {
      socket.off('orderStatusUpdated');
      socket.off('receiveMessage');
      if (movementTimerRef.current) clearInterval(movementTimerRef.current);
    };
  }, []);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    socket.emit('sendMessage', { sender: 'Driver', text: chatInput.trim() });
    setChatInput('');
  };

  const handleDriveToggle = () => {
    if (isDriving) {
      clearInterval(movementTimerRef.current);
      setIsDriving(false);
      socket.emit('updateStatus', {
        orderId: selectedOrder._id,
        status: "Out for Delivery",
        roadStatusText: "Rider paused briefly at a traffic signal."
      });
    } else {
      setIsDriving(true);
      let stepCount = 0;
      
      movementTimerRef.current = setInterval(() => {
        stepCount++;
        let descriptiveText = "";
        let finalStatus = "Out for Delivery";

        if (stepCount === 1) descriptiveText = "Rider has picked up your food and is heading your way.";
        if (stepCount === 2) descriptiveText = "Rider is driving through the neighborhood main road.";
        if (stepCount === 3) descriptiveText = "Rider is about 2 minutes away from your location.";
        if (stepCount === 4) descriptiveText = "Rider has entered your street and is locating your building.";
        if (stepCount >= 5) {
          descriptiveText = "Rider has arrived outside your door!";
          finalStatus = "Arrived";
          clearInterval(movementTimerRef.current);
          setIsDriving(false);
        }
        
        socket.emit('updateStatus', {
          orderId: selectedOrder._id,
          status: finalStatus,
          roadStatusText: descriptiveText
        });
      }, 4000);
    }
  };

  const handleStatusChange = (status, customDescription) => {
    socket.emit('updateStatus', { orderId: selectedOrder._id, status, roadStatusText: customDescription });
  };

  return (
    <div style={{ padding: '32px', backgroundColor: '#F8FAFC', minHeight: '100vh', fontFamily: '"Inter", sans-serif', color: '#1E293B' }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        <h2 style={{ fontWeight: '800', fontSize: '28px', margin: '0 0 24px 0', letterSpacing: '-0.5px' }}>🚴 Hungry Hub Driver Panel</h2>
        
        <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '32px' }}>
          
          {/* ORDERS SIDEBAR */}
          <div style={{ backgroundColor: '#FFF', padding: '20px', borderRadius: '16px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05), 0 2px 4px -1px rgba(0,0,0,0.03)', height: 'fit-content' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '700', margin: '0 0 16px 0', color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Active Manifest</h3>
            {orders.map(o => (
              <div key={o._id} onClick={() => setSelectedOrder(o)} style={{ padding: '16px', background: selectedOrder?._id === o._id ? '#F1F5F9' : '#FFF', borderRadius: '12px', border: '1px solid', borderColor: selectedOrder?._id === o._id ? '#CBD5E1' : '#E2E8F0', cursor: 'pointer', marginBottom: '12px', transition: 'all 0.2s' }}>
                <strong style={{ fontSize: '15px' }}>Order #{o._id.replace('order_', '')}</strong>
                <div style={{ fontSize: '13px', color: '#475569', marginTop: '6px', fontWeight: '500' }}>{o.status}</div>
              </div>
            ))}
          </div>

          {/* MAIN ACTIONS AREA */}
          {selectedOrder && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              
              {/* TRACKING STATUS BANNER */}
              <div style={{ background: '#0F172A', padding: '28px', borderRadius: '16px', color: '#FFF', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}>
                <h4 style={{ margin: '0 0 8px 0', textTransform: 'uppercase', letterSpacing: '1px', fontSize: '11px', color: '#94A3B8', fontWeight: '600' }}>Live Delivery Progress</h4>
                <p style={{ fontSize: '22px', fontWeight: '700', color: '#34D399', margin: '12px 0', lineHeight: '1.4' }}>
                  ℹ️ {selectedOrder.roadStatusText || "Waiting for the restaurant to finish cooking your meal..."}
                </p>
                <button onClick={handleDriveToggle} style={{ marginTop: '12px', padding: '12px 24px', borderRadius: '10px', border: 'none', background: isDriving ? '#EF4444' : '#10B981', color: '#FFF', fontWeight: '700', cursor: 'pointer', fontSize: '14px', transition: 'background 0.2s' }}>
                  {isDriving ? "⏸ Pause Delivery Simulation" : "🚀 Start Driving (Simulate Route)"}
                </button>
              </div>

              {/* ACTION MILESTONES */}
              <div style={{ background: '#FFF', padding: '24px', borderRadius: '16px', border: '1px solid #E2E8F0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
                <h4 style={{ margin: '0 0 16px 0', fontSize: '15px', fontWeight: '700', color: '#475569' }}>Quick Milestone Updates</h4>
                <div style={{ display: 'flex', gap: '12px' }}>
                  <button onClick={() => handleStatusChange('Arrived at Restaurant', 'Rider has arrived safely at the restaurant kitchen.')} style={{ padding: '14px', flex: 1, cursor: 'pointer', borderRadius: '10px', border: '1px solid #CBD5E1', background: '#FFF', fontWeight: '600', fontSize: '14px', color: '#334155' }}>At Restaurant</button>
                  <button onClick={() => handleStatusChange('Order Picked Up', 'Food picked up! Your rider is packing it into the insulated delivery bag.')} style={{ padding: '14px', flex: 1, cursor: 'pointer', borderRadius: '10px', border: '1px solid #CBD5E1', background: '#FFF', fontWeight: '600', fontSize: '14px', color: '#334155' }}>Food Picked Up</button>
                  <button onClick={() => handleStatusChange('Delivered Successfully', 'Package handed off directly to the customer. Order complete!')} style={{ padding: '14px', flex: 1, cursor: 'pointer', borderRadius: '10px', border: 'none', background: '#0F172A', color: 'white', fontWeight: '700', fontSize: '14px' }}>Mark Order Completed</button>
                </div>
              </div>

              {/* MESSAGES COMPONENT */}
              <div style={{ background: '#FFF', padding: '24px', borderRadius: '16px', border: '1px solid #E2E8F0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
                <h4 style={{ margin: '0 0 16px 0', fontSize: '15px', fontWeight: '700', color: '#475569' }}>💬 Chat with Customer</h4>
                <div style={{ height: '160px', overflowY: 'auto', background: '#F8FAFC', padding: '16px', borderRadius: '12px', marginBottom: '16px', display: 'flex', flexDirection: 'column', gap: '10px', border: '1px solid #F1F5F9' }}>
                  {messages.map((m, i) => (
                    <div key={i} style={{ alignSelf: m.sender === 'Driver' ? 'flex-end' : 'flex-start', background: m.sender === 'Driver' ? '#2563EB' : '#E2E8F0', color: m.sender === 'Driver' ? '#FFF' : '#1E293B', padding: '10px 16px', borderRadius: '14px', fontSize: '14px', maxWidth: '75%', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
                      <strong>{m.sender}:</strong> {m.text}
                    </div>
                  ))}
                </div>
                <form onSubmit={handleSendMessage} style={{ display: 'flex', gap: '12px' }}>
                  <input type="text" value={chatInput} onChange={e => setChatInput(e.target.value)} placeholder="Type a message..." style={{ flexGrow: 1, padding: '14px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '14px', outline: 'none' }} />
                  <button type="submit" style={{ padding: '14px 28px', background: '#2563EB', color: '#FFF', border: 'none', borderRadius: '10px', fontWeight: '700', cursor: 'pointer', fontSize: '14px' }}>Send</button>
                </form>
              </div>

            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DriverApp;
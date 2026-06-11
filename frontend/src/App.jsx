// frontend/src/App.jsx
import React, { useState } from 'react';
import DriverApp from './components/DriverApp';
import CustomerPortal from './components/CustomerPortal';

function App() {
  const [activeView, setActiveView] = useState('customer');

  return (
    <div>
      {/* Universal Top Dashboard Control Nav System */}
      <div style={{ background: '#1F2937', padding: '12px 24px', display: 'flex', gap: '16px', justifyContent: 'center' }}>
        <button onClick={() => setActiveView('customer')} style={{ padding: '10px 20px', background: activeView === 'customer' ? '#EF4444' : '#4B5563', color: '#FFF', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>
          🛒 Customer App & Search View
        </button>
        <button onClick={() => setActiveView('driver')} style={{ padding: '10px 20px', background: activeView === 'driver' ? '#2563EB' : '#4B5563', color: '#FFF', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>
          🚴 Driver App View
        </button>
      </div>

      {activeView === 'driver' ? <DriverApp /> : <CustomerPortal />}
    </div>
  );
}

export default App;
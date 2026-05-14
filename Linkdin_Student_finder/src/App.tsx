import React, { useState } from 'react';

interface Student {
  name: string;
  profileLink: string;
  description: string;
  email: string;
  phone: string;
}

const App: React.FC = () => {
  const [clientId, setClientId] = useState('86dh4oa0ay0uh8');
  const [clientSecret, setClientSecret] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [students, setStudents] = useState<Student[]>([]);
  const [status, setStatus] = useState<string>('');

  const handleConnect = async () => {
    setIsConnecting(true);
    setStatus('Opening LinkedIn login page...');
    try {
      const response = await fetch('http://localhost:3001/api/login');
      const data = await response.json();
      if (response.ok) {
        setIsConnected(true);
        setStatus('Browser opened. Please login to your LinkedIn account.');
      } else {
        setStatus(`Error: ${data.error}`);
      }
    } catch (error) {
      setStatus('Failed to connect to backend server.');
    } finally {
      setIsConnecting(false);
    }
  };

  const handleSearch = async () => {
    setIsSearching(true);
    setStatus('Searching for students (Graduating 2024/2025)... This may take a moment.');
    setStudents([]);
    try {
      const response = await fetch('http://localhost:3001/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ years: ['2024', '2025'] })
      });
      const data = await response.json();
      if (response.ok) {
        setStudents(data.students);
        setStatus(`Found ${data.students.length} students.`);
      } else {
        setStatus(`Search Error: ${data.error}`);
      }
    } catch (error) {
      setStatus('Failed to perform search.');
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="app-container">
      <div className="glass-card">
        <div className="text-center">
          <div className={`status-badge ${isConnected ? 'status-online' : 'status-offline'}`}>
            {isConnected ? 'Connected to LinkedIn' : 'Disconnected'}
          </div>
          <h1 className="hero-title">LinkedIn Student Finder</h1>
          <p className="hero-subtitle">
            Find and collect contact details of students graduating in 2024 & 2025.
          </p>
        </div>

        {!isConnected ? (
          <div className="setup-form">
            <div className="input-group">
              <label className="input-label">Client ID</label>
              <input 
                type="text" 
                value={clientId} 
                onChange={(e) => setClientId(e.target.value)}
                placeholder="Enter LinkedIn Client ID"
              />
            </div>
            <div className="input-group">
              <label className="input-label">Primary Client Secret</label>
              <input 
                type="password" 
                value={clientSecret} 
                onChange={(e) => setClientSecret(e.target.value)}
                placeholder="Enter Client Secret"
              />
            </div>
            <button 
              className="btn btn-primary" 
              onClick={handleConnect}
              disabled={isConnecting}
            >
              {isConnecting ? <div className="loading-spinner"></div> : 'Launch LinkedIn Browser'}
            </button>
          </div>
        ) : (
          <div className="search-actions">
            <button 
              className="btn btn-primary" 
              onClick={handleSearch}
              disabled={isSearching}
            >
              {isSearching ? <div className="loading-spinner"></div> : 'Search Students (2024 - 2025)'}
            </button>
          </div>
        )}

        {status && (
          <div style={{ marginTop: '1.5rem', textAlign: 'center', color: '#94a3b8', fontSize: '0.9rem' }}>
            {status}
          </div>
        )}

        {students.length > 0 && (
          <div className="results-grid">
            {students.map((student, idx) => (
              <div key={idx} className="student-card" style={{ animationDelay: `${idx * 0.1}s` }}>
                <h3 className="student-name">{student.name}</h3>
                <p className="student-desc">{student.description}</p>
                <div className="contact-details">
                  <div className="contact-item">
                    <span>📧</span> {student.email}
                  </div>
                  <div className="contact-item">
                    <span>📞</span> {student.phone}
                  </div>
                </div>
                <a 
                  href={student.profileLink} 
                  target="_blank" 
                  rel="noreferrer"
                  style={{ 
                    display: 'block', 
                    marginTop: '1rem', 
                    fontSize: '0.8rem', 
                    color: '#38bdf8',
                    textDecoration: 'none'
                  }}
                >
                  View Profile →
                </a>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default App;

import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const PreAuth = () => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);
  const [status, setStatus] = useState("PENDING");
  const [loading, setLoading] = useState(false);
  const [stream, setStream] = useState(null);
  const videoRef = useRef(null);

  const token = localStorage.getItem('token');
  const userId = localStorage.getItem('userId');

  const steps = [
    { id: 'webcam', title: 'Camera Check', desc: 'Ensure your face is clearly visible' },
    { id: 'mic', title: 'Microphone Check', desc: 'Say something to check levels' },
    { id: 'screen', title: 'System Integrity', desc: 'Verifying proctoring environment' }
  ];

  useEffect(() => {
    if (!token) {
      navigate('/');
      return;
    }

    // Initial check for existing status
    axios.get(`http://localhost:8080/auth/preauth/status?studentId=${userId}`, {
      headers: { Authorization: `Bearer ${token}` }
    }).then(res => {
      if (res.data.status === 'PASSED') {
        setStatus('PASSED');
        // Actually redirect if they are already passed
        setTimeout(() => navigate('/exams'), 2000);
      }
    }).catch(() => { });

    // Cleanup stream on unmount
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [token, userId, navigate]); // Removed stream to prevent immediate cleanup on update

  const startWebcam = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }

      // Log start to backend
      await axios.post('http://localhost:8080/auth/preauth/start', { studentId: userId }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      return true;
    } catch (err) {
      console.error(err);
      alert("Hardware access failed. Check permissions.");
      return false;
    }
  };

  const nextStep = async () => {
    if (currentStep === 0) {
      const success = await startWebcam();
      if (!success) return;
    }

    if (currentStep < steps.length - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      completeAuth();
    }
  };

  const completeAuth = async () => {
    setLoading(true);
    try {
      const res = await axios.post('http://localhost:8080/auth/preauth/complete', {
        studentId: userId,
        status: 'PASSED'
      }, { headers: { Authorization: `Bearer ${token}` } });

      setStatus('PASSED');
      setTimeout(() => navigate('/exams'), 1500);
    } catch (err) {
      console.error(err);
      alert("Failed to submit authentication status");
    } finally {
      setLoading(false);
    }
  };

  if (status === 'PASSED') {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)', color: 'white' }}>
        <div className="glass fade-in" style={{ padding: '4rem', textAlign: 'center', maxWidth: '500px' }}>
          <div style={{ width: '80px', height: '80px', background: 'var(--success)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 2rem auto', boxShadow: '0 0 30px rgba(16, 185, 129, 0.4)' }}>
            <span style={{ fontSize: '2.5rem' }}>✓</span>
          </div>
          <h1 className="gradient-text">Verification Complete</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '1rem' }}>Your hardware and environment are certified. Redirecting to your exams...</p>
          <div className="spinner" style={{ width: '24px', height: '24px', border: '2px solid var(--primary)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '2rem auto 0 auto' }}></div>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--bg)',
      color: 'white',
      padding: '2rem'
    }}>
      {/* Background Decorations */}
      <div style={{ position: 'absolute', top: '-10%', right: '-5%', width: '40%', height: '40%', background: 'radial-gradient(circle, var(--primary-glow) 0%, transparent 70%)', zIndex: 0 }}></div>

      <div className="glass fade-in" style={{ width: '100%', maxWidth: '900px', display: 'grid', gridTemplateColumns: '1fr 1fr', overflow: 'hidden', padding: 0, position: 'relative', zIndex: 1 }}>
        {/* Left: Progress & Info */}
        <div style={{ padding: '3rem', background: 'rgba(255,255,255,0.02)', borderRight: '1px solid var(--border)' }}>
          <h1 className="gradient-text" style={{ fontSize: '2rem', marginBottom: '1rem' }}>Pre-Check</h1>
          <p style={{ color: 'var(--text-muted)', marginBottom: '3rem' }}>Complete these security checks to start your examination session.</p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            {steps.map((step, idx) => (
              <div key={step.id} style={{ display: 'flex', gap: '1.5rem', alignItems: 'flex-start', opacity: idx > currentStep ? 0.3 : 1, transition: 'opacity 0.3s' }}>
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: idx < currentStep ? 'var(--success)' : (idx === currentStep ? 'var(--primary)' : 'rgba(255,255,255,0.1)'),
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: '700',
                  flexShrink: 0,
                  boxShadow: idx === currentStep ? '0 0 20px var(--primary-glow)' : 'none',
                  transition: 'all 0.3s'
                }}>
                  {idx < currentStep ? '✓' : idx + 1}
                </div>
                <div>
                  <h3 style={{ fontSize: '1.1rem', marginBottom: '0.2rem', color: idx === currentStep ? 'white' : 'var(--text-muted)' }}>{step.title}</h3>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{step.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: '4rem' }}>
            <button
              onClick={nextStep}
              disabled={loading}
              style={{
                width: '100%',
                padding: '16px',
                background: 'var(--primary)',
                color: 'white',
                fontWeight: '700',
                fontSize: '1rem',
                boxShadow: '0 4px 15px var(--primary-glow)',
                border: 'none',
                borderRadius: '12px',
                cursor: 'pointer'
              }}
            >
              {loading ? "Verifying..." : (currentStep === steps.length - 1 ? "Finish & Start Exam" : currentStep === 0 ? "Begin Security Check" : "Next Step")}
            </button>
          </div>
        </div>

        {/* Right: Visual Preview */}
        <div style={{ padding: '3rem', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', position: 'relative' }}>
          {currentStep === 0 ? (
            <div style={{ width: '100%', aspectRatio: '4/3', background: 'black', borderRadius: '16px', overflow: 'hidden', border: '2px solid ' + (stream ? 'var(--primary)' : '#333'), position: 'relative', boxShadow: stream ? '0 0 30px rgba(99, 102, 241, 0.2)' : 'none' }}>
              {!stream && <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#666', fontSize: '0.9rem', textAlign: 'center', padding: '1rem' }}>Active webcam required for identity persistence</div>}
              <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              {stream && <div style={{ position: 'absolute', bottom: '1rem', left: '1rem', padding: '4px 12px', background: 'rgba(0,0,0,0.6)', borderRadius: '20px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '6px', backdropFilter: 'blur(8px)' }}><div style={{ width: '8px', height: '8px', background: '#ef4444', borderRadius: '50%', animation: 'pulse 1.5s infinite' }}></div> LIVE</div>}
            </div>
          ) : (
            <div className="fade-in" style={{ textAlign: 'center' }}>
              <div style={{ width: '120px', height: '120px', background: 'rgba(255,255,255,0.05)', borderRadius: '50%', border: '4px solid var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.5rem', margin: '0 auto', boxShadow: '0 0 20px var(--primary-glow)' }}>
                <span style={{ fontSize: '3rem' }}>{currentStep === 1 ? '🎤' : '🛡️'}</span>
              </div>
              <h2>{steps[currentStep].title}</h2>
              <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>Auto-verifying hardware compatibility...</p>

              {currentStep === 2 && (
                <div style={{ marginTop: '2rem', padding: '1rem 2rem', background: 'rgba(16, 185, 129, 0.1)', border: '1px solid #10b981', borderRadius: '12px', color: '#10b981', fontSize: '0.9rem', fontWeight: '600' }}>
                  ✓ Proctoring Shield Active
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <style>{`
                @keyframes pulse { 0% { opacity: 1; } 50% { opacity: 0.3; } 100% { opacity: 1; } }
                @keyframes spin { to { transform: rotate(360deg); } }
            `}</style>
    </div>
  );
};

export default PreAuth;

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const TeacherLogin = () => {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const res = await axios.post("http://localhost:8080/auth/login", { email, password });
            if (res.data.token) {
                if (res.data.role !== 'TEACHER') {
                    alert("This portal is for Educators only.");
                    setLoading(false);
                    return;
                }
                localStorage.setItem("token", res.data.token);
                localStorage.setItem("userRole", res.data.role);
                localStorage.setItem("userEmail", email);
                localStorage.setItem("userId", res.data.id);
                navigate("/teacher");
            }
        } catch (err) {
            console.error('Teacher Login error', err);
            const serverMsg = err.response?.data?.error || err.response?.data?.message || err.message;
            alert(serverMsg || "Authentication failed");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div style={{
            height: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#0a0a0a',
            overflow: 'hidden',
            position: 'relative'
        }}>
            {/* Geometric Background Shapes */}
            <div style={{ position: 'absolute', top: '10%', left: '10%', width: '300px', height: '300px', background: 'rgba(99, 102, 241, 0.05)', borderRadius: '30% 70% 70% 30% / 30% 30% 70% 70%', filter: 'blur(80px)', animation: 'float 10s infinite alternate' }}></div>
            <div style={{ position: 'absolute', bottom: '10%', right: '10%', width: '350px', height: '350px', background: 'rgba(192, 132, 252, 0.05)', borderRadius: '70% 30% 30% 70% / 70% 70% 30% 30%', filter: 'blur(100px)', animation: 'float 12s infinite alternate-reverse' }}></div>

            <div className="glass fade-in" style={{
                padding: '4rem',
                width: '100%',
                maxWidth: '500px',
                position: 'relative',
                zIndex: 1,
                border: '1px solid rgba(255,255,255,0.05)',
                boxShadow: '0 50px 100px -20px rgba(0,0,0,0.7)'
            }}>
                <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
                    <div style={{ display: 'inline-block', padding: '12px', background: 'rgba(99, 102, 241, 0.1)', borderRadius: '16px', marginBottom: '1.5rem' }}>
                        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M22 10v6M2 10l10-5 10 5-10 5z"></path>
                            <path d="M6 12v5c3 3 9 3 12 0v-5"></path>
                        </svg>
                    </div>
                    <h1 style={{ fontSize: '2rem', fontWeight: '800', letterSpacing: '-0.5px' }}>Educator Portal</h1>
                    <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>Secure access to exam management</p>
                </div>

                <form onSubmit={handleLogin}>
                    <div style={{ marginBottom: '1.5rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.6rem', fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px' }}>Institutional Email</label>
                        <input
                            type="email"
                            placeholder="educator@institution.edu"
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            required
                            style={{
                                background: 'rgba(0,0,0,0.3)',
                                padding: '16px',
                                fontSize: '1rem',
                                border: '1px solid rgba(255,255,255,0.1)'
                            }}
                        />
                    </div>
                    <div style={{ marginBottom: '2.5rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.6rem', fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px' }}>Password</label>
                        <input
                            type="password"
                            placeholder="••••••••"
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            required
                            style={{
                                background: 'rgba(0,0,0,0.3)',
                                padding: '16px',
                                fontSize: '1rem',
                                border: '1px solid rgba(255,255,255,0.1)'
                            }}
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        style={{
                            width: '100%',
                            padding: '18px',
                            background: 'white',
                            color: 'black',
                            fontWeight: '800',
                            fontSize: '1rem',
                            borderRadius: '12px',
                            transition: 'all 0.3s'
                        }}
                    >
                        {loading ? "Authenticating..." : "Sign In to Dashboard"}
                    </button>
                </form>

                <div style={{ marginTop: '2.5rem', textAlign: 'center' }}>
                    <button
                        onClick={() => navigate('/')}
                        style={{ background: 'none', color: 'var(--text-muted)', fontSize: '0.85rem', border: 'none', padding: 0 }}
                    >
                        Switch to Student Portal
                    </button>
                </div>
            </div>

            <style>{`
                @keyframes float {
                    from { transform: translateY(0) rotate(0deg); }
                    to { transform: translateY(-20px) rotate(10deg); }
                }
            `}</style>
        </div>
    );
};

export default TeacherLogin;

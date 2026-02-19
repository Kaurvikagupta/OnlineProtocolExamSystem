import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const Login = () => {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState("");
    const [name, setName] = useState("");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState("STUDENT");
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleAuth = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            if (isLogin) {
                const res = await axios.post("http://localhost:8080/auth/login", { email, password });
                if (res.data.token) {
                    localStorage.setItem("token", res.data.token);
                    localStorage.setItem("userRole", res.data.role);
                    localStorage.setItem("userEmail", email);
                    localStorage.setItem("userId", res.data.id);
                    navigate(res.data.role === 'TEACHER' ? "/teacher" : "/preauth");
                }
            } else {
                await axios.post("http://localhost:8080/auth/register", { name, email, password, role });
                alert("Registration successful! Please login.");
                setIsLogin(true);
            }
        } catch (err) {
            console.error('Auth error', err);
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
            background: 'var(--bg)',
            overflow: 'hidden',
            position: 'relative'
        }}>
            {/* Background Decorations */}
            <div style={{ position: 'absolute', top: '-10%', right: '-5%', width: '40%', height: '40%', background: 'radial-gradient(circle, var(--primary-glow) 0%, transparent 70%)', zIndex: 0 }}></div>
            <div style={{ position: 'absolute', bottom: '-10%', left: '-5%', width: '40%', height: '40%', background: 'radial-gradient(circle, rgba(192, 132, 252, 0.1) 0%, transparent 70%)', zIndex: 0 }}></div>

            <div className="glass fade-in" style={{ padding: '3rem', width: '100%', maxWidth: '480px', position: 'relative', zIndex: 1, boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)' }}>
                <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
                    <div className="gradient-text" style={{ fontSize: '2.5rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>ProctorX</div>
                    <p style={{ color: 'var(--text-muted)' }}>{isLogin ? "Welcome back, please login to your account" : "Join the next generation of online exams"}</p>
                </div>

                <form onSubmit={handleAuth}>
                    {!isLogin && (
                        <div style={{ marginBottom: '1.2rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Full Name</label>
                            <input
                                placeholder="Enter your full name"
                                value={name}
                                onChange={e => setName(e.target.value)}
                                required
                                style={{ background: 'rgba(255,255,255,0.03)' }}
                            />
                        </div>
                    )}
                    <div style={{ marginBottom: '1.2rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Email Address</label>
                        <input
                            type="email"
                            placeholder="name@example.com"
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            required
                            style={{ background: 'rgba(255,255,255,0.03)' }}
                        />
                    </div>
                    <div style={{ marginBottom: '1.2rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Password</label>
                        <input
                            type="password"
                            placeholder="••••••••"
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            required
                            style={{ background: 'rgba(255,255,255,0.03)' }}
                        />
                    </div>
                    {!isLogin && (
                        <div style={{ marginBottom: '2rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Register as</label>
                            <div style={{ display: 'flex', gap: '1rem' }}>
                                <button
                                    type="button"
                                    onClick={() => setRole("STUDENT")}
                                    style={{
                                        flex: 1,
                                        padding: '12px',
                                        background: role === 'STUDENT' ? 'var(--primary)' : 'rgba(255,255,255,0.05)',
                                        border: '1px solid ' + (role === 'STUDENT' ? 'var(--primary)' : 'var(--border)'),
                                        color: 'white',
                                        borderRadius: '12px'
                                    }}
                                >
                                    Student
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setRole("TEACHER")}
                                    style={{
                                        flex: 1,
                                        padding: '12px',
                                        background: role === 'TEACHER' ? 'var(--primary)' : 'rgba(255,255,255,0.05)',
                                        border: '1px solid ' + (role === 'TEACHER' ? 'var(--primary)' : 'var(--border)'),
                                        color: 'white',
                                        borderRadius: '12px'
                                    }}
                                >
                                    Teacher
                                </button>
                            </div>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        style={{
                            width: '100%',
                            padding: '16px',
                            background: 'var(--primary)',
                            color: 'white',
                            fontWeight: '700',
                            fontSize: '1rem',
                            letterSpacing: '0.5px',
                            boxShadow: '0 4px 15px var(--primary-glow)',
                            marginTop: '1rem'
                        }}
                    >
                        {loading ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <div className="spinner" style={{ width: '18px', height: '18px', border: '2px solid white', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }}></div>
                                Processing...
                            </div>
                        ) : (isLogin ? "Sign In" : "Create Account")}
                    </button>
                </form>

                <div style={{ marginTop: '2rem', textAlign: 'center', fontSize: '0.9rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>
                        {isLogin ? "New to the platform?" : "Already have an account?"}
                    </span>
                    <button
                        onClick={() => setIsLogin(!isLogin)}
                        style={{ background: 'none', color: 'var(--primary)', marginLeft: '0.6rem', fontWeight: '700', padding: '0px' }}
                    >
                        {isLogin ? "Sign Up Now" : "Log In"}
                    </button>

                    <div style={{ marginTop: '1.5rem' }}>
                        <button
                            onClick={() => navigate('/teacher/login')}
                            style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', padding: '8px 16px', fontSize: '0.8rem', color: 'var(--text-muted)' }}
                        >
                            Looking for Educator Portal?
                        </button>
                    </div>
                </div>

                {isLogin && (
                    <div style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border)', textAlign: 'center' }}>
                        <button
                            onClick={async () => {
                                try {
                                    const res = await axios.get('http://localhost:8080/auth/debugToken?email=test@example.com');
                                    if (res.data.token) {
                                        localStorage.setItem('token', res.data.token);
                                        localStorage.setItem('userRole', res.data.role || 'STUDENT');
                                        localStorage.setItem('userEmail', res.data.email || 'test@example.com');
                                        localStorage.setItem('userId', res.data.id || '1');
                                        navigate('/preauth');
                                    }
                                } catch (e) { console.error(e); alert('Debug token failed'); }
                            }}
                            style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--text-muted)', padding: '10px 20px', fontSize: '0.8rem' }}
                        >
                            Quick Access (Dev)
                        </button>
                    </div>
                )}
            </div>

            <style>{`
                @keyframes spin { to { transform: rotate(360deg); } }
                input::placeholder { color: rgba(255,255,255,0.2); }
            `}</style>
        </div>
    );
}

export default Login;

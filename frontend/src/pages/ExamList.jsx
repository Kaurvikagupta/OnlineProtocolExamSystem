import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const ExamList = () => {
    const [exams, setExams] = useState([]);
    const [panelFilter, setPanelFilter] = useState('All');
    const navigate = useNavigate();

    useEffect(() => {
        const token = localStorage.getItem("token");
        const userId = localStorage.getItem("userId");
        if (!token) {
            navigate("/");
            return;
        }

        // Integrity check: Must have passed pre-auth to see the portal
        axios.get(`http://localhost:8080/auth/preauth/status?studentId=${userId}`, {
            headers: { Authorization: `Bearer ${token}` }
        }).then(res => {
            if (res.data.status !== 'PASSED') {
                navigate("/preauth");
            }
        }).catch(() => navigate("/preauth"));

        axios.get("http://localhost:8080/exam/list", {
            headers: { Authorization: `Bearer ${token}` }
        })
            .then(res => setExams(res.data))
            .catch(err => console.error(err));
    }, [navigate]);

    const panels = ['All', ...Array.from(new Set(exams.map(e => e.panel).filter(Boolean)))];

    return (
        <div className="container fade-in">
            <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3rem' }}>
                <div>
                    <h1 style={{ fontSize: '2.5rem' }}>Available Exams</h1>
                    <p style={{ color: 'var(--text-muted)' }}>Choose an exam to begin your assessment</p>
                </div>
                <button
                    onClick={() => { localStorage.clear(); navigate("/"); }}
                    style={{ background: 'transparent', color: 'var(--text-muted)', border: '1px solid var(--border)', padding: '8px 16px' }}
                >
                    Logout
                </button>
            </header>
            <div style={{ marginBottom: 20, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {panels.map(p => (
                    <button key={p} onClick={() => setPanelFilter(p)}
                        style={{
                            padding: '6px 12px',
                            borderRadius: 6,
                            border: panelFilter === p ? '2px solid var(--primary)' : '1px solid var(--border)',
                            background: panelFilter === p ? 'rgba(59,130,246,0.08)' : 'transparent'
                        }}>{p}</button>
                ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
                {exams.length > 0 ? exams.filter(exam => panelFilter === 'All' || (exam.panel || '').toLowerCase() === panelFilter.toLowerCase()).map(exam => (
                    <div key={exam.id} className="glass" style={{ padding: '1.5rem', transition: 'transform 0.2s', cursor: 'default' }}>
                        <h3 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>{exam.title}</h3>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                                <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Duration: {exam.duration} mins</div>
                                <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Panel: {exam.panel || 'General'}</div>
                            </div>
                            <div style={{ display: 'flex', gap: 8 }}>
                                <button
                                    onClick={() => navigate(`/exam/${exam.id}`)}
                                    style={{ background: 'var(--primary)', color: 'white', padding: '8px 24px' }}
                                >
                                    Start
                                </button>
                                <button
                                    onClick={() => navigate(`/exam/${exam.id}/leaderboard`)}
                                    style={{ background: 'transparent', color: 'var(--text-muted)', border: '1px solid var(--border)', padding: '8px 12px' }}
                                >
                                    Leaderboard
                                </button>
                            </div>
                        </div>
                    </div>
                )) : (
                    <p style={{ textAlign: 'center', gridColumn: '1/-1', padding: '4rem', color: 'var(--text-muted)' }}>
                        No exams available at the moment.
                    </p>
                )}
            </div>
        </div>
    );
}

export default ExamList;

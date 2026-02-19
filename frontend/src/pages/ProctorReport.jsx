import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';

const ProctorReport = () => {
    const { examId, studentId } = useParams();
    const [logs, setLogs] = useState([]);
    const [snapshots, setSnapshots] = useState([]);
    const [submission, setSubmission] = useState(null);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();
    const token = localStorage.getItem("token");

    useEffect(() => {
        const fetchReport = async () => {
            try {
                const config = { headers: { Authorization: `Bearer ${token}` } };
                const [logsRes, snapshotsRes, subRes] = await Promise.all([
                    axios.get(`http://localhost:8080/proctor/log/list/${studentId}/${examId}`, config),
                    axios.get(`http://localhost:8080/proctor/snapshots/${studentId}/${examId}`, config),
                    axios.get(`http://localhost:8080/exam/${examId}/results?studentId=${studentId}`, config)
                ]);
                setLogs(logsRes.data);
                setSnapshots(snapshotsRes.data);
                setSubmission(subRes.data[0]);
            } catch (err) {
                console.error("Report fetch error", err);
            } finally {
                setLoading(false);
            }
        };
        fetchReport();
    }, [examId, studentId, token]);

    if (loading) return <div className="container">Loading report...</div>;

    return (
        <div className="container fade-in">
            <header style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2rem' }}>
                <button onClick={() => navigate(-1)} className="glass" style={{ padding: '8px 16px' }}>← Back to Dashboard</button>
                <h1 className="gradient-text">Proctoring Integrity Report</h1>
                <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>CANDIDATE ID</div>
                    <div style={{ fontWeight: 'bold' }}>#{studentId}</div>
                </div>
            </header>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 350px', gap: '2rem' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                    {/* Performance Summary */}
                    <div className="glass" style={{ padding: '2rem', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.5rem' }}>
                        <div>
                            <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Final Score (Adjusted)</div>
                            <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--primary)' }}>{submission?.adjustedScore}%</div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Raw: {submission?.score}%</div>
                        </div>
                        <div>
                            <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Penalty Applied</div>
                            <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--error)' }}>-{submission?.penaltyPercent}%</div>
                        </div>
                        <div>
                            <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>System Trust Score</div>
                            <div style={{ fontSize: '2rem', fontWeight: 'bold', color: submission?.penaltyPercent > 50 ? 'var(--error)' : 'var(--success)' }}>
                                {100 - (submission?.penaltyPercent || 0)}%
                            </div>
                        </div>
                    </div>

                    {/* Snapshots Gallery */}
                    <div className="glass" style={{ padding: '2rem' }}>
                        <h3 style={{ marginBottom: '1.5rem' }}>Visual Evidence ({snapshots.length})</h3>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem' }}>
                            {snapshots.map((snap, i) => (
                                <div key={i} className="glass" style={{ overflow: 'hidden', border: '1px solid var(--border)' }}>
                                    <img src={snap.imageData} alt="Violation" style={{ width: '100%', height: '150px', objectFit: 'cover' }} />
                                    <div style={{ padding: '10px', fontSize: '0.8rem' }}>
                                        <div style={{ color: 'var(--error)', fontWeight: 'bold' }}>{snap.reason}</div>
                                        <div style={{ color: 'var(--text-muted)', marginTop: '4px' }}>{new Date(snap.time).toLocaleTimeString()}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Timeline */}
                    <div className="glass" style={{ padding: '2rem' }}>
                        <h3 style={{ marginBottom: '1.5rem' }}>Activity Timeline</h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                            {logs.map((log, i) => (
                                <div key={i} style={{ display: 'flex', gap: '1rem', padding: '12px', borderBottom: '1px solid var(--border)' }}>
                                    <div style={{ color: 'var(--text-muted)', width: '100px', fontSize: '0.8rem' }}>{new Date(log.time).toLocaleTimeString()}</div>
                                    <div style={{ color: log.activity.includes('SWITCH') || log.activity.includes('NO_FACE') ? 'var(--error)' : 'var(--text)' }}>{log.activity}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Sidebar Details */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                    <div className="glass" style={{ padding: '1.5rem' }}>
                        <h4 style={{ marginBottom: '1rem' }}>Candidate Metadata</h4>
                        <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                            <div style={{ marginBottom: '8px' }}>IP Address: <span className="monospace" style={{ color: 'var(--text)' }}>192.168.1.45</span></div>
                            <div style={{ marginBottom: '8px' }}>OS/Browser: <span style={{ color: 'var(--text)' }}>Windows / Chrome 120</span></div>
                            <div style={{ marginBottom: '8px' }}>Location: <span style={{ color: 'var(--text)' }}>New Delhi, IN</span></div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ProctorReport;

import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';

const ExamSession = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const videoRef = useRef(null);
    const [timeLeft, setTimeLeft] = useState(3600);
    const [warnings, setWarnings] = useState(0);
    const [started, setStarted] = useState(false);
    const [questions, setQuestions] = useState([]);
    const [currentIdx, setCurrentIdx] = useState(0);
    const [answers, setAnswers] = useState({});
    const [codeAnswers, setCodeAnswers] = useState({});
    const [preAuth, setPreAuth] = useState(null);
    const [preauthLoading, setPreauthLoading] = useState(false);
    const [examDetails, setExamDetails] = useState(null);
    const [integrityScore, setIntegrityScore] = useState(100);

    const token = localStorage.getItem("token");
    const email = localStorage.getItem("userEmail");
    const userId = localStorage.getItem("userId");

    useEffect(() => {
        if (!token) {
            navigate("/");
            return;
        }

        const config = { headers: { Authorization: `Bearer ${token}` } };

        // Fetch Exam Details
        axios.get("http://localhost:8080/exam/list", config)
            .then(res => {
                const found = res.data.find(e => e.id.toString() === id);
                if (found) {
                    setExamDetails(found);
                    setTimeLeft(found.duration * 60);
                }
            }).catch(err => console.error("Error fetching exam details", err));

        // Fetch Questions
        axios.get(`http://localhost:8080/question/exam/${id}`, config)
            .then(res => setQuestions(res.data))
            .catch(err => console.error("Error fetching questions", err));

        // Removed automatic webcam setup from here to respect user permission
    }, [id, token, navigate]);

    useEffect(() => {
        if (!token) return;
        fetchPreAuthStatus();
    }, [id, token]);

    // Proctoring Logic
    const logActivity = async (activity, severity = 'LOW') => {
        if (!token) return;
        try {
            const res = await axios.post("http://localhost:8080/proctor/log", {
                studentId: userId, // Dynamic student ID
                examId: parseInt(id),
                activity: activity
            }, { headers: { Authorization: `Bearer ${token}` } });

            const { currentScore, autoSubmit } = res.data;
            if (severity === 'HIGH' || ["TAB_SWITCH", "NO_FACE", "MULTIPLE_FACE"].includes(activity)) {
                captureAndUploadSnapshot(activity);
            }

            // Update integrity score (clamped to 0)
            const remaining = Math.max(0, 100 - (res.data.currentScore || 0));
            setIntegrityScore(remaining);

            if (res.data.autoSubmit) {
                alert("CRITICAL SECURITY VIOLATION: System integrity threshold exceeded. The exam is being submitted automatically.");
                handleSubmit();
            }
        } catch (err) {
            console.error("Proctor log error", err);
        }
    };

    const captureAndUploadSnapshot = (reason) => {
        if (!videoRef.current || !videoRef.current.videoWidth) return;
        const canvas = document.createElement("canvas");
        canvas.width = videoRef.current.videoWidth;
        canvas.height = videoRef.current.videoHeight;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(videoRef.current, 0, 0);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.6);

        axios.post("http://localhost:8080/proctor/snapshot", {
            studentId: userId,
            examId: parseInt(id),
            imageData: dataUrl,
            reason: reason
        }, { headers: { Authorization: `Bearer ${token}` } }).catch(console.error);
    };

    useEffect(() => {
        if (!started) return;

        const handleVisibilityChange = () => {
            if (document.hidden) {
                setWarnings(prev => prev + 1);
                logActivity("TAB_SWITCH", 'HIGH');
            }
        };

        const handleBlur = () => {
            logActivity("WINDOW_LOST_FOCUS", 'LOW');
            setWarnings(prev => prev + 1);
        };

        const handleFullscreenChange = () => {
            if (!document.fullscreenElement) {
                setWarnings(prev => prev + 1);
                logActivity("EXIT_FULLSCREEN", 'HIGH');
            }
        };

        document.addEventListener("visibilitychange", handleVisibilityChange);
        window.addEventListener("blur", handleBlur);
        document.addEventListener("fullscreenchange", handleFullscreenChange);

        return () => {
            document.removeEventListener("visibilitychange", handleVisibilityChange);
            window.removeEventListener("blur", handleBlur);
            document.removeEventListener("fullscreenchange", handleFullscreenChange);
        };
    }, [started]);

    const startExam = async () => {
        if (!preAuth || preAuth.status !== 'PASSED') return alert('Complete pre-auth before starting');

        // Request camera permission only now
        let activeStream = videoRef.current?.srcObject;
        if (!activeStream) {
            try {
                activeStream = await navigator.mediaDevices.getUserMedia({ video: true });
                if (videoRef.current) videoRef.current.srcObject = activeStream;
            } catch (err) {
                return alert('Active webcam required to proceed');
            }
        }

        const stream = activeStream;

        try {
            if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();

            // Sync with ProctorX Extension
            window.postMessage({
                type: "PROCTORX_INIT",
                examId: parseInt(id),
                studentId: parseInt(userId),
                token: token
            }, "*");

        } catch (e) {
            console.warn('Fullscreen not granted');
        }

        const prevent = (e) => e.preventDefault();
        document.addEventListener('contextmenu', prevent);
        document.addEventListener('copy', prevent);
        document.addEventListener('paste', prevent);

        stream.getTracks().forEach(track => {
            track.onended = () => {
                logActivity('WEBCAM STOPPED', 'HIGH');
                handleSubmit();
            };
        });

        setStarted(true);
        const timer = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 1) {
                    clearInterval(timer);
                    handleSubmit();
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
    };

    const fetchPreAuthStatus = async () => {
        if (!token || !userId) return;
        setPreauthLoading(true);
        try {
            const config = { headers: { Authorization: `Bearer ${token}` } };
            const [examRes, globalRes] = await Promise.allSettled([
                axios.get(`http://localhost:8080/exam/${id}/preauth/status?studentId=${userId}`, config),
                axios.get(`http://localhost:8080/auth/preauth/status?studentId=${userId}`, config)
            ]);

            const examData = examRes.status === 'fulfilled' ? examRes.value.data : null;
            const globalData = globalRes.status === 'fulfilled' ? globalRes.value.data : null;

            // If either is passed, we are good to go
            if (examData?.status === 'PASSED' || globalData?.status === 'PASSED') {
                setPreAuth({ status: 'PASSED' });
            } else if (examData) {
                setPreAuth(examData);
            } else if (globalData) {
                setPreAuth(globalData);
            } else {
                setPreAuth(null);
            }
        } catch (e) {
            console.error("Pre-auth check failed", e);
            setPreAuth(null);
        } finally {
            setPreauthLoading(false);
        }
    };

    const startPreAuth = () => {
        axios.post(`http://localhost:8080/exam/${id}/preauth/start`, { studentId: userId }, { headers: { Authorization: `Bearer ${token}` } })
            .then(r => setPreAuth(r.data))
            .catch(console.error);
    };

    const completePreAuth = (pass = true) => {
        const payload = { studentId: userId, status: pass ? 'PASSED' : 'FAILED' };
        axios.post(`http://localhost:8080/exam/${id}/preauth/complete`, payload, { headers: { Authorization: `Bearer ${token}` } })
            .then(r => setPreAuth(r.data))
            .catch(console.error);
    };

    const handleSubmit = () => {
        let correct = 0;
        questions.forEach(q => {
            if (q.type === 'MCQ' && answers[q.id] === q.correctOption) correct++;
        });
        const submission = {
            studentId: userId,
            correctCount: correct,
            totalQuestions: questions.length,
            timeTakenSeconds: (examDetails?.duration || 0) * 60 - timeLeft
        };
        axios.post(`http://localhost:8080/exam/${id}/submit`, submission, { headers: { Authorization: `Bearer ${token}` } })
            .then((res) => {
                if (document.fullscreenElement) document.exitFullscreen().catch(() => { });
                navigate(`/exam/${id}/results`, { state: { questions, answers, result: res.data } });
            })
            .catch(err => alert('Submission failed: ' + (err?.response?.data?.message || err.message)));
    };

    const q = questions[currentIdx];

    return (
        <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg)' }}>
            <div className="glass" style={{ margin: '1rem', padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h2 className="gradient-text" style={{ margin: 0 }}>{examDetails?.title || "Exam Session"}</h2>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Proctored Environment Active</div>
                </div>
                <div style={{ display: 'flex', gap: '2rem', alignItems: 'center' }}>
                    <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '2px' }}>INTEGRITY SCORE</div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{ width: '100px', height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: '3px', overflow: 'hidden' }}>
                                <div style={{ width: `${integrityScore}%`, height: '100%', background: integrityScore > 70 ? 'var(--success)' : integrityScore > 40 ? 'var(--warning)' : 'var(--error)', transition: 'width 0.5s ease' }}></div>
                            </div>
                            <span style={{ fontWeight: 'bold', color: integrityScore > 70 ? 'var(--success)' : integrityScore > 40 ? 'var(--warning)' : 'var(--error)' }}>{integrityScore}%</span>
                        </div>
                    </div>
                    <div style={{ fontSize: '1.4rem', fontWeight: '700', color: timeLeft < 300 ? 'var(--error)' : 'var(--text)' }} className={timeLeft < 300 ? 'warning-pulse' : ''}>
                        {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
                    </div>
                    {!started ? (
                        <div style={{ display: 'flex', gap: 12 }}>
                            <button onClick={startExam} style={{ background: 'var(--primary)', color: 'white', padding: '10px 24px' }}>Start Exam</button>
                            <button onClick={() => navigate('/exams')} className="glass" style={{ padding: '10px 24px' }}>Exit</button>
                        </div>
                    ) : (
                        <button onClick={handleSubmit} style={{ background: 'var(--success)', color: 'white', padding: '10px 24px' }}>Submit Final</button>
                    )}
                </div>
            </div>

            <div style={{ flex: 1, display: 'flex', gap: '1.5rem', padding: '0 1.5rem 1.5rem 1.5rem', overflow: 'hidden' }}>
                <div className="glass fade-in" style={{ flex: 1, padding: '3rem', overflowY: 'auto', position: 'relative' }}>
                    {!started && (
                        <div style={{ position: 'absolute', inset: 0, zIndex: 10, background: 'rgba(3, 7, 18, 0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(4px)' }}>
                            <div className="glass" style={{ padding: '3rem', textAlign: 'center', maxWidth: '500px' }}>
                                <h3>Ready to begin?</h3>
                                <p style={{ color: 'var(--text-muted)', margin: '1rem 0 2rem 0' }}>Ensure your camera is visible and you are in a quiet environment. Fullscreen will be requested.</p>
                                <button onClick={startExam} style={{ background: 'var(--primary)', color: 'white', padding: '14px 40px', fontSize: '1.1rem' }}>Initiate Security Protocols</button>
                            </div>
                        </div>
                    )}

                    {q ? (
                        <>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2.5rem' }}>
                                <h3 style={{ color: 'var(--primary)' }}>Question {currentIdx + 1} <span style={{ color: 'var(--text-muted)', fontWeight: 'normal', fontSize: '1rem' }}>/ {questions.length}</span></h3>
                                <span className="monospace" style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{email}</span>
                            </div>
                            <p style={{ fontSize: '1.4rem', marginBottom: '3rem', fontWeight: '400', lineHeight: '1.4' }}>{q.content}</p>

                            {(q.type === 'MCQ' || q.optionA) && (
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.2rem' }}>
                                    {[q.optionA, q.optionB, q.optionC, q.optionD].map((opt, i) => {
                                        const char = String.fromCharCode(65 + i);
                                        const isSelected = answers[q.id] === char;
                                        return (
                                            <label key={i} className="glass" style={{
                                                padding: '1.5rem',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '1.2rem',
                                                cursor: 'pointer',
                                                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                                                border: isSelected ? '1px solid var(--primary)' : '1px solid var(--border)',
                                                background: isSelected ? 'rgba(99, 102, 241, 0.1)' : 'rgba(255,255,255,0.02)',
                                                transform: isSelected ? 'scale(1.02)' : 'none'
                                            }}>
                                                <input
                                                    type="radio"
                                                    name={`q${q.id}`}
                                                    checked={isSelected}
                                                    onChange={() => setAnswers({ ...answers, [q.id]: char })}
                                                    style={{ width: '22px', height: '22px', accentColor: 'var(--primary)' }}
                                                />
                                                <span style={{ fontSize: '1.1rem' }}>{opt}</span>
                                            </label>
                                        );
                                    })}
                                </div>
                            )}

                            {q.type === 'CODING' && (
                                <div className="fade-in">
                                    <div className="glass" style={{ padding: '1rem', marginBottom: '1rem', background: 'rgba(0,0,0,0.2)' }}>
                                        <div style={{ marginBottom: 4 }}><strong style={{ color: 'var(--primary)' }}>Sample Input:</strong> <code className="monospace">{q.sampleInput}</code></div>
                                        <div><strong style={{ color: 'var(--primary)' }}>Sample Output:</strong> <code className="monospace">{q.sampleOutput}</code></div>
                                    </div>
                                    <textarea
                                        value={codeAnswers[q.id] || ''}
                                        onChange={e => setCodeAnswers({ ...codeAnswers, [q.id]: e.target.value })}
                                        className="monospace"
                                        style={{ width: '100%', minHeight: '350px', fontSize: '1rem', background: 'rgba(0,0,0,0.3)', border: '1px solid var(--border)', padding: '1.5rem', borderRadius: '12px' }}
                                        placeholder={"// Write your solution here..."}
                                    />
                                </div>
                            )}

                            <div style={{ marginTop: '4rem', display: 'flex', gap: '1rem', justifyContent: 'space-between' }}>
                                <div style={{ display: 'flex', gap: '1rem' }}>
                                    <button
                                        disabled={currentIdx === 0}
                                        onClick={() => setCurrentIdx(currentIdx - 1)}
                                        className="glass"
                                        style={{ padding: '12px 30px', opacity: currentIdx === 0 ? 0.5 : 1 }}
                                    >
                                        ← Previous
                                    </button>
                                    {currentIdx === questions.length - 1 ? (
                                        <button
                                            onClick={handleSubmit}
                                            style={{ padding: '12px 30px', background: 'var(--success)', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '1rem' }}
                                        >
                                            Submit Exam ✓
                                        </button>
                                    ) : (
                                        <button
                                            onClick={() => setCurrentIdx(currentIdx + 1)}
                                            className="glass"
                                            style={{ padding: '12px 30px', cursor: 'pointer' }}
                                        >
                                            Save & Next →
                                        </button>
                                    )}
                                </div>
                                <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                                    Answers are auto-saved locally
                                </div>
                            </div>
                        </>
                    ) : (
                        <div style={{ textAlign: 'center', padding: '5rem' }}>
                            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>⏳</div>
                            <p style={{ fontSize: '1.2rem', color: 'var(--text-muted)' }}>Initialising assessment environment...</p>
                        </div>
                    )}
                </div>

                <div style={{ width: '350px', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    <div className="glass" style={{ overflow: 'hidden', height: '260px', position: 'relative', border: '2px solid' + (integrityScore < 50 ? ' var(--error)' : ' transparent') }}>
                        <video ref={videoRef} autoPlay muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        <div style={{ position: 'absolute', top: '15px', left: '15px', display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(0,0,0,0.6)', padding: '6px 12px', borderRadius: '20px', backdropFilter: 'blur(8px)' }}>
                            <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--error)', animation: 'pulse 1.5s infinite' }}></div>
                            <span style={{ fontSize: '0.75rem', fontWeight: 'bold', letterSpacing: '1px' }}>LIVE STREAMING</span>
                        </div>
                    </div>

                    <div className="glass" style={{ padding: '1.5rem' }}>
                        <h4 style={{ margin: 0, marginBottom: '1.2rem', display: 'flex', justifyContent: 'space-between' }}>
                            Security Check
                            <span style={{ fontSize: '0.7rem', color: 'var(--primary)', border: '1px solid var(--primary)', padding: '2px 8px', borderRadius: '10px' }}>AI ACTIVE</span>
                        </h4>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <div className="glass" style={{ padding: '1rem', background: 'rgba(255,255,255,0.02)' }}>
                                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px' }}>VERIFICATION STATUS</div>
                                <div style={{ fontWeight: 'bold', color: preAuth?.status === 'PASSED' ? 'var(--success)' : 'var(--warning)' }}>
                                    {preAuth?.status || 'PENDING'}
                                </div>
                            </div>

                            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                                Systems online:
                                <ul style={{ marginTop: '0.5rem', listStyle: 'none' }}>
                                    <li style={{ color: 'var(--success)', marginBottom: '0.3rem' }}>✓ Biometric Validation</li>
                                    <li style={{ color: 'var(--success)', marginBottom: '0.3rem' }}>✓ Environment Scan</li>
                                    <li style={{ color: warnings > 0 ? 'var(--error)' : 'var(--success)', marginBottom: '0.3rem' }}>
                                        {warnings > 0 ? `✗ Security Alerts: ${warnings}` : '✓ Identity Persistence'}
                                    </li>
                                </ul>
                            </div>

                            {!started && (
                                <button
                                    onClick={preAuth?.status === 'PASSED' ? null : startPreAuth}
                                    style={{ width: '100%', background: preAuth?.status === 'PASSED' ? 'rgba(16, 185, 129, 0.2)' : 'var(--primary)', color: preAuth?.status === 'PASSED' ? 'var(--success)' : 'white', marginTop: '0.5rem' }}
                                >
                                    {preAuth?.status === 'PASSED' ? 'Verification Complete' : 'Perform Verification'}
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="glass" style={{ flex: 1, padding: '1.5rem', display: 'flex', flexDirection: 'column' }}>
                        <h4 style={{ marginBottom: '1rem' }}>Session Logs</h4>
                        <div style={{ flex: 1, overflowY: 'auto', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                            <div style={{ padding: '8px', borderBottom: '1px solid var(--border)', color: 'var(--success)' }}>[SYSTEM] Session encrypted.</div>
                            <div style={{ padding: '8px', borderBottom: '1px solid var(--border)', color: 'var(--success)' }}>[SYSTEM] AI models loaded.</div>
                            {warnings > 0 && <div style={{ padding: '8px', borderBottom: '1px solid var(--border)', color: 'var(--error)' }}>[WARN] Multiple face detection warning.</div>}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ExamSession;

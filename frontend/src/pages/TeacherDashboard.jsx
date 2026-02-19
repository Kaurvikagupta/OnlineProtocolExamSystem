import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const TeacherDashboard = () => {
    const navigate = useNavigate();
    const token = localStorage.getItem("token");
    const userName = localStorage.getItem("userName") || "Teacher";

    // State
    const [exams, setExams] = useState([]);
    const [selectedExam, setSelectedExam] = useState(null);
    const [activeTab, setActiveTab] = useState('overview');
    const [liveSessions, setLiveSessions] = useState([]);
    const [examStats, setExamStats] = useState(null);
    const [newExam, setNewExam] = useState({ title: '', duration: 60 });
    const [questions, setQuestions] = useState([]);
    const [submissions, setSubmissions] = useState([]);
    const [isLoading, setIsLoading] = useState(false);

    // Question builder state
    const [questionType, setQuestionType] = useState('MCQ');
    const [questionData, setQuestionData] = useState({
        text: '',
        options: ['', '', '', ''],
        correctAnswer: 0,
        points: 10,
        testCases: ''
    });

    const config = { headers: { Authorization: `Bearer ${token}` } };

    // Fetch exams
    useEffect(() => {
        axios.get("http://localhost:8080/exam/all", config)
            .then(res => setExams(Array.isArray(res.data) ? res.data : []))
            .catch(console.error);
    }, []);

    // Live monitoring polling
    useEffect(() => {
        if (!selectedExam || activeTab !== 'live') return;

        const fetchLiveData = () => {
            axios.get(`http://localhost:8080/proctor/live/sessions/${selectedExam.id}`, config)
                .then(res => setLiveSessions(Array.isArray(res.data) ? res.data : []))
                .catch(console.error);

            axios.get(`http://localhost:8080/proctor/stats/${selectedExam.id}`, config)
                .then(res => setExamStats(res.data))
                .catch(console.error);
        };

        fetchLiveData();
        const interval = setInterval(fetchLiveData, 3000); // Poll every 3 seconds
        return () => clearInterval(interval);
    }, [selectedExam, activeTab]);

    // Fetch questions and submissions when exam selected
    useEffect(() => {
        if (!selectedExam) return;

        axios.get(`http://localhost:8080/question/exam/${selectedExam.id}`, config)
            .then(res => setQuestions(Array.isArray(res.data) ? res.data : []))
            .catch(console.error);

        axios.get(`http://localhost:8080/exam/${selectedExam.id}/results`, config)
            .then(res => setSubmissions(Array.isArray(res.data) ? res.data : []))
            .catch(console.error);
    }, [selectedExam]);

    // Create exam
    const handleCreateExam = async () => {
        if (!newExam.title) return;
        setIsLoading(true);
        try {
            const res = await axios.post("http://localhost:8080/exam/create", newExam, config);
            setExams(prev => [...prev, res.data]);
            setSelectedExam(res.data);
            setNewExam({ title: '', duration: 60 });
        } catch (err) {
            console.error(err);
        }
        setIsLoading(false);
    };

    // Add question
    const handleAddQuestion = async () => {
        if (!selectedExam || !questionData.text) return;
        setIsLoading(true);
        try {
            const correctOptionLetter = ['A', 'B', 'C', 'D'][questionData.correctAnswer];
            const payload = {
                exam: { id: selectedExam.id },
                type: questionType,
                content: questionData.text,
                optionA: questionType === 'MCQ' ? questionData.options[0] : null,
                optionB: questionType === 'MCQ' ? questionData.options[1] : null,
                optionC: questionType === 'MCQ' ? questionData.options[2] : null,
                optionD: questionType === 'MCQ' ? questionData.options[3] : null,
                correctOption: questionType === 'MCQ' ? correctOptionLetter : null,
                sampleInput: questionType === 'CODING' ? questionData.testCases.split('\n')[0] || '' : null,
                sampleOutput: questionType === 'CODING' ? questionData.testCases.split('\n')[1] || '' : null,
                maxScore: questionData.points,
                difficulty: 'INTERMEDIATE'
            };
            const res = await axios.post("http://localhost:8080/question/add", payload, config);
            setQuestions(prev => [...prev, res.data]);
            setQuestionData({ text: '', options: ['', '', '', ''], correctAnswer: 0, points: 10, testCases: '' });
        } catch (err) {
            console.error(err);
        }
        setIsLoading(false);
    };

    // Delete question
    const handleDeleteQuestion = async (qId) => {
        try {
            await axios.delete(`http://localhost:8080/question/${qId}`, config);
            setQuestions(prev => prev.filter(q => q.id !== qId));
        } catch (err) {
            console.error(err);
        }
    };

    // Edit Exam State
    const [isEditing, setIsEditing] = useState(false);
    const [editForm, setEditForm] = useState({ title: '', duration: 0 });

    useEffect(() => {
        if (selectedExam) {
            setEditForm({ title: selectedExam.title, duration: selectedExam.duration });
            setIsEditing(false);
        }
    }, [selectedExam]);

    const handleDeleteExam = async () => {
        if (!window.confirm("Are you sure you want to delete this exam? This action cannot be undone.")) return;
        try {
            await axios.delete(`http://localhost:8080/exam/${selectedExam.id}`, config);
            setExams(prev => prev.filter(e => e.id !== selectedExam.id));
            setSelectedExam(null);
        } catch (err) {
            console.error("Failed to delete exam", err);
            alert("Failed to delete exam");
        }
    };

    const handleUpdateExam = async () => {
        try {
            const res = await axios.put(`http://localhost:8080/exam/${selectedExam.id}`, editForm, config);
            setExams(prev => prev.map(e => e.id === selectedExam.id ? res.data : e));
            setSelectedExam(res.data);
            setIsEditing(false);
        } catch (err) {
            console.error("Failed to update exam", err);
            alert("Failed to update exam");
        }
    };

    const handleLogout = () => {
        localStorage.clear();
        navigate("/");
    };

    // Violation severity color
    const getViolationColor = (type) => {
        const colors = {
            'TAB_SWITCH': '#f59e0b',
            'EXIT_FULLSCREEN': '#f59e0b',
            'NO_FACE': '#ef4444',
            'MULTIPLE_FACE': '#ef4444',
            'DEVTOOLS_DETECTED': '#dc2626',
            'COPY_ATTEMPT': '#f59e0b',
            'PASTE_ATTEMPT': '#f59e0b'
        };
        return colors[type] || '#6b7280';
    };

    return (
        <div style={styles.container}>
            {/* Sidebar */}
            <aside style={styles.sidebar}>
                <div style={styles.sidebarHeader}>
                    <div style={styles.logo}>🎓</div>
                    <div>
                        <div style={styles.logoText}>ProctorX</div>
                        <div style={styles.logoSubtext}>Teacher Portal</div>
                    </div>
                </div>

                <div style={styles.userCard}>
                    <div style={styles.avatar}>{userName[0]?.toUpperCase()}</div>
                    <div>
                        <div style={styles.userName}>{userName}</div>
                        <div style={styles.userRole}>Instructor</div>
                    </div>
                </div>

                <div style={styles.sidebarSection}>
                    <div style={styles.sectionTitle}>Create Exam</div>
                    <input
                        style={styles.input}
                        placeholder="Exam Title"
                        value={newExam.title}
                        onChange={e => setNewExam({ ...newExam, title: e.target.value })}
                    />
                    <input
                        style={styles.input}
                        type="number"
                        placeholder="Duration (mins)"
                        value={newExam.duration}
                        onChange={e => setNewExam({ ...newExam, duration: parseInt(e.target.value) || 60 })}
                    />
                    <button style={styles.primaryBtn} onClick={handleCreateExam} disabled={isLoading}>
                        {isLoading ? 'Creating...' : '+ Create Exam'}
                    </button>
                </div>

                <div style={styles.sidebarSection}>
                    <div style={styles.sectionTitle}>Your Exams</div>
                    <div style={styles.examList}>
                        {exams.map(exam => (
                            <div
                                key={exam.id}
                                style={{
                                    ...styles.examItem,
                                    ...(selectedExam?.id === exam.id ? styles.examItemActive : {})
                                }}
                                onClick={() => setSelectedExam(exam)}
                            >
                                <span>{exam.title}</span>
                                <span style={styles.examDuration}>{exam.duration}m</span>
                            </div>
                        ))}
                    </div>
                </div>

                <button style={styles.logoutBtn} onClick={handleLogout}>
                    🚪 Logout
                </button>
            </aside>

            {/* Main Content */}
            <main style={styles.main}>
                {selectedExam ? (
                    <>
                        <header style={styles.header}>
                            {isEditing ? (
                                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flex: 1 }}>
                                    <input
                                        style={{ ...styles.input, flex: 2 }}
                                        value={editForm.title}
                                        onChange={e => setEditForm({ ...editForm, title: e.target.value })}
                                    />
                                    <input
                                        type="number"
                                        style={{ ...styles.input, width: '100px' }}
                                        value={editForm.duration}
                                        onChange={e => setEditForm({ ...editForm, duration: parseInt(e.target.value) || 0 })}
                                    />
                                    <button onClick={handleUpdateExam} style={{ ...styles.primaryBtn, padding: '8px 16px', fontSize: '0.9rem' }}>💾 Save</button>
                                    <button onClick={() => setIsEditing(false)} style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid var(--border)', color: 'white', padding: '8px 16px', borderRadius: '8px', cursor: 'pointer' }}>❌ Cancel</button>
                                </div>
                            ) : (
                                <div style={{ flex: 1 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', paddingRight: '2rem' }}>
                                        <div>
                                            <h1 style={styles.examTitle}>{selectedExam.title}</h1>
                                            <p style={styles.examMeta}>ID: #{selectedExam.id} • Duration: {selectedExam.duration} mins</p>
                                        </div>
                                        <div style={{ display: 'flex', gap: '8px' }}>
                                            <button onClick={() => setIsEditing(true)} style={{ background: 'transparent', border: '1px solid var(--text-muted)', color: 'var(--text-muted)', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer' }}>✏️ Edit</button>
                                            <button onClick={handleDeleteExam} style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid var(--error)', color: 'var(--error)', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer' }}>🗑️ Delete</button>
                                        </div>
                                    </div>
                                </div>
                            )}
                            <div style={styles.tabNav}>
                                {['overview', 'questions', 'live', 'results'].map(tab => (
                                    <button
                                        key={tab}
                                        style={{
                                            ...styles.tabBtn,
                                            ...(activeTab === tab ? styles.tabBtnActive : {})
                                        }}
                                        onClick={() => setActiveTab(tab)}
                                    >
                                        {tab === 'live' && '🔴 '}{tab.charAt(0).toUpperCase() + tab.slice(1)}
                                    </button>
                                ))}
                            </div>
                        </header>

                        {/* Tab Content */}
                        <div style={styles.content}>
                            {activeTab === 'overview' && (
                                <div style={styles.overviewGrid}>
                                    <div style={styles.statCard}>
                                        <div style={styles.statValue}>{questions.length}</div>
                                        <div style={styles.statLabel}>Questions</div>
                                    </div>
                                    <div style={styles.statCard}>
                                        <div style={styles.statValue}>{submissions.length}</div>
                                        <div style={styles.statLabel}>Submissions</div>
                                    </div>
                                    <div style={styles.statCard}>
                                        <div style={styles.statValue}>
                                            {submissions.length > 0
                                                ? Math.round(submissions.reduce((a, s) => a + (s.score || 0), 0) / submissions.length)
                                                : 0}%
                                        </div>
                                        <div style={styles.statLabel}>Avg Score</div>
                                    </div>
                                    <div style={styles.statCard}>
                                        <div style={styles.statValue}>{selectedExam.duration}</div>
                                        <div style={styles.statLabel}>Minutes</div>
                                    </div>
                                </div>
                            )}

                            {activeTab === 'questions' && (
                                <div style={styles.questionsPanel}>
                                    {/* Question Builder */}
                                    <div style={styles.builderCard}>
                                        <h3 style={styles.cardTitle}>➕ Add Question</h3>
                                        <div style={styles.typeToggle}>
                                            <button
                                                style={{ ...styles.typeBtn, ...(questionType === 'MCQ' ? styles.typeBtnActive : {}) }}
                                                onClick={() => setQuestionType('MCQ')}
                                            >MCQ</button>
                                            <button
                                                style={{ ...styles.typeBtn, ...(questionType === 'CODING' ? styles.typeBtnActive : {}) }}
                                                onClick={() => setQuestionType('CODING')}
                                            >Coding</button>
                                        </div>

                                        <textarea
                                            style={styles.textarea}
                                            placeholder="Enter question text..."
                                            value={questionData.text}
                                            onChange={e => setQuestionData({ ...questionData, text: e.target.value })}
                                        />

                                        {questionType === 'MCQ' && (
                                            <div style={styles.optionsGrid}>
                                                {questionData.options.map((opt, i) => (
                                                    <div key={i} style={styles.optionRow}>
                                                        <input
                                                            type="radio"
                                                            name="correct"
                                                            checked={questionData.correctAnswer === i}
                                                            onChange={() => setQuestionData({ ...questionData, correctAnswer: i })}
                                                        />
                                                        <input
                                                            style={styles.optionInput}
                                                            placeholder={`Option ${i + 1}`}
                                                            value={opt}
                                                            onChange={e => {
                                                                const newOpts = [...questionData.options];
                                                                newOpts[i] = e.target.value;
                                                                setQuestionData({ ...questionData, options: newOpts });
                                                            }}
                                                        />
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        {questionType === 'CODING' && (
                                            <textarea
                                                style={styles.textarea}
                                                placeholder="Test cases (JSON format)"
                                                value={questionData.testCases}
                                                onChange={e => setQuestionData({ ...questionData, testCases: e.target.value })}
                                            />
                                        )}

                                        <div style={styles.builderFooter}>
                                            <input
                                                style={{ ...styles.input, width: '100px' }}
                                                type="number"
                                                placeholder="Points"
                                                value={questionData.points}
                                                onChange={e => setQuestionData({ ...questionData, points: parseInt(e.target.value) || 10 })}
                                            />
                                            <button style={styles.primaryBtn} onClick={handleAddQuestion}>
                                                Add to Exam
                                            </button>
                                        </div>
                                    </div>

                                    {/* Question List */}
                                    <div style={styles.questionList}>
                                        {questions.map((q, idx) => (
                                            <div key={q.id} style={styles.questionCard}>
                                                <div style={styles.questionHeader}>
                                                    <span style={styles.questionNum}>Q{idx + 1}</span>
                                                    <span style={styles.questionType}>{q.type}</span>
                                                    <span style={styles.questionPoints}>{q.maxScore} pts</span>
                                                    <button
                                                        style={styles.deleteBtn}
                                                        onClick={() => handleDeleteQuestion(q.id)}
                                                    >🗑️</button>
                                                </div>
                                                <p style={styles.questionText}>{q.content}</p>
                                                {q.type === 'MCQ' && (
                                                    <div style={{ marginTop: '12px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '13px', overflowWrap: 'anywhere' }}>
                                                        <div style={{ color: q.correctOption === 'A' ? '#10b981' : '#888' }}>
                                                            <span style={{ fontWeight: 'bold' }}>A:</span> {q.optionA || '-'}
                                                        </div>
                                                        <div style={{ color: q.correctOption === 'B' ? '#10b981' : '#888' }}>
                                                            <span style={{ fontWeight: 'bold' }}>B:</span> {q.optionB || '-'}
                                                        </div>
                                                        <div style={{ color: q.correctOption === 'C' ? '#10b981' : '#888' }}>
                                                            <span style={{ fontWeight: 'bold' }}>C:</span> {q.optionC || '-'}
                                                        </div>
                                                        <div style={{ color: q.correctOption === 'D' ? '#10b981' : '#888' }}>
                                                            <span style={{ fontWeight: 'bold' }}>D:</span> {q.optionD || '-'}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {activeTab === 'live' && (
                                <div style={styles.livePanel}>
                                    {/* Live Stats */}
                                    <div style={styles.liveStatsRow}>
                                        <div style={styles.liveStatCard}>
                                            <div style={styles.liveIndicator}></div>
                                            <div style={styles.liveStatValue}>{liveSessions.length}</div>
                                            <div style={styles.liveStatLabel}>Active Sessions</div>
                                        </div>
                                        <div style={{ ...styles.liveStatCard, background: 'linear-gradient(135deg, #f59e0b22, #f5920b11)' }}>
                                            <div style={styles.liveStatValue}>{examStats?.totalViolations || 0}</div>
                                            <div style={styles.liveStatLabel}>Total Violations</div>
                                        </div>
                                        <div style={{ ...styles.liveStatCard, background: 'linear-gradient(135deg, #ef444422, #ef444411)' }}>
                                            <div style={styles.liveStatValue}>{examStats?.flaggedStudents || 0}</div>
                                            <div style={styles.liveStatLabel}>Flagged Students</div>
                                        </div>
                                    </div>

                                    {/* Violation Breakdown Chart */}
                                    {examStats?.violationBreakdown && Object.keys(examStats.violationBreakdown).length > 0 && (
                                        <div style={styles.chartCard}>
                                            <h3 style={styles.cardTitle}>📊 Violation Breakdown</h3>
                                            <div style={styles.chartBars}>
                                                {Object.entries(examStats.violationBreakdown).map(([type, count]) => (
                                                    <div key={type} style={styles.chartBar}>
                                                        <div style={styles.barLabel}>{type.replace('_', ' ')}</div>
                                                        <div style={styles.barTrack}>
                                                            <div style={{
                                                                ...styles.barFill,
                                                                width: `${Math.min(100, count * 10)}%`,
                                                                background: getViolationColor(type)
                                                            }}></div>
                                                        </div>
                                                        <div style={styles.barValue}>{count}</div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Live Sessions Table */}
                                    <div style={styles.sessionsCard}>
                                        <h3 style={styles.cardTitle}>👥 Live Sessions</h3>
                                        {liveSessions.length === 0 ? (
                                            <div style={styles.emptyState}>
                                                <p>No active exam sessions</p>
                                                <p style={styles.emptySubtext}>Students will appear here when they start the exam</p>
                                            </div>
                                        ) : (
                                            <table style={styles.table}>
                                                <thead>
                                                    <tr>
                                                        <th style={styles.th}>Student ID</th>
                                                        <th style={styles.th}>Duration</th>
                                                        <th style={styles.th}>Violations</th>
                                                        <th style={styles.th}>Score</th>
                                                        <th style={styles.th}>Status</th>
                                                        <th style={styles.th}>Recent Activity</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {liveSessions.map(session => (
                                                        <tr key={session.studentId} style={styles.tr}>
                                                            <td style={styles.td}>#{session.studentId}</td>
                                                            <td style={styles.td}>
                                                                {Math.floor((Date.now() - new Date(session.startTime)) / 60000)}m
                                                            </td>
                                                            <td style={styles.td}>
                                                                {Object.values(session.violationTypes || {}).reduce((a, b) => a + b, 0)}
                                                            </td>
                                                            <td style={styles.td}>
                                                                <span style={{
                                                                    ...styles.scoreBadge,
                                                                    background: session.currentScore >= 40 ? '#ef4444' :
                                                                        session.currentScore >= 20 ? '#f59e0b' : '#10b981'
                                                                }}>
                                                                    {session.currentScore}/50
                                                                </span>
                                                            </td>
                                                            <td style={styles.td}>
                                                                <span style={styles.statusActive}>● Active</span>
                                                            </td>
                                                            <td style={styles.td}>
                                                                {session.recentViolations?.slice(-2).map((v, i) => (
                                                                    <span key={i} style={{
                                                                        ...styles.violationTag,
                                                                        background: getViolationColor(v) + '33',
                                                                        color: getViolationColor(v)
                                                                    }}>{v}</span>
                                                                ))}
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        )}
                                    </div>
                                </div>
                            )}

                            {activeTab === 'results' && (
                                <div style={styles.resultsPanel}>
                                    <table style={styles.table}>
                                        <thead>
                                            <tr>
                                                <th style={styles.th}>Student ID</th>
                                                <th style={styles.th}>Raw Score</th>
                                                <th style={styles.th}>Penalty</th>
                                                <th style={styles.th}>Final Score</th>
                                                <th style={styles.th}>Submitted</th>
                                                <th style={styles.th}>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {submissions.map(sub => (
                                                <tr key={sub.id} style={styles.tr}>
                                                    <td style={styles.td}>#{sub.studentId}</td>
                                                    <td style={styles.td}>{sub.score}%</td>
                                                    <td style={{ ...styles.td, color: '#ef4444' }}>
                                                        -{sub.penaltyPercent || 0}%
                                                    </td>
                                                    <td style={styles.td}>
                                                        <strong>{sub.adjustedScore || sub.score}%</strong>
                                                    </td>
                                                    <td style={styles.td}>
                                                        {new Date(sub.submittedAt).toLocaleString()}
                                                    </td>
                                                    <td style={styles.td}>
                                                        <button
                                                            style={styles.viewBtn}
                                                            onClick={() => navigate(`/proctor-report/${selectedExam.id}/${sub.studentId}`)}
                                                        >
                                                            📋 View Report
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </>
                ) : (
                    <div style={styles.welcomePanel}>
                        <div style={styles.welcomeIcon}>🎓</div>
                        <h2 style={styles.welcomeTitle}>Welcome to ProctorX Teacher Portal</h2>
                        <p style={styles.welcomeText}>
                            Create an exam from the sidebar or select an existing one to get started.
                        </p>
                    </div>
                )}
            </main>
        </div>
    );
};

const styles = {
    container: {
        display: 'flex',
        minHeight: '100vh',
        background: '#0a0a0a',
        color: '#fff',
        fontFamily: "'Inter', system-ui, sans-serif"
    },
    sidebar: {
        width: '300px',
        background: 'linear-gradient(180deg, #111 0%, #0a0a0a 100%)',
        borderRight: '1px solid #222',
        padding: '24px',
        display: 'flex',
        flexDirection: 'column',
        position: 'sticky',
        top: 0,
        height: '100vh',
        overflowY: 'auto'
    },
    sidebarHeader: {
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        marginBottom: '24px'
    },
    logo: {
        fontSize: '32px'
    },
    logoText: {
        fontSize: '20px',
        fontWeight: '700',
        background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent'
    },
    logoSubtext: {
        fontSize: '11px',
        color: '#666',
        textTransform: 'uppercase',
        letterSpacing: '1px'
    },
    userCard: {
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        padding: '16px',
        background: 'rgba(255,255,255,0.03)',
        borderRadius: '12px',
        marginBottom: '24px'
    },
    avatar: {
        width: '40px',
        height: '40px',
        borderRadius: '10px',
        background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: '700'
    },
    userName: {
        fontWeight: '600'
    },
    userRole: {
        fontSize: '12px',
        color: '#666'
    },
    sidebarSection: {
        marginBottom: '24px'
    },
    sectionTitle: {
        fontSize: '12px',
        color: '#666',
        textTransform: 'uppercase',
        letterSpacing: '1px',
        marginBottom: '12px'
    },
    input: {
        width: '100%',
        padding: '12px 16px',
        background: 'rgba(255,255,255,0.05)',
        border: '1px solid #333',
        borderRadius: '10px',
        color: '#fff',
        fontSize: '14px',
        marginBottom: '10px',
        outline: 'none'
    },
    primaryBtn: {
        width: '100%',
        padding: '12px',
        background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
        border: 'none',
        borderRadius: '10px',
        color: '#fff',
        fontWeight: '600',
        cursor: 'pointer',
        transition: 'transform 0.2s'
    },
    examList: {
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        maxHeight: '200px',
        overflowY: 'auto'
    },
    examItem: {
        padding: '12px 16px',
        background: 'rgba(255,255,255,0.03)',
        borderRadius: '10px',
        cursor: 'pointer',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        transition: 'background 0.2s'
    },
    examItemActive: {
        background: 'linear-gradient(135deg, #6366f133, #8b5cf633)',
        border: '1px solid #6366f1'
    },
    examDuration: {
        fontSize: '12px',
        color: '#666'
    },
    logoutBtn: {
        marginTop: 'auto',
        padding: '12px',
        background: 'transparent',
        border: '1px solid #333',
        borderRadius: '10px',
        color: '#888',
        cursor: 'pointer'
    },
    main: {
        flex: 1,
        padding: '32px',
        overflowY: 'auto'
    },
    header: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: '32px'
    },
    examTitle: {
        fontSize: '28px',
        fontWeight: '700',
        marginBottom: '8px'
    },
    examMeta: {
        color: '#666',
        fontSize: '14px'
    },
    tabNav: {
        display: 'flex',
        gap: '8px'
    },
    tabBtn: {
        padding: '10px 20px',
        background: 'transparent',
        border: '1px solid #333',
        borderRadius: '10px',
        color: '#888',
        cursor: 'pointer',
        transition: 'all 0.2s'
    },
    tabBtnActive: {
        background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
        border: '1px solid transparent',
        color: '#fff'
    },
    content: {
        animation: 'fadeIn 0.3s ease'
    },
    overviewGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        gap: '20px'
    },
    statCard: {
        background: 'rgba(255,255,255,0.03)',
        borderRadius: '16px',
        padding: '24px',
        textAlign: 'center',
        border: '1px solid #222'
    },
    statValue: {
        fontSize: '36px',
        fontWeight: '700',
        background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent'
    },
    statLabel: {
        color: '#666',
        marginTop: '8px'
    },
    questionsPanel: {
        display: 'grid',
        gridTemplateColumns: '400px 1fr',
        gap: '24px'
    },
    builderCard: {
        background: 'rgba(255,255,255,0.03)',
        borderRadius: '16px',
        padding: '24px',
        border: '1px solid #222'
    },
    cardTitle: {
        fontSize: '16px',
        fontWeight: '600',
        marginBottom: '20px'
    },
    typeToggle: {
        display: 'flex',
        gap: '8px',
        marginBottom: '16px'
    },
    typeBtn: {
        flex: 1,
        padding: '10px',
        background: 'rgba(255,255,255,0.05)',
        border: '1px solid #333',
        borderRadius: '8px',
        color: '#888',
        cursor: 'pointer'
    },
    typeBtnActive: {
        background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
        border: '1px solid transparent',
        color: '#fff'
    },
    textarea: {
        width: '100%',
        minHeight: '100px',
        padding: '12px',
        background: 'rgba(255,255,255,0.05)',
        border: '1px solid #333',
        borderRadius: '10px',
        color: '#fff',
        fontSize: '14px',
        marginBottom: '16px',
        resize: 'vertical'
    },
    optionsGrid: {
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        marginBottom: '16px'
    },
    optionRow: {
        display: 'flex',
        alignItems: 'center',
        gap: '10px'
    },
    optionInput: {
        flex: 1,
        padding: '10px',
        background: 'rgba(255,255,255,0.05)',
        border: '1px solid #333',
        borderRadius: '8px',
        color: '#fff'
    },
    builderFooter: {
        display: 'flex',
        gap: '12px',
        alignItems: 'center'
    },
    questionList: {
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
    },
    questionCard: {
        background: 'rgba(255,255,255,0.03)',
        borderRadius: '12px',
        padding: '20px',
        border: '1px solid #222'
    },
    questionHeader: {
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        marginBottom: '12px'
    },
    questionNum: {
        background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
        padding: '4px 10px',
        borderRadius: '6px',
        fontSize: '12px',
        fontWeight: '600'
    },
    questionType: {
        background: 'rgba(255,255,255,0.1)',
        padding: '4px 10px',
        borderRadius: '6px',
        fontSize: '12px'
    },
    questionPoints: {
        marginLeft: 'auto',
        color: '#10b981',
        fontWeight: '600'
    },
    deleteBtn: {
        background: 'transparent',
        border: 'none',
        cursor: 'pointer',
        fontSize: '16px'
    },
    questionText: {
        color: '#ccc',
        lineHeight: '1.5'
    },
    livePanel: {
        display: 'flex',
        flexDirection: 'column',
        gap: '24px'
    },
    liveStatsRow: {
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: '20px'
    },
    liveStatCard: {
        background: 'linear-gradient(135deg, #10b98122, #10b98111)',
        borderRadius: '16px',
        padding: '24px',
        textAlign: 'center',
        border: '1px solid #10b98133',
        position: 'relative'
    },
    liveIndicator: {
        position: 'absolute',
        top: '16px',
        right: '16px',
        width: '10px',
        height: '10px',
        background: '#10b981',
        borderRadius: '50%',
        animation: 'pulse 2s infinite'
    },
    liveStatValue: {
        fontSize: '42px',
        fontWeight: '700'
    },
    liveStatLabel: {
        color: '#888',
        marginTop: '8px'
    },
    chartCard: {
        background: 'rgba(255,255,255,0.03)',
        borderRadius: '16px',
        padding: '24px',
        border: '1px solid #222'
    },
    chartBars: {
        display: 'flex',
        flexDirection: 'column',
        gap: '16px'
    },
    chartBar: {
        display: 'grid',
        gridTemplateColumns: '150px 1fr 50px',
        alignItems: 'center',
        gap: '16px'
    },
    barLabel: {
        fontSize: '13px',
        color: '#888',
        textTransform: 'capitalize'
    },
    barTrack: {
        height: '10px',
        background: 'rgba(255,255,255,0.1)',
        borderRadius: '5px',
        overflow: 'hidden'
    },
    barFill: {
        height: '100%',
        borderRadius: '5px',
        transition: 'width 0.5s ease'
    },
    barValue: {
        fontWeight: '600',
        textAlign: 'right'
    },
    sessionsCard: {
        background: 'rgba(255,255,255,0.03)',
        borderRadius: '16px',
        padding: '24px',
        border: '1px solid #222'
    },
    emptyState: {
        textAlign: 'center',
        padding: '48px',
        color: '#666'
    },
    emptySubtext: {
        fontSize: '13px',
        marginTop: '8px'
    },
    table: {
        width: '100%',
        borderCollapse: 'collapse'
    },
    th: {
        textAlign: 'left',
        padding: '12px 16px',
        borderBottom: '1px solid #222',
        color: '#666',
        fontSize: '12px',
        textTransform: 'uppercase',
        letterSpacing: '1px'
    },
    tr: {
        borderBottom: '1px solid #111'
    },
    td: {
        padding: '16px',
        color: '#ccc'
    },
    scoreBadge: {
        padding: '4px 10px',
        borderRadius: '6px',
        color: '#fff',
        fontWeight: '600',
        fontSize: '12px'
    },
    statusActive: {
        color: '#10b981'
    },
    violationTag: {
        display: 'inline-block',
        padding: '2px 8px',
        borderRadius: '4px',
        fontSize: '11px',
        marginRight: '4px'
    },
    resultsPanel: {
        background: 'rgba(255,255,255,0.03)',
        borderRadius: '16px',
        padding: '24px',
        border: '1px solid #222'
    },
    viewBtn: {
        background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
        border: 'none',
        padding: '8px 16px',
        borderRadius: '8px',
        color: '#fff',
        cursor: 'pointer',
        fontSize: '13px'
    },
    welcomePanel: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100%',
        textAlign: 'center'
    },
    welcomeIcon: {
        fontSize: '80px',
        marginBottom: '24px'
    },
    welcomeTitle: {
        fontSize: '28px',
        fontWeight: '700',
        marginBottom: '12px'
    },
    welcomeText: {
        color: '#666',
        maxWidth: '400px'
    }
};

export default TeacherDashboard;

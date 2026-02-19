import React, { useEffect, useState } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';

const Results = () => {
  const { id } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const [leaderboard, setLeaderboard] = useState([]);

  // state might be null if accessed directly (reload)
  const result = state?.result;
  const questions = state?.questions || [];
  const userAnswers = state?.answers || {};

  useEffect(() => {
    axios.get(`http://localhost:8080/exam/${id}/leaderboard`)
      .then(res => setLeaderboard(res.data))
      .catch(console.error);
  }, [id]);

  if (!result && !state) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)', color: 'var(--text-muted)' }}>
      No result data found. Please complete an exam first.
      <button onClick={() => navigate('/exams')} style={{ marginLeft: '1rem', padding: '8px 16px', background: 'var(--surface)', color: 'white', border: '1px solid var(--border)', borderRadius: '8px', cursor: 'pointer' }}>
        Go to Exams
      </button>
    </div>
  );

  return (
    <div className="container" style={{ paddingTop: '2rem', paddingBottom: '4rem' }}>
      <div className="glass" style={{ padding: '2rem', marginBottom: '2rem', textAlign: 'center' }}>
        <h1 className="gradient-text" style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Exam Results</h1>
        <div style={{ fontSize: '3.5rem', fontWeight: 'bold', margin: '1rem 0', color: result?.score >= 70 ? 'var(--success)' : result?.score >= 40 ? 'var(--warning)' : 'var(--error)' }}>
          {result?.score || 0}%
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '3rem', color: 'var(--text-muted)', fontSize: '1.1rem' }}>
          <div>Correct: <span style={{ color: 'var(--text)', fontWeight: 'bold' }}>{result?.correctCount}/{result?.totalQuestions}</span></div>
          <div>Time: <span style={{ color: 'var(--text)', fontWeight: 'bold' }}>{Math.floor((result?.timeTakenSeconds || 0) / 60)}m {(result?.timeTakenSeconds || 0) % 60}s</span></div>
          <div>Violations: <span style={{ color: 'var(--error)', fontWeight: 'bold' }}>{result?.violationCount || 0}</span></div>
        </div>
        {result?.penaltyPercent > 0 && (
          <div style={{ marginTop: '1rem', color: 'var(--error)', fontWeight: 'bold' }}>
            Penalty Applied: -{result.penaltyPercent}% (Final: {result.adjustedScore}%)
          </div>
        )}
        <button onClick={() => navigate('/exams')} style={{ marginTop: '2rem', padding: '12px 30px', background: 'var(--surface)', color: 'white', border: '1px solid var(--border)', borderRadius: '12px', fontSize: '1rem', cursor: 'pointer', transition: 'all 0.2s' }}>
          Back to Exams
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2rem', alignItems: 'start' }}>
        <div className="glass" style={{ padding: '2rem' }}>
          <h3 style={{ marginBottom: '1.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem', color: 'var(--primary)' }}>Detailed Analysis</h3>
          {questions.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>Detailed analysis is only available immediately after exam submission.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {questions.map((q, i) => {
                const userAns = userAnswers[q.id];
                const isCorrect = userAns === q.correctOption;
                const userAnsText = q['option' + userAns] || '';
                const correctAnsText = q['option' + q.correctOption] || '';

                return (
                  <div key={q.id} style={{ padding: '1.5rem', background: 'rgba(255,255,255,0.02)', borderRadius: '16px', borderLeft: `4px solid ${isCorrect ? 'var(--success)' : 'var(--error)'}` }}>
                    <div style={{ marginBottom: '1rem', fontSize: '1.1rem' }}>
                      <span style={{ color: 'var(--text-muted)', marginRight: '8px' }}>Q{i + 1}.</span>
                      {q.content}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', fontSize: '0.95rem' }}>
                      <div style={{
                        padding: '12px',
                        borderRadius: '8px',
                        background: isCorrect ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                        border: `1px solid ${isCorrect ? 'var(--success-glow)' : 'var(--error-glow)'}`,
                        color: isCorrect ? 'var(--success)' : 'var(--error)'
                      }}>
                        <div style={{ fontWeight: 'bold', marginBottom: 4 }}>Your Answer: {userAns || 'Skipped'} {isCorrect ? '✓' : '✗'}</div>
                        <div style={{ opacity: 0.8 }}>{userAnsText}</div>
                      </div>
                      <div style={{
                        padding: '12px',
                        borderRadius: '8px',
                        background: 'rgba(16, 185, 129, 0.05)',
                        border: '1px solid var(--success-glow)',
                        color: 'var(--success)'
                      }}>
                        <div style={{ fontWeight: 'bold', marginBottom: 4 }}>Correct Answer: {q.correctOption}</div>
                        <div style={{ opacity: 0.8 }}>{correctAnsText}</div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="glass" style={{ padding: '2rem', position: 'sticky', top: '2rem' }}>
          <h3 style={{ marginBottom: '1.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: 'var(--warning)' }}>🏆 Leaderboard</span>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 'normal' }}>Top Scores</span>
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
            {leaderboard.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>Loading leaderboard...</div>
            ) : (
              leaderboard.map((sub, idx) => (
                <div key={sub.id} style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '1rem',
                  background: idx === 0 ? 'linear-gradient(135deg, rgba(251, 191, 36, 0.1), rgba(245, 158, 11, 0.1))' :
                    idx === 1 ? 'linear-gradient(135deg, rgba(148, 163, 184, 0.1), rgba(100, 116, 139, 0.1))' :
                      idx === 2 ? 'linear-gradient(135deg, rgba(180, 83, 9, 0.1), rgba(146, 64, 14, 0.1))' : 'rgba(255,255,255,0.02)',
                  borderRadius: '12px',
                  border: idx < 3 ? `1px solid ${idx === 0 ? '#f59e0b' : idx === 1 ? '#94a3b8' : '#b45309'}44` : '1px solid var(--border)',
                  transform: `scale(${sub.studentId === result?.studentId ? 1.02 : 1})`,
                  boxShadow: sub.studentId === result?.studentId ? '0 0 0 2px var(--primary)' : 'none'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '50%',
                      background: idx < 3 ? (idx === 0 ? '#f59e0b' : idx === 1 ? '#94a3b8' : '#b45309') : 'var(--surface)',
                      color: idx < 3 ? 'black' : 'var(--text-muted)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 'bold',
                      fontSize: '0.9rem'
                    }}>
                      {idx + 1}
                    </div>
                    <div>
                      <div style={{ fontWeight: '600', fontSize: '0.95rem' }}>
                        {sub.studentId === result?.studentId ? 'You' : `Student #${sub.studentId}`}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {new Date(sub.submittedAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: '700', color: idx < 3 ? 'var(--text)' : 'var(--primary)', fontSize: '1.1rem' }}>{sub.adjustedScore}%</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Results;

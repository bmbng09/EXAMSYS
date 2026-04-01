'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface Exam { id: string; title: string; subject: string; description: string; duration: number; passingScore: number; active: boolean; allowedClasses: string[]; }
interface Result { id: string; examId: string; percentage: number; passed: boolean; submittedAt: string; score: number; totalPoints: number; }

function getCookie(name: string) {
  return document.cookie.split(';').find(c => c.trim().startsWith(name + '='))?.split('=')[1] || '';
}

export default function StudentDashboard() {
  const router = useRouter();
  const [exams, setExams] = useState<Exam[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [studentId, setStudentId] = useState('');
  const [userName, setUserName] = useState('');

  useEffect(() => {
    const sid = getCookie('studentId');
    const name = decodeURIComponent(getCookie('userName') || '');
    setStudentId(sid);
    setUserName(name);
    async function load() {
      const [eData, rData] = await Promise.all([
        fetch('/api/exams').then(r => r.json()),
        sid ? fetch(`/api/results?studentId=${sid}`).then(r => r.json()) : Promise.resolve([]),
      ]);
      setExams(eData.filter((e: Exam) => e.active));
      setResults(rData);
    }
    load();
  }, []);

  function logout() {
    ['token', 'role', 'userName', 'studentId'].forEach(c => document.cookie = `${c}=; path=/; max-age=0`);
    router.push('/login');
  }

  function getResult(examId: string) {
    return results.find(r => r.examId === examId);
  }

  const completedCount = results.length;
  const passedCount = results.filter(r => r.passed).length;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      {/* Header */}
      <header style={{ background: 'var(--bg2)', borderBottom: '1px solid var(--border)', padding: '0 32px', height: '60px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, zIndex: 30 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: '32px', height: '32px', background: 'linear-gradient(135deg, var(--accent), var(--accent2))', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px' }}>📝</div>
          <span style={{ fontWeight: '800', fontSize: '16px' }}>ExamSys</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{ width: '28px', height: '28px', background: 'var(--bg3)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px' }}>👤</div>
            <span style={{ fontSize: '14px', fontWeight: '600' }}>{userName}</span>
          </div>
          <button onClick={logout} className="btn btn-secondary btn-sm">↩ Keluar</button>
        </div>
      </header>

      <div style={{ maxWidth: '900px', margin: '0 auto', padding: '32px 24px' }} className="fade-in">
        <div style={{ marginBottom: '28px' }}>
          <h1 style={{ fontSize: '24px', fontWeight: '800', margin: 0 }}>Halo, {userName}! 👋</h1>
          <p style={{ color: 'var(--text2)', marginTop: '6px', fontSize: '14px' }}>Berikut adalah ujian yang tersedia untukmu</p>
        </div>

        {/* Stats */}
        <div className="grid-3" style={{ marginBottom: '28px' }}>
          <div className="stat-card">
            <div style={{ fontSize: '24px', marginBottom: '8px' }}>📋</div>
            <div style={{ fontSize: '28px', fontWeight: '800', color: 'var(--accent)' }}>{exams.length}</div>
            <div style={{ fontSize: '13px', color: 'var(--text2)' }}>Ujian Tersedia</div>
          </div>
          <div className="stat-card">
            <div style={{ fontSize: '24px', marginBottom: '8px' }}>✅</div>
            <div style={{ fontSize: '28px', fontWeight: '800', color: 'var(--success)' }}>{completedCount}</div>
            <div style={{ fontSize: '13px', color: 'var(--text2)' }}>Sudah Dikerjakan</div>
          </div>
          <div className="stat-card">
            <div style={{ fontSize: '24px', marginBottom: '8px' }}>🏆</div>
            <div style={{ fontSize: '28px', fontWeight: '800', color: 'var(--warning)' }}>{passedCount}</div>
            <div style={{ fontSize: '13px', color: 'var(--text2)' }}>Ujian Lulus</div>
          </div>
        </div>

        {/* Exams */}
        <h2 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '16px' }}>Daftar Ujian</h2>
        {exams.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '60px' }}>
            <div style={{ fontSize: '40px', marginBottom: '12px' }}>📭</div>
            <div style={{ fontWeight: '600', marginBottom: '4px' }}>Belum ada ujian tersedia</div>
            <div style={{ color: 'var(--text2)', fontSize: '14px' }}>Silakan hubungi guru/admin</div>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '14px' }}>
            {exams.map(exam => {
              const result = getResult(exam.id);
              const done = !!result;
              return (
                <div key={exam.id} className="card" style={{ display: 'flex', alignItems: 'center', gap: '20px', padding: '20px 24px' }}>
                  <div style={{ width: '52px', height: '52px', background: done ? 'rgba(34,197,94,0.1)' : 'linear-gradient(135deg, rgba(79,142,247,0.2), rgba(124,92,252,0.2))', borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '22px', flexShrink: 0 }}>
                    {done ? '✅' : '📋'}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: '700', fontSize: '15px', marginBottom: '4px' }}>{exam.title}</div>
                    <div style={{ color: 'var(--text2)', fontSize: '13px', display: 'flex', gap: '14px', flexWrap: 'wrap' }}>
                      <span>📚 {exam.subject}</span>
                      <span>⏱ {exam.duration} menit</span>
                      <span>🎯 KKM {exam.passingScore}%</span>
                    </div>
                    {done && result && (
                      <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div className="progress-bar" style={{ width: '120px' }}>
                          <div className="progress-fill" style={{ width: `${result.percentage}%`, background: result.passed ? 'var(--success)' : 'var(--danger)' }} />
                        </div>
                        <span style={{ fontWeight: '700', color: result.passed ? 'var(--success)' : 'var(--danger)' }}>{result.percentage}%</span>
                        <span className={`badge ${result.passed ? 'badge-green' : 'badge-red'}`}>{result.passed ? 'Lulus' : 'Tidak Lulus'}</span>
                      </div>
                    )}
                  </div>
                  <div style={{ flexShrink: 0 }}>
                    {done ? (
                      <button className="btn btn-secondary btn-sm" disabled style={{ opacity: 0.5 }}>
                        ✓ Selesai
                      </button>
                    ) : (
                      <button onClick={() => router.push(`/student/exam?id=${exam.id}`)} className="btn btn-primary">
                        Mulai Ujian →
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* History */}
        {results.length > 0 && (
          <>
            <h2 style={{ fontSize: '16px', fontWeight: '700', margin: '32px 0 16px' }}>Riwayat Nilai</h2>
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <table className="table">
                <thead><tr><th>Ujian</th><th>Skor</th><th>Nilai</th><th>Status</th><th>Tanggal</th></tr></thead>
                <tbody>
                  {results.map(r => {
                    const exam = exams.find(e => e.id === r.examId);
                    return (
                      <tr key={r.id}>
                        <td style={{ fontWeight: '600' }}>{exam?.title || r.examId}</td>
                        <td>{r.score}/{r.totalPoints}</td>
                        <td><span style={{ fontWeight: '700', color: r.passed ? 'var(--success)' : 'var(--danger)', fontSize: '16px' }}>{r.percentage}</span><span style={{ color: 'var(--text2)', fontSize: '12px' }}>%</span></td>
                        <td><span className={`badge ${r.passed ? 'badge-green' : 'badge-red'}`}>{r.passed ? 'Lulus' : 'Tidak Lulus'}</span></td>
                        <td style={{ color: 'var(--text2)', fontSize: '13px' }}>{new Date(r.submittedAt).toLocaleDateString('id-ID')}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

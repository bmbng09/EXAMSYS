'use client';
import { useEffect, useState } from 'react';
import AdminSidebar from '@/components/AdminSidebar';

interface Result { id: string; examId: string; studentId: string; studentName: string; score: number; totalPoints: number; percentage: number; passed: boolean; submittedAt: string; timeSpent: number; }
interface Exam { id: string; title: string; subject: string; }

export default function ResultsPage() {
  const [results, setResults] = useState<Result[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [filterExam, setFilterExam] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    async function load() {
      const [rData, eData] = await Promise.all([
        fetch('/api/results').then(r => r.json()),
        fetch('/api/exams').then(r => r.json()),
      ]);
      setResults(rData);
      setExams(eData);
    }
    load();
  }, []);

  function formatTime(sec: number) {
    const m = Math.floor(sec / 60), s = sec % 60;
    return `${m}m ${s}s`;
  }
  function formatDate(d: string) {
    return new Date(d).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  const filtered = results.filter(r => {
    if (filterExam && r.examId !== filterExam) return false;
    if (filterStatus === 'pass' && !r.passed) return false;
    if (filterStatus === 'fail' && r.passed) return false;
    if (search && !r.studentName.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const avg = filtered.length ? Math.round(filtered.reduce((s, r) => s + r.percentage, 0) / filtered.length) : 0;
  const passCount = filtered.filter(r => r.passed).length;

  function exportCSV() {
    const rows = [['Nama', 'Ujian', 'Skor', 'Total', 'Persentase', 'Status', 'Waktu', 'Selesai']];
    for (const r of filtered) {
      const exam = exams.find(e => e.id === r.examId);
      rows.push([r.studentName, exam?.title || r.examId, String(r.score), String(r.totalPoints), `${r.percentage}%`, r.passed ? 'Lulus' : 'Tidak Lulus', formatTime(r.timeSpent), formatDate(r.submittedAt)]);
    }
    const csv = rows.map(r => r.map(c => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `hasil_ujian_${new Date().toLocaleDateString('id-ID')}.csv`; a.click();
  }

  return (
    <div style={{ display: 'flex' }}>
      <AdminSidebar />
      <main className="main-content" style={{ padding: '32px' }}>
        <div className="fade-in">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
            <div>
              <h1 style={{ fontSize: '24px', fontWeight: '800', margin: 0 }}>Hasil Ujian</h1>
              <p style={{ color: 'var(--text2)', marginTop: '4px', fontSize: '14px' }}>{filtered.length} hasil ditemukan</p>
            </div>
            <button onClick={exportCSV} className="btn btn-secondary"><span>⬇️</span> Export CSV</button>
          </div>

          {/* Summary */}
          {filtered.length > 0 && (
            <div className="grid-3" style={{ marginBottom: '20px' }}>
              <div className="stat-card">
                <div style={{ fontSize: '12px', color: 'var(--text2)', marginBottom: '6px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Rata-rata Skor</div>
                <div style={{ fontSize: '28px', fontWeight: '800', color: avg >= 70 ? 'var(--success)' : 'var(--danger)' }}>{avg}%</div>
              </div>
              <div className="stat-card">
                <div style={{ fontSize: '12px', color: 'var(--text2)', marginBottom: '6px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Lulus</div>
                <div style={{ fontSize: '28px', fontWeight: '800', color: 'var(--success)' }}>{passCount} <span style={{ fontSize: '14px', fontWeight: '400' }}>dari {filtered.length}</span></div>
              </div>
              <div className="stat-card">
                <div style={{ fontSize: '12px', color: 'var(--text2)', marginBottom: '6px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Tingkat Kelulusan</div>
                <div style={{ fontSize: '28px', fontWeight: '800', color: 'var(--accent)' }}>{filtered.length ? Math.round(passCount / filtered.length * 100) : 0}%</div>
              </div>
            </div>
          )}

          {/* Filters */}
          <div className="card" style={{ padding: '16px', marginBottom: '20px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <input className="input" style={{ flex: '1', minWidth: '180px' }} placeholder="🔍 Cari nama siswa..." value={search} onChange={e => setSearch(e.target.value)} />
            <select className="input" style={{ minWidth: '200px', width: 'auto' }} value={filterExam} onChange={e => setFilterExam(e.target.value)}>
              <option value="">Semua Ujian</option>
              {exams.map(e => <option key={e.id} value={e.id}>{e.title}</option>)}
            </select>
            <select className="input" style={{ minWidth: '140px', width: 'auto' }} value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
              <option value="">Semua Status</option>
              <option value="pass">Lulus</option>
              <option value="fail">Tidak Lulus</option>
            </select>
          </div>

          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            {filtered.length === 0 ? (
              <div style={{ padding: '60px', textAlign: 'center', color: 'var(--text2)' }}>
                <div style={{ fontSize: '36px', marginBottom: '12px' }}>📊</div>
                <div>Belum ada hasil ujian</div>
              </div>
            ) : (
              <table className="table">
                <thead>
                  <tr><th>Siswa</th><th>Ujian</th><th>Skor</th><th>Persentase</th><th>Durasi</th><th>Status</th><th>Selesai</th></tr>
                </thead>
                <tbody>
                  {filtered.map(r => {
                    const exam = exams.find(e => e.id === r.examId);
                    return (
                      <tr key={r.id}>
                        <td style={{ fontWeight: '600' }}>{r.studentName}</td>
                        <td style={{ color: 'var(--text2)', fontSize: '13px' }}>{exam?.title || '—'}</td>
                        <td style={{ fontWeight: '700' }}>{r.score}/{r.totalPoints}</td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <div className="progress-bar" style={{ width: '60px' }}>
                              <div className="progress-fill" style={{ width: `${r.percentage}%`, background: r.passed ? 'var(--success)' : 'var(--danger)' }} />
                            </div>
                            <span style={{ fontWeight: '700', color: r.passed ? 'var(--success)' : 'var(--danger)' }}>{r.percentage}%</span>
                          </div>
                        </td>
                        <td style={{ color: 'var(--text2)', fontSize: '13px' }}>{formatTime(r.timeSpent)}</td>
                        <td><span className={`badge ${r.passed ? 'badge-green' : 'badge-red'}`}>{r.passed ? 'Lulus' : 'Tidak Lulus'}</span></td>
                        <td style={{ color: 'var(--text2)', fontSize: '12px' }}>{formatDate(r.submittedAt)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

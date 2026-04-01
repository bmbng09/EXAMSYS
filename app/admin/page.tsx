'use client';
import { useEffect, useState } from 'react';
import AdminSidebar from '@/components/AdminSidebar';

interface Stats {
  students: number;
  exams: number;
  results: number;
  questions: number;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats>({ students: 0, exams: 0, results: 0, questions: 0 });
  const [recentResults, setRecentResults] = useState<any[]>([]);
  const [exams, setExams] = useState<any[]>([]);

  useEffect(() => {
    async function load() {
      const [studRes, examRes, resultRes, qRes] = await Promise.all([
        fetch('/api/students').then(r => r.json()),
        fetch('/api/exams').then(r => r.json()),
        fetch('/api/results').then(r => r.json()),
        fetch('/api/questions').then(r => r.json()),
      ]);
      setStats({ students: studRes.length, exams: examRes.length, results: resultRes.length, questions: qRes.length });
      setRecentResults(resultRes.slice(-5).reverse());
      setExams(examRes.slice(0, 5));
    }
    load();
  }, []);

  const statCards = [
    { label: 'Total Siswa', value: stats.students, icon: '👨‍🎓', color: 'var(--accent)' },
    { label: 'Total Ujian', value: stats.exams, icon: '📋', color: 'var(--accent2)' },
    { label: 'Total Soal', value: stats.questions, icon: '❓', color: 'var(--warning)' },
    { label: 'Pengerjaan', value: stats.results, icon: '📊', color: 'var(--success)' },
  ];

  return (
    <div style={{ display: 'flex' }}>
      <AdminSidebar />
      <main className="main-content" style={{ padding: '32px' }}>
        <div className="fade-in">
          <div style={{ marginBottom: '28px' }}>
            <h1 style={{ fontSize: '24px', fontWeight: '800', margin: 0 }}>Dashboard</h1>
            <p style={{ color: 'var(--text2)', marginTop: '4px', fontSize: '14px' }}>Selamat datang di panel admin ExamSys</p>
          </div>

          {/* Stat Cards */}
          <div className="grid-4" style={{ marginBottom: '28px' }}>
            {statCards.map(s => (
              <div key={s.label} className="stat-card">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <span style={{ fontSize: '24px' }}>{s.icon}</span>
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: s.color }} />
                </div>
                <div style={{ fontSize: '32px', fontWeight: '800', color: s.color }}>{s.value}</div>
                <div style={{ fontSize: '13px', color: 'var(--text2)', marginTop: '4px' }}>{s.label}</div>
              </div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            {/* Recent Results */}
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ padding: '20px 20px 12px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <h2 style={{ fontSize: '15px', fontWeight: '700', margin: 0 }}>Hasil Terbaru</h2>
                <a href="/admin/results" style={{ fontSize: '12px', color: 'var(--accent)', textDecoration: 'none' }}>Lihat semua →</a>
              </div>
              {recentResults.length === 0 ? (
                <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text2)', fontSize: '13px' }}>Belum ada hasil ujian</div>
              ) : (
                <table className="table">
                  <thead><tr><th>Siswa</th><th>Skor</th><th>Status</th></tr></thead>
                  <tbody>
                    {recentResults.map(r => (
                      <tr key={r.id}>
                        <td style={{ fontWeight: '600' }}>{r.studentName}</td>
                        <td style={{ color: 'var(--accent)', fontWeight: '700' }}>{r.percentage}%</td>
                        <td><span className={`badge ${r.passed ? 'badge-green' : 'badge-red'}`}>{r.passed ? 'Lulus' : 'Tidak Lulus'}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Exams List */}
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ padding: '20px 20px 12px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <h2 style={{ fontSize: '15px', fontWeight: '700', margin: 0 }}>Daftar Ujian</h2>
                <a href="/admin/exams" style={{ fontSize: '12px', color: 'var(--accent)', textDecoration: 'none' }}>Kelola →</a>
              </div>
              {exams.length === 0 ? (
                <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text2)', fontSize: '13px' }}>Belum ada ujian</div>
              ) : (
                <table className="table">
                  <thead><tr><th>Judul</th><th>Durasi</th><th>Status</th></tr></thead>
                  <tbody>
                    {exams.map(e => (
                      <tr key={e.id}>
                        <td>
                          <div style={{ fontWeight: '600', fontSize: '13px' }}>{e.title}</div>
                          <div style={{ fontSize: '11px', color: 'var(--text2)' }}>{e.subject}</div>
                        </td>
                        <td style={{ color: 'var(--text2)' }}>{e.duration} mnt</td>
                        <td><span className={`badge ${e.active ? 'badge-green' : 'badge-yellow'}`}>{e.active ? 'Aktif' : 'Nonaktif'}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="card" style={{ marginTop: '20px' }}>
            <h2 style={{ fontSize: '15px', fontWeight: '700', marginBottom: '16px' }}>Aksi Cepat</h2>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <a href="/admin/students" className="btn btn-secondary"><span>👨‍🎓</span> Tambah Siswa</a>
              <a href="/admin/exams" className="btn btn-secondary"><span>📋</span> Buat Ujian</a>
              <a href="/admin/questions" className="btn btn-secondary"><span>❓</span> Tambah Soal</a>
              <a href="/admin/results" className="btn btn-secondary"><span>📊</span> Lihat Hasil</a>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

'use client';
import { useEffect, useState } from 'react';
import AdminSidebar from '@/components/AdminSidebar';

interface Exam { id: string; title: string; subject: string; description: string; duration: number; startTime: string; endTime: string; shuffleQuestions: boolean; showResult: boolean; passingScore: number; active: boolean; allowedClasses: string[]; }

const emptyForm = { title: '', subject: '', description: '', duration: 60, startTime: '', endTime: '', shuffleQuestions: false, showResult: true, passingScore: 70, active: true, allowedClasses: '' };

export default function ExamsPage() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ ...emptyForm });
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [questionCounts, setQuestionCounts] = useState<Record<string, number>>({});

  async function load() {
    const [examData, qData] = await Promise.all([
      fetch('/api/exams').then(r => r.json()),
      fetch('/api/questions').then(r => r.json()),
    ]);
    setExams(examData);
    const counts: Record<string, number> = {};
    for (const q of qData) counts[q.examId] = (counts[q.examId] || 0) + 1;
    setQuestionCounts(counts);
  }

  useEffect(() => { load(); }, []);

  async function save() {
    setError('');
    const payload = { ...form, allowedClasses: form.allowedClasses.split(',').map((s: string) => s.trim()).filter(Boolean) };
    const method = editing ? 'PUT' : 'POST';
    const url = editing ? `/api/exams/${editing}` : '/api/exams';
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const data = await res.json();
    if (!res.ok) { setError(data.error); return; }
    setSuccess(editing ? 'Ujian diperbarui' : 'Ujian dibuat');
    setShowModal(false); setEditing(null); setForm({ ...emptyForm });
    load(); setTimeout(() => setSuccess(''), 3000);
  }

  async function del(id: string) {
    if (!confirm('Hapus ujian dan semua soalnya?')) return;
    await fetch(`/api/exams/${id}`, { method: 'DELETE' });
    load();
  }

  async function toggle(id: string, active: boolean) {
    await fetch(`/api/exams/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ active: !active }) });
    load();
  }

  function edit(e: Exam) {
    setForm({ ...e, allowedClasses: (e.allowedClasses || []).join(', '), startTime: e.startTime || '', endTime: e.endTime || '' });
    setEditing(e.id); setShowModal(true); setError('');
  }

  return (
    <div style={{ display: 'flex' }}>
      <AdminSidebar />
      <main className="main-content" style={{ padding: '32px' }}>
        <div className="fade-in">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
            <div>
              <h1 style={{ fontSize: '24px', fontWeight: '800', margin: 0 }}>Kelola Ujian</h1>
              <p style={{ color: 'var(--text2)', marginTop: '4px', fontSize: '14px' }}>{exams.length} ujian tersedia</p>
            </div>
            <button onClick={() => { setForm({ ...emptyForm }); setEditing(null); setError(''); setShowModal(true); }} className="btn btn-primary">
              <span>+</span> Buat Ujian
            </button>
          </div>

          {success && <div className="alert alert-success">{success}</div>}

          {exams.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '60px' }}>
              <div style={{ fontSize: '40px', marginBottom: '12px' }}>📋</div>
              <div style={{ fontWeight: '600', marginBottom: '8px' }}>Belum ada ujian</div>
              <div style={{ color: 'var(--text2)', fontSize: '14px', marginBottom: '20px' }}>Buat ujian baru untuk mulai mengelola soal</div>
              <button onClick={() => setShowModal(true)} className="btn btn-primary">+ Buat Ujian Pertama</button>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '16px' }}>
              {exams.map(e => (
                <div key={e.id} className="card" style={{ display: 'flex', alignItems: 'center', gap: '20px', padding: '20px' }}>
                  <div style={{ width: '48px', height: '48px', background: 'linear-gradient(135deg, var(--accent), var(--accent2))', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', flexShrink: 0 }}>📋</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
                      <span style={{ fontWeight: '700', fontSize: '15px' }}>{e.title}</span>
                      <span className={`badge ${e.active ? 'badge-green' : 'badge-yellow'}`}>{e.active ? 'Aktif' : 'Nonaktif'}</span>
                    </div>
                    <div style={{ color: 'var(--text2)', fontSize: '13px', display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                      <span>📚 {e.subject}</span>
                      <span>⏱ {e.duration} menit</span>
                      <span>❓ {questionCounts[e.id] || 0} soal</span>
                      <span>🎯 KKM: {e.passingScore}%</span>
                      {e.allowedClasses?.length > 0 && <span>🏫 {e.allowedClasses.join(', ')}</span>}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                    <a href={`/admin/questions?examId=${e.id}`} className="btn btn-secondary btn-sm">❓ Soal</a>
                    <button onClick={() => edit(e)} className="btn btn-secondary btn-sm">✏️ Edit</button>
                    <button onClick={() => toggle(e.id, e.active)} className="btn btn-secondary btn-sm">{e.active ? '🔒 Nonaktifkan' : '🔓 Aktifkan'}</button>
                    <button onClick={() => del(e.id)} className="btn btn-danger btn-sm">🗑️</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {showModal && (
          <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
            <div className="modal fade-in" style={{ maxWidth: '620px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
                <h2 style={{ fontSize: '18px', fontWeight: '700', margin: 0 }}>{editing ? 'Edit Ujian' : 'Buat Ujian Baru'}</h2>
                <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text2)', cursor: 'pointer', fontSize: '20px' }}>×</button>
              </div>
              {error && <div className="alert alert-error">{error}</div>}

              <div className="grid-2" style={{ marginBottom: '16px' }}>
                <div style={{ gridColumn: '1/-1' }}>
                  <label className="label">Judul Ujian *</label>
                  <input className="input" placeholder="Ujian Tengah Semester Matematika" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
                </div>
                <div>
                  <label className="label">Mata Pelajaran *</label>
                  <input className="input" placeholder="Matematika" value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} />
                </div>
                <div>
                  <label className="label">Durasi (menit)</label>
                  <input className="input" type="number" min="5" value={form.duration} onChange={e => setForm({ ...form, duration: Number(e.target.value) })} />
                </div>
                <div>
                  <label className="label">KKM / Passing Score (%)</label>
                  <input className="input" type="number" min="0" max="100" value={form.passingScore} onChange={e => setForm({ ...form, passingScore: Number(e.target.value) })} />
                </div>
                <div>
                  <label className="label">Kelas yang Diizinkan</label>
                  <input className="input" placeholder="X-IPA, X-IPS, XI-A (pisah koma)" value={form.allowedClasses} onChange={e => setForm({ ...form, allowedClasses: e.target.value })} />
                </div>
                <div>
                  <label className="label">Waktu Mulai (opsional)</label>
                  <input className="input" type="datetime-local" value={form.startTime} onChange={e => setForm({ ...form, startTime: e.target.value })} />
                </div>
                <div>
                  <label className="label">Waktu Selesai (opsional)</label>
                  <input className="input" type="datetime-local" value={form.endTime} onChange={e => setForm({ ...form, endTime: e.target.value })} />
                </div>
                <div style={{ gridColumn: '1/-1' }}>
                  <label className="label">Deskripsi</label>
                  <textarea className="input" placeholder="Deskripsi ujian..." value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '20px', marginBottom: '24px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '14px' }}>
                  <input type="checkbox" className="checkbox" checked={form.shuffleQuestions} onChange={e => setForm({ ...form, shuffleQuestions: e.target.checked })} />
                  Acak urutan soal
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '14px' }}>
                  <input type="checkbox" className="checkbox" checked={form.showResult} onChange={e => setForm({ ...form, showResult: e.target.checked })} />
                  Tampilkan hasil ke siswa
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '14px' }}>
                  <input type="checkbox" className="checkbox" checked={form.active} onChange={e => setForm({ ...form, active: e.target.checked })} />
                  Aktif
                </label>
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button onClick={() => setShowModal(false)} className="btn btn-secondary">Batal</button>
                <button onClick={save} className="btn btn-primary">{editing ? 'Perbarui Ujian' : 'Buat Ujian'}</button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

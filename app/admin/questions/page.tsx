'use client';
import { useEffect, useState, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import AdminSidebar from '@/components/AdminSidebar';

interface Question { id: string; examId: string; text: string; type: string; options: string[]; correctAnswer: string; points: number; order: number; }
interface Exam { id: string; title: string; subject: string; }

const emptyForm = { examId: '', text: '', type: 'multiple_choice', optionA: '', optionB: '', optionC: '', optionD: '', correctAnswer: '', points: 10 };

function QuestionsContent() {
  const searchParams = useSearchParams();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [selectedExam, setSelectedExam] = useState(searchParams.get('examId') || '');
  const [showModal, setShowModal] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [form, setForm] = useState({ ...emptyForm, examId: searchParams.get('examId') || '' });
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);

  async function load() {
    const [qData, eData] = await Promise.all([
      fetch('/api/questions' + (selectedExam ? `?examId=${selectedExam}` : '')).then(r => r.json()),
      fetch('/api/exams').then(r => r.json()),
    ]);
    setQuestions(qData.sort((a: Question, b: Question) => a.order - b.order));
    setExams(eData);
  }

  useEffect(() => { load(); }, [selectedExam]);

  async function save() {
    setError('');
    const options = form.type === 'true_false'
      ? ['Benar', 'Salah']
      : [form.optionA, form.optionB, form.optionC, form.optionD].filter(Boolean);
    const payload = { examId: form.examId, text: form.text, type: form.type, options, correctAnswer: form.correctAnswer, points: form.points };
    const method = editing ? 'PUT' : 'POST';
    const url = editing ? `/api/questions/${editing}` : '/api/questions';
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const data = await res.json();
    if (!res.ok) { setError(data.error); return; }
    setSuccess(editing ? 'Soal diperbarui' : 'Soal ditambahkan');
    setShowModal(false); setEditing(null); setForm({ ...emptyForm, examId: form.examId });
    load(); setTimeout(() => setSuccess(''), 3000);
  }

  async function del(id: string) {
    if (!confirm('Hapus soal ini?')) return;
    await fetch(`/api/questions/${id}`, { method: 'DELETE' });
    load();
  }

  function edit(q: Question) {
    setForm({
      examId: q.examId, text: q.text, type: q.type, points: q.points, correctAnswer: String(q.correctAnswer),
      optionA: q.options?.[0] || '', optionB: q.options?.[1] || '', optionC: q.options?.[2] || '', optionD: q.options?.[3] || '',
    });
    setEditing(q.id); setShowModal(true); setError('');
  }

  async function importFile() {
    const file = fileRef.current?.files?.[0];
    const examId = form.examId || selectedExam;
    if (!file) { setError('Pilih file terlebih dahulu'); return; }
    if (!examId) { setError('Pilih ujian terlebih dahulu'); return; }
    setLoading(true); setError('');
    const fd = new FormData();
    fd.append('file', file); fd.append('type', 'questions'); fd.append('examId', examId);
    const res = await fetch('/api/import', { method: 'POST', body: fd });
    const data = await res.json();
    setLoading(false);
    if (data.errors?.length) setError(`${data.created} berhasil. Error: ${data.errors.slice(0, 2).join(', ')}`);
    else setSuccess(`${data.created} soal berhasil diimpor`);
    setShowImport(false); load();
    setTimeout(() => setSuccess(''), 4000);
  }

  function downloadTemplate() {
    const csv = 'type,text,option_a,option_b,option_c,option_d,correct_answer,points\nmultiple_choice,Berapakah 5 x 8?,35,40,45,50,40,10\ntrue_false,Bumi berbentuk bulat,,,,,Benar,10\nmultiple_choice,Ibu kota Indonesia?,Jakarta,Surabaya,Bandung,Medan,Jakarta,10';
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = 'template_soal.csv'; a.click();
  }

  const typeLabel: Record<string, string> = { multiple_choice: 'Pilihan Ganda', true_false: 'Benar/Salah', essay: 'Uraian' };
  const currentExam = exams.find(e => e.id === selectedExam);

  return (
    <div style={{ display: 'flex' }}>
      <AdminSidebar />
      <main className="main-content" style={{ padding: '32px' }}>
        <div className="fade-in">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
            <div>
              <h1 style={{ fontSize: '24px', fontWeight: '800', margin: 0 }}>Bank Soal</h1>
              {currentExam && <p style={{ color: 'var(--text2)', marginTop: '4px', fontSize: '14px' }}>📋 {currentExam.title} · {questions.length} soal</p>}
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={() => setShowImport(true)} className="btn btn-secondary"><span>📤</span> Import CSV/Excel</button>
              <button onClick={() => { setForm({ ...emptyForm, examId: selectedExam }); setEditing(null); setError(''); setShowModal(true); }} className="btn btn-primary"><span>+</span> Tambah Soal</button>
            </div>
          </div>

          {success && <div className="alert alert-success">{success}</div>}

          {/* Filter */}
          <div className="card" style={{ marginBottom: '20px', padding: '16px' }}>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <label className="label" style={{ marginBottom: 0, whiteSpace: 'nowrap' }}>Filter Ujian:</label>
              <select className="input" style={{ maxWidth: '360px' }} value={selectedExam} onChange={e => setSelectedExam(e.target.value)}>
                <option value="">Semua Ujian</option>
                {exams.map(e => <option key={e.id} value={e.id}>{e.title}</option>)}
              </select>
            </div>
          </div>

          {questions.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '60px' }}>
              <div style={{ fontSize: '40px', marginBottom: '12px' }}>❓</div>
              <div style={{ fontWeight: '600', marginBottom: '8px' }}>Belum ada soal</div>
              <div style={{ color: 'var(--text2)', fontSize: '14px', marginBottom: '20px' }}>Tambah soal manual atau import dari CSV/Excel</div>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '12px' }}>
              {questions.map((q, idx) => (
                <div key={q.id} className="card" style={{ padding: '16px 20px' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                    <div style={{ width: '28px', height: '28px', background: 'var(--bg3)', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: '700', color: 'var(--text2)', flexShrink: 0 }}>{idx + 1}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: '600', marginBottom: '8px', lineHeight: '1.5' }}>{q.text}</div>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '8px' }}>
                        <span className="badge badge-blue">{typeLabel[q.type] || q.type}</span>
                        <span className="badge badge-purple">{q.points} poin</span>
                        {q.type !== 'essay' && <span className="badge badge-green">✓ {q.correctAnswer}</span>}
                      </div>
                      {q.options?.length > 0 && (
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          {q.options.map((opt, i) => (
                            <span key={i} style={{ fontSize: '12px', padding: '3px 10px', borderRadius: '6px', background: String(q.correctAnswer) === opt ? 'rgba(34,197,94,0.1)' : 'var(--bg3)', color: String(q.correctAnswer) === opt ? 'var(--success)' : 'var(--text2)', border: String(q.correctAnswer) === opt ? '1px solid rgba(34,197,94,0.3)' : '1px solid var(--border)' }}>
                              {String.fromCharCode(65 + i)}. {opt}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                      <button onClick={() => edit(q)} className="btn btn-secondary btn-xs">✏️ Edit</button>
                      <button onClick={() => del(q.id)} className="btn btn-danger btn-xs">🗑️</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Add/Edit Modal */}
        {showModal && (
          <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
            <div className="modal fade-in" style={{ maxWidth: '620px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
                <h2 style={{ fontSize: '18px', fontWeight: '700', margin: 0 }}>{editing ? 'Edit Soal' : 'Tambah Soal Baru'}</h2>
                <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text2)', cursor: 'pointer', fontSize: '20px' }}>×</button>
              </div>
              {error && <div className="alert alert-error">{error}</div>}
              <div style={{ marginBottom: '16px' }}>
                <label className="label">Ujian *</label>
                <select className="input" value={form.examId} onChange={e => setForm({ ...form, examId: e.target.value })}>
                  <option value="">— Pilih Ujian —</option>
                  {exams.map(e => <option key={e.id} value={e.id}>{e.title}</option>)}
                </select>
              </div>
              <div style={{ marginBottom: '16px' }}>
                <label className="label">Jenis Soal</label>
                <select className="input" value={form.type} onChange={e => setForm({ ...form, type: e.target.value, correctAnswer: '' })}>
                  <option value="multiple_choice">Pilihan Ganda</option>
                  <option value="true_false">Benar / Salah</option>
                </select>
              </div>
              <div style={{ marginBottom: '16px' }}>
                <label className="label">Teks Soal *</label>
                <textarea className="input" placeholder="Tulis pertanyaan di sini..." value={form.text} onChange={e => setForm({ ...form, text: e.target.value })} style={{ minHeight: '100px' }} />
              </div>
              {form.type === 'multiple_choice' && (
                <div className="grid-2" style={{ marginBottom: '16px' }}>
                  {['A', 'B', 'C', 'D'].map((l, i) => {
                    const key = `option${l}` as keyof typeof form;
                    return (
                      <div key={l}>
                        <label className="label">Opsi {l}</label>
                        <input className="input" placeholder={`Pilihan ${l}`} value={form[key] as string} onChange={e => setForm({ ...form, [key]: e.target.value })} />
                      </div>
                    );
                  })}
                </div>
              )}
              <div className="grid-2" style={{ marginBottom: '24px' }}>
                <div>
                  <label className="label">Jawaban Benar *</label>
                  {form.type === 'true_false' ? (
                    <select className="input" value={form.correctAnswer} onChange={e => setForm({ ...form, correctAnswer: e.target.value })}>
                      <option value="">— Pilih —</option>
                      <option>Benar</option>
                      <option>Salah</option>
                    </select>
                  ) : (
                    <select className="input" value={form.correctAnswer} onChange={e => setForm({ ...form, correctAnswer: e.target.value })}>
                      <option value="">— Pilih Jawaban —</option>
                      {[form.optionA, form.optionB, form.optionC, form.optionD].filter(Boolean).map((opt, i) => (
                        <option key={i} value={opt}>{String.fromCharCode(65 + i)}. {opt}</option>
                      ))}
                    </select>
                  )}
                </div>
                <div>
                  <label className="label">Poin</label>
                  <input className="input" type="number" min="1" value={form.points} onChange={e => setForm({ ...form, points: Number(e.target.value) })} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button onClick={() => setShowModal(false)} className="btn btn-secondary">Batal</button>
                <button onClick={save} className="btn btn-primary">{editing ? 'Perbarui' : 'Simpan Soal'}</button>
              </div>
            </div>
          </div>
        )}

        {/* Import Modal */}
        {showImport && (
          <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowImport(false)}>
            <div className="modal fade-in">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
                <h2 style={{ fontSize: '18px', fontWeight: '700', margin: 0 }}>Import Soal dari CSV/Excel</h2>
                <button onClick={() => setShowImport(false)} style={{ background: 'none', border: 'none', color: 'var(--text2)', cursor: 'pointer', fontSize: '20px' }}>×</button>
              </div>
              <div className="alert alert-info">
                <strong>Format kolom:</strong> type, text, option_a, option_b, option_c, option_d, correct_answer, points<br />
                <strong>type:</strong> multiple_choice atau true_false
              </div>
              {error && <div className="alert alert-error">{error}</div>}
              <div style={{ marginBottom: '16px' }}>
                <label className="label">Target Ujian *</label>
                <select className="input" value={form.examId || selectedExam} onChange={e => setForm({ ...form, examId: e.target.value })}>
                  <option value="">— Pilih Ujian —</option>
                  {exams.map(e => <option key={e.id} value={e.id}>{e.title}</option>)}
                </select>
              </div>
              <button onClick={downloadTemplate} className="btn btn-secondary" style={{ marginBottom: '16px' }}>
                <span>⬇️</span> Download Template CSV
              </button>
              <div>
                <label className="label">Pilih File (CSV atau Excel)</label>
                <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls" className="input" style={{ paddingTop: '8px' }} />
              </div>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button onClick={() => setShowImport(false)} className="btn btn-secondary">Batal</button>
                <button onClick={importFile} className="btn btn-primary" disabled={loading}>{loading ? 'Mengimpor...' : '📤 Import Sekarang'}</button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function QuestionsPage() {
  return <Suspense fallback={<div style={{ padding: 40, color: 'var(--text2)' }}>Memuat...</div>}><QuestionsContent /></Suspense>;
}

'use client';
import { useEffect, useState, useRef } from 'react';
import AdminSidebar from '@/components/AdminSidebar';

interface Student { id: string; username: string; name: string; class: string; email: string; active: boolean; createdAt: string; }

const emptyForm = { username: '', password: '', name: '', class: '', email: '', active: true };

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [form, setForm] = useState({ ...emptyForm });
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function load() {
    const data = await fetch('/api/students').then(r => r.json());
    setStudents(data);
  }

  useEffect(() => { load(); }, []);

  async function save() {
    setError(''); setLoading(true);
    const method = editing ? 'PUT' : 'POST';
    const url = editing ? `/api/students/${editing}` : '/api/students';
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
    const data = await res.json();
    if (!res.ok) { setError(data.error); setLoading(false); return; }
    setSuccess(editing ? 'Siswa diperbarui' : 'Siswa ditambahkan');
    setShowModal(false); setEditing(null); setForm({ ...emptyForm });
    load(); setLoading(false);
    setTimeout(() => setSuccess(''), 3000);
  }

  async function toggleActive(id: string, active: boolean) {
    await fetch(`/api/students/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ active: !active }) });
    load();
  }

  async function del(id: string) {
    if (!confirm('Hapus siswa ini?')) return;
    await fetch(`/api/students/${id}`, { method: 'DELETE' });
    load();
  }

  function edit(s: Student) {
    setForm({ username: s.username, password: '', name: s.name, class: s.class, email: s.email, active: s.active });
    setEditing(s.id); setShowModal(true); setError('');
  }

  async function importFile() {
    const file = fileRef.current?.files?.[0];
    if (!file) { setError('Pilih file terlebih dahulu'); return; }
    setLoading(true); setError('');
    const fd = new FormData();
    fd.append('file', file); fd.append('type', 'students');
    const res = await fetch('/api/import', { method: 'POST', body: fd });
    const data = await res.json();
    setLoading(false);
    if (data.errors?.length) setError(`${data.created} berhasil. Error: ${data.errors.join(', ')}`);
    else setSuccess(`${data.created} siswa berhasil diimpor`);
    setShowImport(false);
    load();
    setTimeout(() => setSuccess(''), 4000);
  }

  function downloadTemplate() {
    const csv = 'username,password,name,class,email\nbudi,pass123,Budi Santoso,X-IPA,budi@school.ac.id\nsari,pass123,Sari Dewi,X-IPS,sari@school.ac.id';
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = 'template_siswa.csv'; a.click();
  }

  const filtered = students.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.username.toLowerCase().includes(search.toLowerCase()) ||
    s.class.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ display: 'flex' }}>
      <AdminSidebar />
      <main className="main-content" style={{ padding: '32px' }}>
        <div className="fade-in">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
            <div>
              <h1 style={{ fontSize: '24px', fontWeight: '800', margin: 0 }}>Data Siswa</h1>
              <p style={{ color: 'var(--text2)', marginTop: '4px', fontSize: '14px' }}>{students.length} siswa terdaftar</p>
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={() => setShowImport(true)} className="btn btn-secondary">
                <span>📤</span> Import CSV/Excel
              </button>
              <button onClick={() => { setForm({ ...emptyForm }); setEditing(null); setError(''); setShowModal(true); }} className="btn btn-primary">
                <span>+</span> Tambah Siswa
              </button>
            </div>
          </div>

          {success && <div className="alert alert-success">{success}</div>}
          {error && <div className="alert alert-error">{error}</div>}

          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
              <input className="input" style={{ maxWidth: '300px' }} placeholder="🔍 Cari nama, username, kelas..." value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            {filtered.length === 0 ? (
              <div style={{ padding: '48px', textAlign: 'center', color: 'var(--text2)' }}>
                <div style={{ fontSize: '32px', marginBottom: '8px' }}>👨‍🎓</div>
                <div>Belum ada siswa. Tambah manual atau import CSV.</div>
              </div>
            ) : (
              <table className="table">
                <thead>
                  <tr><th>Nama</th><th>Username</th><th>Kelas</th><th>Email</th><th>Status</th><th>Aksi</th></tr>
                </thead>
                <tbody>
                  {filtered.map(s => (
                    <tr key={s.id}>
                      <td style={{ fontWeight: '600' }}>{s.name}</td>
                      <td><code style={{ background: 'var(--bg3)', padding: '2px 8px', borderRadius: '4px', fontSize: '12px' }}>{s.username}</code></td>
                      <td>{s.class || '—'}</td>
                      <td style={{ color: 'var(--text2)', fontSize: '13px' }}>{s.email || '—'}</td>
                      <td>
                        <button onClick={() => toggleActive(s.id, s.active)} className={`badge ${s.active ? 'badge-green' : 'badge-red'}`} style={{ cursor: 'pointer', border: 'none' }}>
                          {s.active ? 'Aktif' : 'Nonaktif'}
                        </button>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button onClick={() => edit(s)} className="btn btn-secondary btn-xs">✏️ Edit</button>
                          <button onClick={() => del(s.id)} className="btn btn-danger btn-xs">🗑️</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Add/Edit Modal */}
        {showModal && (
          <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
            <div className="modal fade-in">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
                <h2 style={{ fontSize: '18px', fontWeight: '700', margin: 0 }}>{editing ? 'Edit Siswa' : 'Tambah Siswa Baru'}</h2>
                <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text2)', cursor: 'pointer', fontSize: '20px' }}>×</button>
              </div>
              {error && <div className="alert alert-error">{error}</div>}
              <div className="grid-2">
                <div>
                  <label className="label">Nama Lengkap *</label>
                  <input className="input" placeholder="Budi Santoso" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
                </div>
                <div>
                  <label className="label">Kelas</label>
                  <input className="input" placeholder="X-IPA" value={form.class} onChange={e => setForm({ ...form, class: e.target.value })} />
                </div>
                <div>
                  <label className="label">Username *</label>
                  <input className="input" placeholder="budi_santoso" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} disabled={!!editing} />
                </div>
                <div>
                  <label className="label">Password {editing ? '(kosongkan jika tidak ubah)' : '*'}</label>
                  <input className="input" type="password" placeholder="••••••••" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
                </div>
              </div>
              <div style={{ marginTop: '16px' }}>
                <label className="label">Email</label>
                <input className="input" type="email" placeholder="budi@school.ac.id" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '16px' }}>
                <input type="checkbox" className="checkbox" id="active" checked={form.active} onChange={e => setForm({ ...form, active: e.target.checked })} />
                <label htmlFor="active" style={{ fontSize: '14px', cursor: 'pointer' }}>Akun aktif</label>
              </div>
              <div style={{ display: 'flex', gap: '10px', marginTop: '24px', justifyContent: 'flex-end' }}>
                <button onClick={() => setShowModal(false)} className="btn btn-secondary">Batal</button>
                <button onClick={save} className="btn btn-primary" disabled={loading}>{loading ? 'Menyimpan...' : (editing ? 'Perbarui' : 'Tambah Siswa')}</button>
              </div>
            </div>
          </div>
        )}

        {/* Import Modal */}
        {showImport && (
          <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowImport(false)}>
            <div className="modal fade-in">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
                <h2 style={{ fontSize: '18px', fontWeight: '700', margin: 0 }}>Import Siswa dari CSV/Excel</h2>
                <button onClick={() => setShowImport(false)} style={{ background: 'none', border: 'none', color: 'var(--text2)', cursor: 'pointer', fontSize: '20px' }}>×</button>
              </div>
              <div className="alert alert-info">
                <strong>Format kolom yang diperlukan:</strong><br />
                username, password, name, class, email
              </div>
              {error && <div className="alert alert-error">{error}</div>}
              <div style={{ marginBottom: '16px' }}>
                <button onClick={downloadTemplate} className="btn btn-secondary" style={{ marginBottom: '16px' }}>
                  <span>⬇️</span> Download Template CSV
                </button>
                <label className="label">Pilih File (CSV atau Excel)</label>
                <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls" className="input" style={{ paddingTop: '8px' }} />
              </div>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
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

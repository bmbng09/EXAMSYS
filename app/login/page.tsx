'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const router = useRouter();
  const [role, setRole] = useState<'admin' | 'student'>('student');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, role }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error); setLoading(false); return; }
      document.cookie = `token=${data.token}; path=/; max-age=28800`;
      document.cookie = `role=${data.role}; path=/; max-age=28800`;
      document.cookie = `userName=${encodeURIComponent(data.name)}; path=/; max-age=28800`;
      if (data.studentId) document.cookie = `studentId=${data.studentId}; path=/; max-age=28800`;
      router.push(data.role === 'admin' ? '/admin' : '/student');
    } catch {
      setError('Terjadi kesalahan, coba lagi');
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', position: 'relative', overflow: 'hidden' }}>
      {/* Background decoration */}
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
        <div style={{ position: 'absolute', top: '-200px', left: '-200px', width: '600px', height: '600px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(79,142,247,0.08) 0%, transparent 70%)' }} />
        <div style={{ position: 'absolute', bottom: '-200px', right: '-200px', width: '600px', height: '600px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(124,92,252,0.08) 0%, transparent 70%)' }} />
        <svg style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0.03 }} xmlns="http://www.w3.org/2000/svg">
          <defs><pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M 40 0 L 0 0 0 40" fill="none" stroke="white" strokeWidth="1"/></pattern></defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
        </svg>
      </div>

      <div style={{ width: '100%', maxWidth: '440px', position: 'relative', zIndex: 1 }} className="fade-in">
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: '36px' }}>
          <div style={{ width: '56px', height: '56px', background: 'linear-gradient(135deg, var(--accent), var(--accent2))', borderRadius: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', fontSize: '24px' }}>
            📝
          </div>
          <h1 className="font-display" style={{ fontSize: '32px', fontWeight: '700', color: 'var(--text)', margin: 0 }}>ExamSys</h1>
          <p style={{ color: 'var(--text2)', marginTop: '6px', fontSize: '14px' }}>Platform Ujian Online Sekolah</p>
        </div>

        <div className="card" style={{ padding: '32px' }}>
          {/* Role Toggle */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '28px', background: 'var(--bg)', borderRadius: '10px', padding: '4px' }}>
            {(['student', 'admin'] as const).map(r => (
              <button key={r} onClick={() => setRole(r)} style={{ padding: '10px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: '600', fontSize: '13px', fontFamily: 'Plus Jakarta Sans, sans-serif', transition: 'all 0.2s', background: role === r ? 'var(--card)' : 'transparent', color: role === r ? 'var(--text)' : 'var(--text2)', boxShadow: role === r ? '0 1px 4px rgba(0,0,0,0.3)' : 'none' }}>
                {r === 'student' ? '👨‍🎓 Siswa' : '👤 Admin'}
              </button>
            ))}
          </div>

          <form onSubmit={handleLogin}>
            {error && <div className="alert alert-error">{error}</div>}
            <div style={{ marginBottom: '16px' }}>
              <label className="label">Username</label>
              <input className="input" type="text" placeholder={role === 'admin' ? 'admin' : 'username siswa'} value={username} onChange={e => setUsername(e.target.value)} required autoFocus />
            </div>
            <div style={{ marginBottom: '24px' }}>
              <label className="label">Password</label>
              <input className="input" type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '12px', fontSize: '15px' }} disabled={loading}>
              {loading ? <><span className="pulse">●</span> Masuk...</> : '→ Masuk'}
            </button>
          </form>

          {role === 'admin' && (
            <div className="alert alert-info" style={{ marginTop: '16px', marginBottom: 0 }}>
              Default: <strong>admin</strong> / <strong>admin123</strong>
            </div>
          )}
        </div>

        <p style={{ textAlign: 'center', color: 'var(--text2)', fontSize: '12px', marginTop: '20px' }}>
          © 2024 ExamSys · Sistem Ujian Online
        </p>
      </div>
    </div>
  );
}

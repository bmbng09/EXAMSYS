'use client';
import { usePathname, useRouter } from 'next/navigation';

const links = [
  { href: '/admin', label: 'Dashboard', icon: '⊞' },
  { href: '/admin/exams', label: 'Kelola Ujian', icon: '📋' },
  { href: '/admin/questions', label: 'Bank Soal', icon: '❓' },
  { href: '/admin/students', label: 'Data Siswa', icon: '👨‍🎓' },
  { href: '/admin/results', label: 'Hasil Ujian', icon: '📊' },
];

export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();

  function logout() {
    document.cookie = 'token=; path=/; max-age=0';
    document.cookie = 'role=; path=/; max-age=0';
    document.cookie = 'userName=; path=/; max-age=0';
    router.push('/login');
  }

  return (
    <div className="sidebar">
      <div style={{ padding: '20px 16px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
          <div style={{ width: '36px', height: '36px', background: 'linear-gradient(135deg, var(--accent), var(--accent2))', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', flexShrink: 0 }}>📝</div>
          <div>
            <div style={{ fontWeight: '800', fontSize: '15px', color: 'var(--text)' }}>ExamSys</div>
            <div style={{ fontSize: '10px', color: 'var(--text2)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Admin Panel</div>
          </div>
        </div>
      </div>
      <hr className="divider" style={{ margin: '0 16px 8px' }} />
      <nav style={{ flex: 1 }}>
        {links.map(l => (
          <a key={l.href} href={l.href} className={`sidebar-link ${pathname === l.href ? 'active' : ''}`}>
            <span style={{ fontSize: '16px', width: '20px', textAlign: 'center' }}>{l.icon}</span>
            {l.label}
          </a>
        ))}
      </nav>
      <div style={{ padding: '16px' }}>
        <button onClick={logout} className="btn btn-secondary" style={{ width: '100%', justifyContent: 'center' }}>
          <span>↩</span> Keluar
        </button>
      </div>
    </div>
  );
}

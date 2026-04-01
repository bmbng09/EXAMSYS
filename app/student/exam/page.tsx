'use client';
import { useEffect, useState, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

interface Question { id: string; text: string; type: string; options: string[]; points: number; order: number; }
interface Exam { id: string; title: string; subject: string; duration: number; passingScore: number; shuffleQuestions: boolean; showResult: boolean; description: string; }

function getCookie(name: string) {
  return document.cookie.split(';').find(c => c.trim().startsWith(name + '='))?.split('=')[1] || '';
}

function ExamContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const examId = searchParams.get('id') || '';

  const [exam, setExam] = useState<Exam | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [current, setCurrent] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [startedAt] = useState(new Date().toISOString());
  const [phase, setPhase] = useState<'loading' | 'intro' | 'exam' | 'submitting' | 'result'>('loading');
  const [result, setResult] = useState<any>(null);
  const [confirmSubmit, setConfirmSubmit] = useState(false);

  useEffect(() => {
    async function load() {
      const [eData, qData] = await Promise.all([
        fetch(`/api/exams/${examId}`).then(r => r.json()),
        fetch(`/api/questions?examId=${examId}`).then(r => r.json()),
      ]);
      if (eData.error) { router.push('/student'); return; }
      setExam(eData);
      const qs = eData.shuffleQuestions ? [...qData].sort(() => Math.random() - 0.5) : qData.sort((a: Question, b: Question) => a.order - b.order);
      setQuestions(qs);
      setTimeLeft(eData.duration * 60);
      setPhase('intro');
    }
    load();
  }, [examId]);

  const submit = useCallback(async (auto = false) => {
    const studentId = getCookie('studentId');
    setPhase('submitting');
    setConfirmSubmit(false);
    const res = await fetch('/api/results', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ examId, studentId, answers, startedAt }),
    });
    const data = await res.json();
    if (res.ok) { setResult(data); setPhase('result'); }
    else { alert(data.error || 'Gagal mengumpulkan ujian'); setPhase('exam'); }
  }, [answers, examId, startedAt]);

  useEffect(() => {
    if (phase !== 'exam') return;
    const interval = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) { submit(true); return 0; }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [phase, submit]);

  function formatTime(s: number) {
    const m = Math.floor(s / 60), sec = s % 60;
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  }

  const q = questions[current];
  const answered = Object.keys(answers).length;
  const progress = questions.length ? (answered / questions.length) * 100 : 0;
  const timeWarning = timeLeft < 300;

  if (phase === 'loading') return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)' }}>
      <div style={{ textAlign: 'center', color: 'var(--text2)' }}><div style={{ fontSize: '32px', marginBottom: '12px' }} className="pulse">⏳</div>Memuat ujian...</div>
    </div>
  );

  if (phase === 'intro' && exam) return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
      <div style={{ maxWidth: '560px', width: '100%' }} className="fade-in">
        <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
          <div style={{ width: '64px', height: '64px', background: 'linear-gradient(135deg, var(--accent), var(--accent2))', borderRadius: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px', margin: '0 auto 20px' }}>📝</div>
          <h1 className="font-display" style={{ fontSize: '24px', marginBottom: '8px' }}>{exam.title}</h1>
          <p style={{ color: 'var(--text2)', marginBottom: '28px', fontSize: '14px' }}>{exam.description || exam.subject}</p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '28px' }}>
            {[
              { icon: '❓', label: 'Jumlah Soal', val: `${questions.length} soal` },
              { icon: '⏱', label: 'Durasi', val: `${exam.duration} menit` },
              { icon: '🎯', label: 'KKM', val: `${exam.passingScore}%` },
              { icon: '📊', label: 'Hasil', val: exam.showResult ? 'Ditampilkan' : 'Tidak ditampilkan' },
            ].map(s => (
              <div key={s.label} style={{ background: 'var(--bg3)', borderRadius: '10px', padding: '14px', textAlign: 'left' }}>
                <div style={{ fontSize: '20px', marginBottom: '6px' }}>{s.icon}</div>
                <div style={{ fontSize: '12px', color: 'var(--text2)', marginBottom: '2px' }}>{s.label}</div>
                <div style={{ fontWeight: '700', fontSize: '14px' }}>{s.val}</div>
              </div>
            ))}
          </div>
          <div className="alert alert-info" style={{ textAlign: 'left', marginBottom: '24px' }}>
            <strong>Perhatian:</strong> Ujian hanya bisa dikerjakan <strong>sekali</strong>. Pastikan koneksi internet stabil. Timer akan berjalan begitu kamu memulai.
          </div>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
            <button onClick={() => router.push('/student')} className="btn btn-secondary">← Kembali</button>
            <button onClick={() => setPhase('exam')} className="btn btn-primary" style={{ padding: '12px 32px' }}>Mulai Ujian →</button>
          </div>
        </div>
      </div>
    </div>
  );

  if (phase === 'submitting') return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)' }}>
      <div style={{ textAlign: 'center' }}><div style={{ fontSize: '40px', marginBottom: '16px' }} className="pulse">📤</div><div style={{ fontWeight: '600' }}>Mengumpulkan jawaban...</div></div>
    </div>
  );

  if (phase === 'result' && result && exam) return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
      <div style={{ maxWidth: '480px', width: '100%' }} className="fade-in">
        <div className="card" style={{ textAlign: 'center', padding: '44px' }}>
          <div style={{ fontSize: '56px', marginBottom: '16px' }}>{result.passed ? '🎉' : '😔'}</div>
          <h1 className="font-display" style={{ fontSize: '26px', marginBottom: '8px', color: result.passed ? 'var(--success)' : 'var(--danger)' }}>
            {result.passed ? 'Selamat! Kamu Lulus!' : 'Belum Lulus'}
          </h1>
          <p style={{ color: 'var(--text2)', marginBottom: '28px', fontSize: '14px' }}>{exam.title}</p>

          {exam.showResult ? (
            <>
              <div style={{ fontSize: '72px', fontWeight: '900', color: result.passed ? 'var(--success)' : 'var(--danger)', lineHeight: 1 }}>{result.percentage}</div>
              <div style={{ fontSize: '18px', color: 'var(--text2)', marginBottom: '24px' }}>%</div>
              <div className="grid-2" style={{ marginBottom: '28px' }}>
                <div style={{ background: 'var(--bg3)', borderRadius: '10px', padding: '14px' }}>
                  <div style={{ fontSize: '11px', color: 'var(--text2)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Skor</div>
                  <div style={{ fontWeight: '800', fontSize: '18px' }}>{result.score}/{result.totalPoints}</div>
                </div>
                <div style={{ background: 'var(--bg3)', borderRadius: '10px', padding: '14px' }}>
                  <div style={{ fontSize: '11px', color: 'var(--text2)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>KKM</div>
                  <div style={{ fontWeight: '800', fontSize: '18px' }}>{exam.passingScore}%</div>
                </div>
              </div>
            </>
          ) : (
            <div className="alert alert-info" style={{ marginBottom: '24px' }}>Hasil ujian akan diinformasikan oleh guru</div>
          )}
          <button onClick={() => router.push('/student')} className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '14px' }}>
            ← Kembali ke Dashboard
          </button>
        </div>
      </div>
    </div>
  );

  if (phase !== 'exam' || !q) return null;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      {/* Top Bar */}
      <header style={{ background: 'var(--bg2)', borderBottom: '1px solid var(--border)', padding: '0 24px', height: '56px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, zIndex: 30 }}>
        <div style={{ fontWeight: '700', fontSize: '14px' }}>{exam?.title}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ fontSize: '13px', color: 'var(--text2)' }}>{answered}/{questions.length} dijawab</div>
          <div style={{ fontFamily: 'monospace', fontSize: '18px', fontWeight: '800', color: timeWarning ? 'var(--danger)' : 'var(--text)', background: timeWarning ? 'rgba(239,68,68,0.1)' : 'var(--bg3)', padding: '6px 14px', borderRadius: '8px', border: `1px solid ${timeWarning ? 'rgba(239,68,68,0.3)' : 'var(--border)'}` }}>
            {timeWarning && '⚠ '}{formatTime(timeLeft)}
          </div>
        </div>
      </header>

      {/* Progress */}
      <div className="progress-bar" style={{ borderRadius: 0, height: '3px' }}>
        <div className="progress-fill" style={{ width: `${progress}%` }} />
      </div>

      <div style={{ maxWidth: '760px', margin: '0 auto', padding: '32px 24px' }}>
        <div style={{ display: 'flex', gap: '24px' }}>
          {/* Question */}
          <div style={{ flex: 1 }} className="fade-in" key={current}>
            <div style={{ color: 'var(--text2)', fontSize: '12px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '12px' }}>
              Soal {current + 1} dari {questions.length} · {q.points} poin
            </div>
            <div style={{ fontSize: '17px', fontWeight: '600', lineHeight: '1.6', marginBottom: '24px', color: 'var(--text)' }}>{q.text}</div>

            {q.options?.map((opt, i) => (
              <div key={i} className={`answer-option ${answers[q.id] === opt ? 'selected' : ''}`} onClick={() => setAnswers({ ...answers, [q.id]: opt })}>
                <div style={{ width: '28px', height: '28px', borderRadius: '50%', border: `2px solid ${answers[q.id] === opt ? 'var(--accent)' : 'var(--border)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: '700', color: answers[q.id] === opt ? 'var(--accent)' : 'var(--text2)', flexShrink: 0, background: answers[q.id] === opt ? 'rgba(79,142,247,0.1)' : 'transparent' }}>
                  {String.fromCharCode(65 + i)}
                </div>
                <span style={{ fontSize: '14px', lineHeight: '1.5' }}>{opt}</span>
              </div>
            ))}

            {/* Navigation */}
            <div style={{ display: 'flex', gap: '10px', marginTop: '28px', justifyContent: 'space-between' }}>
              <button onClick={() => setCurrent(c => Math.max(0, c - 1))} className="btn btn-secondary" disabled={current === 0}>← Sebelumnya</button>
              {current < questions.length - 1 ? (
                <button onClick={() => setCurrent(c => c + 1)} className="btn btn-primary">Selanjutnya →</button>
              ) : (
                <button onClick={() => setConfirmSubmit(true)} className="btn btn-success">📤 Kumpulkan Jawaban</button>
              )}
            </div>
          </div>

          {/* Question Grid */}
          <div style={{ width: '160px', flexShrink: 0 }}>
            <div style={{ fontSize: '11px', color: 'var(--text2)', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '10px' }}>Navigasi Soal</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px', marginBottom: '16px' }}>
              {questions.map((_, i) => (
                <button key={i} onClick={() => setCurrent(i)} style={{ width: '32px', height: '32px', borderRadius: '6px', border: `2px solid ${i === current ? 'var(--accent)' : answers[questions[i].id] ? 'var(--success)' : 'var(--border)'}`, background: i === current ? 'rgba(79,142,247,0.15)' : answers[questions[i].id] ? 'rgba(34,197,94,0.1)' : 'var(--bg3)', color: i === current ? 'var(--accent)' : answers[questions[i].id] ? 'var(--success)' : 'var(--text2)', fontSize: '11px', fontWeight: '700', cursor: 'pointer' }}>
                  {i + 1}
                </button>
              ))}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text2)', marginBottom: '4px', display: 'flex', gap: '6px', alignItems: 'center' }}>
              <div style={{ width: '10px', height: '10px', borderRadius: '2px', background: 'rgba(34,197,94,0.3)' }} /> Dijawab
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text2)', display: 'flex', gap: '6px', alignItems: 'center' }}>
              <div style={{ width: '10px', height: '10px', borderRadius: '2px', background: 'var(--bg3)', border: '1px solid var(--border)' }} /> Belum
            </div>
            <button onClick={() => setConfirmSubmit(true)} className="btn btn-success" style={{ width: '100%', justifyContent: 'center', marginTop: '16px', fontSize: '12px', padding: '8px' }}>
              Kumpulkan
            </button>
          </div>
        </div>
      </div>

      {/* Confirm Submit Modal */}
      {confirmSubmit && (
        <div className="modal-overlay">
          <div className="modal fade-in" style={{ maxWidth: '420px', textAlign: 'center' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>📤</div>
            <h2 style={{ fontSize: '20px', fontWeight: '700', marginBottom: '8px' }}>Kumpulkan Jawaban?</h2>
            <p style={{ color: 'var(--text2)', marginBottom: '8px', fontSize: '14px' }}>
              Kamu telah menjawab <strong style={{ color: 'var(--text)' }}>{answered}</strong> dari <strong style={{ color: 'var(--text)' }}>{questions.length}</strong> soal.
            </p>
            {answered < questions.length && <p style={{ color: 'var(--warning)', fontSize: '13px', marginBottom: '20px' }}>⚠ Ada {questions.length - answered} soal yang belum dijawab!</p>}
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginTop: '20px' }}>
              <button onClick={() => setConfirmSubmit(false)} className="btn btn-secondary">Kembali</button>
              <button onClick={() => submit()} className="btn btn-success">Ya, Kumpulkan!</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ExamPage() {
  return <Suspense fallback={<div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)', color: 'var(--text2)' }}>Memuat...</div>}><ExamContent /></Suspense>;
}

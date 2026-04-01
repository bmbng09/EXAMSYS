import { NextRequest, NextResponse } from 'next/server';
import { db, ExamResult } from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';

export async function GET(req: NextRequest) {
  const examId = req.nextUrl.searchParams.get('examId');
  const studentId = req.nextUrl.searchParams.get('studentId');
  return NextResponse.json(db.getResults(examId || undefined, studentId || undefined));
}

export async function POST(req: NextRequest) {
  const data = await req.json();
  const { examId, studentId, answers, startedAt } = data;

  const exam = db.getExam(examId);
  const student = db.getStudent(studentId);
  if (!exam || !student) {
    return NextResponse.json({ error: 'Ujian atau siswa tidak ditemukan' }, { status: 404 });
  }

  // Check if already submitted
  if (db.hasStudentTaken(examId, studentId)) {
    return NextResponse.json({ error: 'Ujian sudah dikerjakan' }, { status: 400 });
  }

  const questions = db.getQuestions(examId);
  let score = 0;
  let totalPoints = 0;

  for (const q of questions) {
    totalPoints += q.points;
    const studentAnswer = answers[q.id];
    if (studentAnswer !== undefined && studentAnswer !== null && studentAnswer !== '') {
      const correct = String(q.correctAnswer).trim().toLowerCase();
      const given = String(studentAnswer).trim().toLowerCase();
      if (correct === given) score += q.points;
    }
  }

  const percentage = totalPoints > 0 ? Math.round((score / totalPoints) * 100) : 0;
  const submittedAt = new Date().toISOString();
  const timeSpent = startedAt
    ? Math.round((new Date(submittedAt).getTime() - new Date(startedAt).getTime()) / 1000)
    : 0;

  const result: ExamResult = {
    id: uuidv4(),
    examId,
    studentId,
    studentName: student.name,
    answers,
    score,
    totalPoints,
    percentage,
    passed: percentage >= exam.passingScore,
    startedAt: startedAt || submittedAt,
    submittedAt,
    timeSpent,
  };

  db.createResult(result);
  return NextResponse.json(result, { status: 201 });
}

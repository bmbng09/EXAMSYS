import { NextRequest, NextResponse } from 'next/server';
import { db, Exam } from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';

export async function GET() {
  return NextResponse.json(db.getExams());
}

export async function POST(req: NextRequest) {
  const data = await req.json();

  if (!data.title || !data.subject) {
    return NextResponse.json({ error: 'Judul dan mata pelajaran wajib diisi' }, { status: 400 });
  }

  const exam: Exam = {
    id: uuidv4(),
    title: data.title,
    subject: data.subject,
    description: data.description || '',
    duration: data.duration || 60,
    startTime: data.startTime,
    endTime: data.endTime,
    shuffleQuestions: data.shuffleQuestions ?? false,
    showResult: data.showResult ?? true,
    passingScore: data.passingScore ?? 70,
    active: data.active ?? true,
    createdAt: new Date().toISOString(),
    allowedClasses: data.allowedClasses || [],
  };

  db.createExam(exam);
  return NextResponse.json(exam, { status: 201 });
}

import { NextRequest, NextResponse } from 'next/server';
import { db, Question } from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';

export async function GET(req: NextRequest) {
  const examId = req.nextUrl.searchParams.get('examId');
  return NextResponse.json(db.getQuestions(examId || undefined));
}

export async function POST(req: NextRequest) {
  const data = await req.json();

  if (!data.examId || !data.text) {
    return NextResponse.json({ error: 'ExamId dan teks soal wajib diisi' }, { status: 400 });
  }

  const existing = db.getQuestions(data.examId);

  const question: Question = {
    id: uuidv4(),
    examId: data.examId,
    text: data.text,
    type: data.type || 'multiple_choice',
    options: data.options || [],
    correctAnswer: data.correctAnswer,
    points: data.points || 10,
    order: data.order ?? existing.length + 1,
  };

  db.createQuestion(question);
  return NextResponse.json(question, { status: 201 });
}

import { NextRequest, NextResponse } from 'next/server';
import { db, Student, Question } from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcryptjs';
import * as XLSX from 'xlsx';

export async function POST(req: NextRequest) {
  const formData = await req.formData();
  const file = formData.get('file') as File;
  const type = formData.get('type') as string; // 'students' or 'questions'
  const examId = formData.get('examId') as string;

  if (!file) return NextResponse.json({ error: 'File tidak ditemukan' }, { status: 400 });

  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows: Record<string, string>[] = XLSX.utils.sheet_to_json(sheet, { defval: '' });

  if (type === 'students') {
    const created = [];
    const errors = [];
    for (const row of rows) {
      if (!row.username || !row.password || !row.name) {
        errors.push(`Baris tidak valid: ${JSON.stringify(row)}`);
        continue;
      }
      if (db.getStudentByUsername(row.username)) {
        errors.push(`Username "${row.username}" sudah ada`);
        continue;
      }
      const hashed = await bcrypt.hash(String(row.password), 10);
      const student: Student = {
        id: uuidv4(),
        username: String(row.username),
        password: hashed,
        name: String(row.name),
        class: String(row.class || ''),
        email: String(row.email || ''),
        createdAt: new Date().toISOString(),
        active: true,
      };
      db.createStudent(student);
      created.push(student.username);
    }
    return NextResponse.json({ created: created.length, errors });
  }

  if (type === 'questions') {
    if (!examId) return NextResponse.json({ error: 'examId wajib untuk import soal' }, { status: 400 });
    const exam = db.getExam(examId);
    if (!exam) return NextResponse.json({ error: 'Ujian tidak ditemukan' }, { status: 404 });

    const created = [];
    const errors = [];
    const existing = db.getQuestions(examId);
    let order = existing.length + 1;

    for (const row of rows) {
      if (!row.text || !row.correct_answer) {
        errors.push(`Soal tidak valid: ${JSON.stringify(row)}`);
        continue;
      }
      const type = row.type || 'multiple_choice';
      const options = type === 'true_false'
        ? ['Benar', 'Salah']
        : [row.option_a, row.option_b, row.option_c, row.option_d].filter(Boolean);

      const question: Question = {
        id: uuidv4(),
        examId,
        text: String(row.text),
        type: type as Question['type'],
        options,
        correctAnswer: String(row.correct_answer),
        points: Number(row.points) || 10,
        order: order++,
      };
      db.createQuestion(question);
      created.push(question.id);
    }
    return NextResponse.json({ created: created.length, errors });
  }

  return NextResponse.json({ error: 'Type tidak valid' }, { status: 400 });
}

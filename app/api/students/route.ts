import { NextRequest, NextResponse } from 'next/server';
import { db, Student } from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcryptjs';

export async function GET() {
  const students = db.getStudents().map(s => ({ ...s, password: '***' }));
  return NextResponse.json(students);
}

export async function POST(req: NextRequest) {
  const data = await req.json();

  if (!data.username || !data.password || !data.name) {
    return NextResponse.json({ error: 'Username, password, dan nama wajib diisi' }, { status: 400 });
  }

  const existing = db.getStudentByUsername(data.username);
  if (existing) {
    return NextResponse.json({ error: 'Username sudah digunakan' }, { status: 400 });
  }

  const hashed = await bcrypt.hash(data.password, 10);
  const student: Student = {
    id: uuidv4(),
    username: data.username,
    password: hashed,
    name: data.name,
    class: data.class || '',
    email: data.email || '',
    createdAt: new Date().toISOString(),
    active: true,
  };

  db.createStudent(student);
  return NextResponse.json({ ...student, password: '***' }, { status: 201 });
}

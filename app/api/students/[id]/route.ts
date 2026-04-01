import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import bcrypt from 'bcryptjs';

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const student = db.getStudent(id);
  if (!student) return NextResponse.json({ error: 'Tidak ditemukan' }, { status: 404 });
  return NextResponse.json({ ...student, password: '***' });
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await req.json();
  const update: Partial<typeof data> = { ...data };

  if (data.password && data.password !== '***') {
    update.password = await bcrypt.hash(data.password, 10);
  } else {
    delete update.password;
  }

  const updated = db.updateStudent(id, update);
  if (!updated) return NextResponse.json({ error: 'Tidak ditemukan' }, { status: 404 });
  return NextResponse.json({ ...updated, password: '***' });
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  db.deleteStudent(id);
  return NextResponse.json({ success: true });
}

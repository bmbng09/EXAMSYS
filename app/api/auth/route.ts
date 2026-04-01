import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { signToken, getAdminCredentials } from '@/lib/auth';
import bcrypt from 'bcryptjs';

export async function POST(req: NextRequest) {
  const { username, password, role } = await req.json();

  if (!username || !password) {
    return NextResponse.json({ error: 'Username dan password wajib diisi' }, { status: 400 });
  }

  // Admin login
  if (role === 'admin' || !role) {
    const admin = getAdminCredentials();
    if (username === admin.username && password === admin.password) {
      const token = await signToken({ id: 'admin', username, role: 'admin', name: 'Administrator' });
      return NextResponse.json({ token, role: 'admin', name: 'Administrator' });
    }
  }

  // Student login
  const student = db.getStudentByUsername(username);
  if (student && student.active) {
    let passwordMatch = false;
    // Support both plain (for newly created) and hashed
    if (student.password.startsWith('$2')) {
      passwordMatch = await bcrypt.compare(password, student.password);
    } else {
      passwordMatch = student.password === password;
    }
    if (passwordMatch) {
      const token = await signToken({ id: student.id, username, role: 'student', name: student.name });
      return NextResponse.json({ token, role: 'student', name: student.name, studentId: student.id });
    }
  }

  return NextResponse.json({ error: 'Username atau password salah' }, { status: 401 });
}

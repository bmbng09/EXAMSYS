// In-memory database with localStorage persistence (client) and global (server)
// For production, replace with Supabase/PlanetScale

export interface Student {
  id: string;
  username: string;
  password: string; // hashed
  name: string;
  class: string;
  email?: string;
  createdAt: string;
  active: boolean;
}

export interface Question {
  id: string;
  examId: string;
  text: string;
  type: 'multiple_choice' | 'true_false' | 'essay';
  options?: string[];
  correctAnswer: string | number;
  points: number;
  order: number;
}

export interface Exam {
  id: string;
  title: string;
  subject: string;
  description?: string;
  duration: number; // minutes
  startTime?: string;
  endTime?: string;
  shuffleQuestions: boolean;
  showResult: boolean;
  passingScore: number;
  active: boolean;
  createdAt: string;
  allowedClasses: string[];
}

export interface ExamResult {
  id: string;
  examId: string;
  studentId: string;
  studentName: string;
  answers: Record<string, string | number>;
  score: number;
  totalPoints: number;
  percentage: number;
  passed: boolean;
  startedAt: string;
  submittedAt: string;
  timeSpent: number; // seconds
}

// Global in-memory store for server
declare global {
  var __db: {
    students: Student[];
    questions: Question[];
    exams: Exam[];
    results: ExamResult[];
    initialized: boolean;
  };
}

function initDB() {
  if (!global.__db) {
    global.__db = {
      students: [],
      questions: [],
      exams: [],
      results: [],
      initialized: false,
    };
  }

  if (!global.__db.initialized) {
    global.__db.initialized = true;
    // Seed default admin is handled separately via env
    // Seed demo data
    const demoExam: Exam = {
      id: 'exam-demo-1',
      title: 'Matematika Dasar - Ujian Tengah Semester',
      subject: 'Matematika',
      description: 'Ujian matematika dasar meliputi aljabar, geometri, dan aritmatika',
      duration: 60,
      shuffleQuestions: false,
      showResult: true,
      passingScore: 70,
      active: true,
      createdAt: new Date().toISOString(),
      allowedClasses: ['X-IPA', 'X-IPS', 'X-A', 'X-B'],
    };

    const demoQuestions: Question[] = [
      {
        id: 'q1', examId: 'exam-demo-1', text: 'Berapakah hasil dari 15 × 8 + 24 ÷ 6 ?',
        type: 'multiple_choice', options: ['122', '124', '126', '128'],
        correctAnswer: '124', points: 10, order: 1,
      },
      {
        id: 'q2', examId: 'exam-demo-1', text: 'Jika x + 5 = 12, maka nilai x adalah...',
        type: 'multiple_choice', options: ['5', '6', '7', '8'],
        correctAnswer: '7', points: 10, order: 2,
      },
      {
        id: 'q3', examId: 'exam-demo-1', text: 'Bilangan prima antara 10 dan 20 adalah 11, 13, 17, dan 19.',
        type: 'true_false', options: ['Benar', 'Salah'],
        correctAnswer: 'Benar', points: 10, order: 3,
      },
      {
        id: 'q4', examId: 'exam-demo-1', text: 'Luas segitiga dengan alas 10 cm dan tinggi 8 cm adalah...',
        type: 'multiple_choice', options: ['40 cm²', '80 cm²', '20 cm²', '160 cm²'],
        correctAnswer: '40 cm²', points: 10, order: 4,
      },
      {
        id: 'q5', examId: 'exam-demo-1', text: 'Hasil dari 2³ × 3² adalah...',
        type: 'multiple_choice', options: ['48', '54', '72', '36'],
        correctAnswer: '72', points: 10, order: 5,
      },
    ];

    const demoStudents: Student[] = [
      {
        id: 'student-1', username: 'budi', password: '$2a$10$dummy', // will be set properly
        name: 'Budi Santoso', class: 'X-IPA', email: 'budi@school.ac.id',
        createdAt: new Date().toISOString(), active: true,
      },
    ];

    global.__db.exams.push(demoExam);
    global.__db.questions.push(...demoQuestions);
  }
}

export function getDB() {
  initDB();
  return global.__db;
}

// CRUD helpers
export const db = {
  // Students
  getStudents: () => getDB().students,
  getStudent: (id: string) => getDB().students.find(s => s.id === id),
  getStudentByUsername: (username: string) => getDB().students.find(s => s.username === username),
  createStudent: (student: Student) => { getDB().students.push(student); return student; },
  updateStudent: (id: string, data: Partial<Student>) => {
    const db = getDB();
    const idx = db.students.findIndex(s => s.id === id);
    if (idx !== -1) db.students[idx] = { ...db.students[idx], ...data };
    return db.students[idx];
  },
  deleteStudent: (id: string) => {
    const db = getDB();
    db.students = db.students.filter(s => s.id !== id);
  },

  // Exams
  getExams: () => getDB().exams,
  getExam: (id: string) => getDB().exams.find(e => e.id === id),
  createExam: (exam: Exam) => { getDB().exams.push(exam); return exam; },
  updateExam: (id: string, data: Partial<Exam>) => {
    const db = getDB();
    const idx = db.exams.findIndex(e => e.id === id);
    if (idx !== -1) db.exams[idx] = { ...db.exams[idx], ...data };
    return db.exams[idx];
  },
  deleteExam: (id: string) => {
    const d = getDB();
    d.exams = d.exams.filter(e => e.id !== id);
    d.questions = d.questions.filter(q => q.examId !== id);
  },

  // Questions
  getQuestions: (examId?: string) => examId ? getDB().questions.filter(q => q.examId === examId) : getDB().questions,
  getQuestion: (id: string) => getDB().questions.find(q => q.id === id),
  createQuestion: (q: Question) => { getDB().questions.push(q); return q; },
  updateQuestion: (id: string, data: Partial<Question>) => {
    const db = getDB();
    const idx = db.questions.findIndex(q => q.id === id);
    if (idx !== -1) db.questions[idx] = { ...db.questions[idx], ...data };
    return db.questions[idx];
  },
  deleteQuestion: (id: string) => {
    const d = getDB();
    d.questions = d.questions.filter(q => q.id !== id);
  },

  // Results
  getResults: (examId?: string, studentId?: string) => {
    let r = getDB().results;
    if (examId) r = r.filter(x => x.examId === examId);
    if (studentId) r = r.filter(x => x.studentId === studentId);
    return r;
  },
  getResult: (id: string) => getDB().results.find(r => r.id === id),
  hasStudentTaken: (examId: string, studentId: string) =>
    getDB().results.some(r => r.examId === examId && r.studentId === studentId),
  createResult: (r: ExamResult) => { getDB().results.push(r); return r; },
};

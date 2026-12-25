import Database from 'better-sqlite3'
import bcrypt from 'bcryptjs'
import fs from 'node:fs'
import path from 'node:path'
import { ensureCareerProfilePublicToken } from './database-migrations.js'

const databasePath = process.env.DATABASE_PATH || './data/ashkan-academy.sqlite'
const absolutePath = path.resolve(databasePath)
fs.mkdirSync(path.dirname(absolutePath), { recursive: true })

export const db = new Database(absolutePath)
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')
db.pragma('busy_timeout = 5000')


db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL CHECK(length(name) BETWEEN 2 AND 80),
    email TEXT NOT NULL COLLATE NOCASE UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'student' CHECK(role IN ('admin','instructor','student')),
    is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN (0,1)),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS courses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL,
    level TEXT NOT NULL DEFAULT 'مقدماتی',
    price INTEGER NOT NULL DEFAULT 0 CHECK(price >= 0),
    duration_hours REAL NOT NULL DEFAULT 0 CHECK(duration_hours >= 0),
    status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published','archived')),
    instructor_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS enrollments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','completed','cancelled')),
    enrolled_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, course_id)
  );

  CREATE INDEX IF NOT EXISTS idx_courses_status ON courses(status);
  CREATE INDEX IF NOT EXISTS idx_courses_category ON courses(category);
  CREATE INDEX IF NOT EXISTS idx_enrollments_user ON enrollments(user_id);

  CREATE TABLE IF NOT EXISTS lessons (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    title TEXT NOT NULL CHECK(length(title) BETWEEN 2 AND 180),
    description TEXT NOT NULL DEFAULT '',
    video_url TEXT NOT NULL DEFAULT '',
    duration_minutes INTEGER NOT NULL DEFAULT 0 CHECK(duration_minutes >= 0),
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_preview INTEGER NOT NULL DEFAULT 0 CHECK(is_preview IN (0,1)),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(course_id, sort_order)
  );
  CREATE TABLE IF NOT EXISTS lesson_progress (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    enrollment_id INTEGER NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
    lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    is_completed INTEGER NOT NULL DEFAULT 0 CHECK(is_completed IN (0,1)),
    last_position_seconds INTEGER NOT NULL DEFAULT 0 CHECK(last_position_seconds >= 0),
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(enrollment_id, lesson_id)
  );
  CREATE INDEX IF NOT EXISTS idx_lessons_course ON lessons(course_id, sort_order);
  CREATE INDEX IF NOT EXISTS idx_progress_enrollment ON lesson_progress(enrollment_id);

  CREATE TABLE IF NOT EXISTS quizzes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    title TEXT NOT NULL CHECK(length(title) BETWEEN 3 AND 180),
    description TEXT NOT NULL DEFAULT '',
    duration_minutes INTEGER NOT NULL CHECK(duration_minutes BETWEEN 1 AND 300),
    passing_score INTEGER NOT NULL DEFAULT 60 CHECK(passing_score BETWEEN 0 AND 100),
    is_published INTEGER NOT NULL DEFAULT 0 CHECK(is_published IN (0,1)),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS quiz_questions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    quiz_id INTEGER NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
    prompt TEXT NOT NULL,
    options_json TEXT NOT NULL,
    correct_option INTEGER NOT NULL,
    points INTEGER NOT NULL DEFAULT 1 CHECK(points BETWEEN 1 AND 100),
    sort_order INTEGER NOT NULL,
    UNIQUE(quiz_id, sort_order)
  );
  CREATE TABLE IF NOT EXISTS quiz_attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    quiz_id INTEGER NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    started_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deadline_at TEXT NOT NULL,
    submitted_at TEXT,
    score INTEGER,
    earned_points INTEGER,
    total_points INTEGER,
    status TEXT NOT NULL DEFAULT 'in_progress' CHECK(status IN ('in_progress','submitted','expired'))
  );
  CREATE TABLE IF NOT EXISTS quiz_answers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    attempt_id INTEGER NOT NULL REFERENCES quiz_attempts(id) ON DELETE CASCADE,
    question_id INTEGER NOT NULL REFERENCES quiz_questions(id) ON DELETE CASCADE,
    selected_option INTEGER NOT NULL,
    is_correct INTEGER NOT NULL CHECK(is_correct IN (0,1)),
    UNIQUE(attempt_id, question_id)
  );
  CREATE INDEX IF NOT EXISTS idx_quizzes_course ON quizzes(course_id);
  CREATE INDEX IF NOT EXISTS idx_attempts_user ON quiz_attempts(user_id, submitted_at);

  CREATE TABLE IF NOT EXISTS certificates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    enrollment_id INTEGER NOT NULL UNIQUE REFERENCES enrollments(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    serial TEXT NOT NULL UNIQUE,
    issued_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','revoked')),
    revoked_at TEXT,
    revoked_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    revoke_reason TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_certificates_user ON certificates(user_id, issued_at);
  CREATE INDEX IF NOT EXISTS idx_certificates_course ON certificates(course_id, status);


  CREATE TABLE IF NOT EXISTS coupons (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL COLLATE NOCASE UNIQUE,
    discount_type TEXT NOT NULL CHECK(discount_type IN ('percent','fixed')),
    discount_value INTEGER NOT NULL CHECK(discount_value > 0),
    max_uses INTEGER NOT NULL DEFAULT 0 CHECK(max_uses >= 0),
    used_count INTEGER NOT NULL DEFAULT 0 CHECK(used_count >= 0),
    starts_at TEXT,
    expires_at TEXT,
    is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN (0,1)),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_number TEXT NOT NULL UNIQUE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE RESTRICT,
    coupon_id INTEGER REFERENCES coupons(id) ON DELETE SET NULL,
    course_title TEXT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'TOMAN',
    subtotal INTEGER NOT NULL CHECK(subtotal >= 0),
    discount INTEGER NOT NULL DEFAULT 0 CHECK(discount >= 0),
    total INTEGER NOT NULL CHECK(total >= 0),
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','paid','failed','refunded','cancelled')),
    payment_method TEXT NOT NULL DEFAULT 'manual',
    payment_provider TEXT,
    provider_checkout_id TEXT,
    provider_payment_id TEXT,
    provider_amount INTEGER,
    provider_currency TEXT,
    provider_reference TEXT,
    paid_at TEXT,
    refunded_at TEXT,
    refund_note TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id, created_at);
  CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status, created_at);
  CREATE INDEX IF NOT EXISTS idx_orders_course ON orders(course_id);
  CREATE TABLE IF NOT EXISTS payment_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    provider TEXT NOT NULL CHECK(provider IN ('stripe','mollie')),
    event_id TEXT NOT NULL,
    event_type TEXT NOT NULL,
    received_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    processed_at TEXT,
    UNIQUE(provider,event_id)
  );

`);

// Stage 29: optional WebVTT captions for lesson videos.
const lessonColumns = new Set(db.prepare('PRAGMA table_info(lessons)').all().map(column => column.name))
if (!lessonColumns.has('captions_url')) db.exec("ALTER TABLE lessons ADD COLUMN captions_url TEXT NOT NULL DEFAULT ''")
if (!lessonColumns.has('captions_language')) db.exec("ALTER TABLE lessons ADD COLUMN captions_language TEXT NOT NULL DEFAULT 'fa'")

// Additive migration for databases created by earlier stages.
const orderColumns = new Set(db.prepare('PRAGMA table_info(orders)').all().map(column => column.name))
for (const [name, definition] of [
  ['payment_provider', 'TEXT'],
  ['provider_checkout_id', 'TEXT'],
  ['provider_payment_id', 'TEXT'],
  ['provider_amount', 'INTEGER'],
  ['provider_currency', 'TEXT'],
]) {
  if (!orderColumns.has(name)) db.exec(`ALTER TABLE orders ADD COLUMN ${name} ${definition}`)
}


// Stage 10: wallet ledger, notifications, support, settings and email outbox.
db.exec(`
  CREATE TABLE IF NOT EXISTS wallet_accounts (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE RESTRICT,
    balance INTEGER NOT NULL DEFAULT 0 CHECK(balance >= 0),
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS wallet_transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    type TEXT NOT NULL CHECK(type IN ('credit','debit','refund','purchase','adjustment')),
    amount INTEGER NOT NULL CHECK(amount > 0),
    balance_after INTEGER NOT NULL CHECK(balance_after >= 0),
    reference TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL DEFAULT '',
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_wallet_tx_user ON wallet_transactions(user_id, created_at DESC);
  CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type TEXT NOT NULL DEFAULT 'general',
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    link TEXT,
    is_read INTEGER NOT NULL DEFAULT 0 CHECK(is_read IN (0,1)),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read, created_at DESC);
  CREATE TABLE IF NOT EXISTS support_tickets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_number TEXT NOT NULL UNIQUE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    assigned_to INTEGER REFERENCES users(id) ON DELETE SET NULL,
    subject TEXT NOT NULL CHECK(length(subject) BETWEEN 5 AND 160),
    category TEXT NOT NULL DEFAULT 'general',
    priority TEXT NOT NULL DEFAULT 'normal' CHECK(priority IN ('low','normal','high')),
    status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','in_progress','answered','closed')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS support_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_id INTEGER NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
    sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    body TEXT NOT NULL CHECK(length(body) BETWEEN 1 AND 5000),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_support_ticket_user ON support_tickets(user_id, status, updated_at DESC);
  CREATE TABLE IF NOT EXISTS academy_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS email_outbox (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    recipient TEXT NOT NULL,
    subject TEXT NOT NULL,
    text_body TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','sending','sent','failed')),
    attempts INTEGER NOT NULL DEFAULT 0,
    last_error TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    sent_at TEXT
  );
`)


const seedCourses = [
  ['مسیر جامع توسعه وب','web-development','مسیر یادگیری توسعه وب از مبانی تا ساخت پروژه.','برنامه‌نویسی','مقدماتی تا پیشرفته',1490000,32,'published'],
  ['طراحی رابط کاربری با Figma','figma-ui-design','اصول طراحی محصول دیجیتال و نمونه‌سازی با Figma.','طراحی','مقدماتی',980000,18,'published'],
  ['کاربرد هوش مصنوعی در کار','practical-ai','آشنایی کاربردی با ابزارها و گردش‌کارهای هوش مصنوعی.','هوش مصنوعی','همه سطوح',790000,12,'published'],
  ['بازاریابی دیجیتال کاربردی','digital-marketing','مبانی بازاریابی دیجیتال و طراحی کمپین.','کسب‌وکار','متوسط',1190000,24,'published'],
  ['جاوااسکریپت از صفر تا پروژه','javascript-projects','یادگیری جاوااسکریپت با تمرین و پروژه.','برنامه‌نویسی','مقدماتی',1250000,26,'published'],
  ['اصول طراحی گرافیک','graphic-design','مبانی ترکیب‌بندی، رنگ و تایپوگرافی.','طراحی','مقدماتی تا متوسط',850000,15,'published']
]
const insertCourse = db.prepare(`INSERT OR IGNORE INTO courses
  (title,slug,description,category,level,price,duration_hours,status)
  VALUES (?,?,?,?,?,?,?,?)`)
const seedTransaction = db.transaction(() => seedCourses.forEach(course => insertCourse.run(...course)))
seedTransaction()


// Idempotent starter curriculum for seeded courses.
const lessonTitles = [
  ['شروع مسیر و آشنایی با نقشه راه','مبانی و ابزارهای موردنیاز','تمرین عملی و جمع‌بندی'],
  ['آشنایی با محیط و اصول پایه','ساختاردهی و طراحی','نمونه‌سازی و پروژه'],
  ['مفاهیم کلیدی و ابزارها','کاربردهای عملی','پروژه و ارزیابی'],
  ['شناخت مخاطب و مبانی','طراحی برنامه اجرایی','اندازه‌گیری و بهینه‌سازی'],
  ['شروع و آماده‌سازی محیط','مفاهیم اصلی و تمرین','ساخت پروژه نهایی'],
  ['مبانی و اصول پایه','تمرین تکنیک‌ها','پروژه پایانی'],
]
const lessonInsert = db.prepare(`INSERT OR IGNORE INTO lessons (course_id,title,description,duration_minutes,sort_order,is_preview)
  VALUES (?,?,?,?,?,?)`)
db.transaction(() => {
  for (let courseId = 1; courseId <= 6; courseId++) {
    lessonTitles[courseId - 1].forEach((title, index) => lessonInsert.run(courseId, title,
      'محتوای آموزشی این بخش به‌همراه توضیحات و تمرین‌های مرتبط ارائه می‌شود.', 18 + index * 7, index + 1, index === 0 ? 1 : 0))
  }
})()


const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase()
const adminPassword = process.env.ADMIN_PASSWORD
if (adminEmail && adminPassword && adminPassword.length >= 12) {
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(adminEmail)
  if (!existing) {
    const hash = bcrypt.hashSync(adminPassword, 12)
    db.prepare(`INSERT INTO users (name,email,password_hash,role)
      VALUES (?,?,?,'admin')`).run('مدیر آکادمی', adminEmail, hash)
    console.log(`Initial administrator created for ${adminEmail}`)
  }
}


// Stage 11: scheduled live classes, reservations, attendance and moderated room chat.
db.exec(`
  CREATE TABLE IF NOT EXISTS live_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    instructor_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    title TEXT NOT NULL CHECK(length(title) BETWEEN 3 AND 160),
    description TEXT NOT NULL DEFAULT '',
    starts_at TEXT NOT NULL,
    ends_at TEXT NOT NULL,
    capacity INTEGER NOT NULL DEFAULT 30 CHECK(capacity BETWEEN 1 AND 500),
    meeting_url TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'scheduled' CHECK(status IN ('scheduled','cancelled','completed')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK(ends_at > starts_at)
  );
  CREATE INDEX IF NOT EXISTS idx_live_sessions_start ON live_sessions(status, starts_at);
  CREATE INDEX IF NOT EXISTS idx_live_sessions_course ON live_sessions(course_id, starts_at);
  CREATE TABLE IF NOT EXISTS live_session_bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL REFERENCES live_sessions(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'booked' CHECK(status IN ('booked','cancelled','attended','absent')),
    booked_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(session_id,user_id)
  );
  CREATE INDEX IF NOT EXISTS idx_live_bookings_user ON live_session_bookings(user_id,status);
  CREATE TABLE IF NOT EXISTS live_session_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL REFERENCES live_sessions(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    message TEXT NOT NULL CHECK(length(message) BETWEEN 1 AND 2000),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_live_messages_session ON live_session_messages(session_id,id);
  CREATE TABLE IF NOT EXISTS live_session_feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL REFERENCES live_sessions(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
    comment TEXT NOT NULL DEFAULT '' CHECK(length(comment) <= 1200),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(session_id,user_id)
  );
  CREATE INDEX IF NOT EXISTS idx_live_feedback_session ON live_session_feedback(session_id,rating);
`);


// Stage 12: assignments, grading, lesson transcripts and learning resources.
db.exec(`
  CREATE TABLE IF NOT EXISTS assignments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    title TEXT NOT NULL CHECK(length(title) BETWEEN 3 AND 180),
    instructions TEXT NOT NULL DEFAULT '',
    due_at TEXT,
    max_score INTEGER NOT NULL DEFAULT 100 CHECK(max_score BETWEEN 1 AND 1000),
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_assignments_course ON assignments(course_id,due_at);
  CREATE TABLE IF NOT EXISTS assignment_submissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    assignment_id INTEGER NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    body TEXT NOT NULL DEFAULT '',
    attachment_url TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'submitted' CHECK(status IN ('submitted','graded','returned')),
    score INTEGER CHECK(score IS NULL OR score >= 0),
    feedback TEXT NOT NULL DEFAULT '',
    submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    graded_at TEXT,
    UNIQUE(assignment_id,user_id)
  );
  CREATE INDEX IF NOT EXISTS idx_submissions_assignment ON assignment_submissions(assignment_id,status);
  CREATE TABLE IF NOT EXISTS lesson_transcripts (
    lesson_id INTEGER PRIMARY KEY REFERENCES lessons(id) ON DELETE CASCADE,
    language TEXT NOT NULL DEFAULT 'fa',
    transcript_text TEXT NOT NULL,
    updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS course_resources (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    title TEXT NOT NULL CHECK(length(title) BETWEEN 2 AND 160),
    url TEXT NOT NULL,
    resource_type TEXT NOT NULL DEFAULT 'link' CHECK(resource_type IN ('link','document','video','archive')),
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_resources_course ON course_resources(course_id,created_at);
`);

// Stage 14: adaptive learning profiles, diagnostic assessments and personalized plans.
db.exec(`
  CREATE TABLE IF NOT EXISTS skill_assessments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    total_score INTEGER NOT NULL CHECK(total_score BETWEEN 0 AND 100),
    total_correct INTEGER NOT NULL CHECK(total_correct BETWEEN 0 AND 10),
    answers_json TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_skill_assessments_user ON skill_assessments(user_id,created_at DESC);
  CREATE TABLE IF NOT EXISTS skill_assessment_scores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    assessment_id INTEGER NOT NULL REFERENCES skill_assessments(id) ON DELETE CASCADE,
    skill_key TEXT NOT NULL,
    score INTEGER NOT NULL CHECK(score BETWEEN 0 AND 100),
    correct_count INTEGER NOT NULL,
    total_count INTEGER NOT NULL,
    UNIQUE(assessment_id,skill_key)
  );
  CREATE INDEX IF NOT EXISTS idx_skill_scores_assessment ON skill_assessment_scores(assessment_id);
`)

// Stage 15: student career profiles, portfolio projects and mock interview history.
db.exec(`
  CREATE TABLE IF NOT EXISTS career_profiles (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    headline TEXT NOT NULL DEFAULT '',
    summary TEXT NOT NULL DEFAULT '',
    skills_json TEXT NOT NULL DEFAULT '[]',
    languages_json TEXT NOT NULL DEFAULT '[]',
    experience_json TEXT NOT NULL DEFAULT '[]',
    education_json TEXT NOT NULL DEFAULT '[]',
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS portfolio_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL CHECK(length(title) BETWEEN 3 AND 140),
    description TEXT NOT NULL DEFAULT '',
    url TEXT NOT NULL DEFAULT '',
    technologies_json TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_portfolio_user ON portfolio_items(user_id,created_at DESC);
  CREATE TABLE IF NOT EXISTS interview_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    target_role TEXT NOT NULL,
    language TEXT NOT NULL CHECK(language IN ('fa','en','de')),
    level TEXT NOT NULL CHECK(level IN ('beginner','intermediate','advanced')),
    interview_type TEXT NOT NULL CHECK(interview_type IN ('technical','behavioral','mixed')),
    status TEXT NOT NULL DEFAULT 'in_progress' CHECK(status IN ('in_progress','completed')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_interview_user ON interview_sessions(user_id,created_at DESC);
  CREATE TABLE IF NOT EXISTS interview_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL REFERENCES interview_sessions(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK(role IN ('assistant','user')),
    content TEXT NOT NULL CHECK(length(content) BETWEEN 1 AND 6000),
    feedback_json TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_interview_messages_session ON interview_messages(session_id,id);
`)

// Stage 45: opt-in public student portfolio sharing.
// UNIQUE is enforced by a partial unique index because SQLite cannot add a
// UNIQUE column to an already-existing table with ALTER TABLE.
ensureCareerProfilePublicToken(db)


// Stage 16: employer organizations, job marketplace, applications and secure conversations.
db.exec(`
  CREATE TABLE IF NOT EXISTS employer_organizations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL CHECK(length(name) BETWEEN 2 AND 140),
    website TEXT NOT NULL DEFAULT '',
    industry TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    location TEXT NOT NULL DEFAULT '',
    created_by INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS employer_members (
    organization_id INTEGER NOT NULL REFERENCES employer_organizations(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    member_role TEXT NOT NULL CHECK(member_role IN ('owner','recruiter')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY(organization_id,user_id)
  );
  CREATE INDEX IF NOT EXISTS idx_employer_members_user ON employer_members(user_id);
  CREATE TABLE IF NOT EXISTS job_posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    organization_id INTEGER NOT NULL REFERENCES employer_organizations(id) ON DELETE CASCADE,
    created_by INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    title TEXT NOT NULL CHECK(length(title) BETWEEN 3 AND 140),
    description TEXT NOT NULL CHECK(length(description) BETWEEN 30 AND 8000),
    location TEXT NOT NULL DEFAULT 'Remote',
    employment_type TEXT NOT NULL CHECK(employment_type IN ('full_time','part_time','internship','contract','temporary')),
    work_mode TEXT NOT NULL CHECK(work_mode IN ('remote','hybrid','onsite')),
    experience_level TEXT NOT NULL CHECK(experience_level IN ('internship','junior','mid','senior','lead')),
    salary_min INTEGER CHECK(salary_min IS NULL OR salary_min >= 0),
    salary_max INTEGER CHECK(salary_max IS NULL OR salary_max >= 0),
    currency TEXT NOT NULL DEFAULT 'EUR',
    skills_json TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'published' CHECK(status IN ('draft','published','closed')),
    expires_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK(salary_min IS NULL OR salary_max IS NULL OR salary_max >= salary_min)
  );
  CREATE INDEX IF NOT EXISTS idx_job_posts_public ON job_posts(status,created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_job_posts_org ON job_posts(organization_id,status,created_at DESC);
  CREATE TABLE IF NOT EXISTS job_applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    job_id INTEGER NOT NULL REFERENCES job_posts(id) ON DELETE CASCADE,
    applicant_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    cover_letter TEXT NOT NULL DEFAULT '',
    resume_snapshot_json TEXT NOT NULL DEFAULT '{}',
    skill_match INTEGER NOT NULL DEFAULT 0 CHECK(skill_match BETWEEN 0 AND 100),
    status TEXT NOT NULL DEFAULT 'submitted' CHECK(status IN ('submitted','reviewing','interview','offered','rejected','withdrawn')),
    employer_note TEXT NOT NULL DEFAULT '',
    applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(job_id,applicant_id)
  );
  CREATE INDEX IF NOT EXISTS idx_job_applications_applicant ON job_applications(applicant_id,applied_at DESC);
  CREATE INDEX IF NOT EXISTS idx_job_applications_job ON job_applications(job_id,status,applied_at DESC);
  CREATE TABLE IF NOT EXISTS application_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    application_id INTEGER NOT NULL REFERENCES job_applications(id) ON DELETE CASCADE,
    sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    body TEXT NOT NULL CHECK(length(body) BETWEEN 1 AND 3000),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_application_messages ON application_messages(application_id,id);
`)

// Stage 17: organization verification, interview scheduling and hiring insights.
db.exec(`
  CREATE TABLE IF NOT EXISTS employer_verifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    organization_id INTEGER NOT NULL UNIQUE REFERENCES employer_organizations(id) ON DELETE CASCADE,
    submitted_by INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    legal_name TEXT NOT NULL CHECK(length(legal_name) BETWEEN 2 AND 180),
    business_email TEXT NOT NULL COLLATE NOCASE,
    registration_reference TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','verified','rejected')),
    review_note TEXT NOT NULL DEFAULT '',
    reviewed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    reviewed_at TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_employer_verifications_status ON employer_verifications(status,submitted_at);
  CREATE TABLE IF NOT EXISTS hiring_interviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    application_id INTEGER NOT NULL REFERENCES job_applications(id) ON DELETE CASCADE,
    organization_id INTEGER NOT NULL REFERENCES employer_organizations(id) ON DELETE CASCADE,
    created_by INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    starts_at TEXT NOT NULL,
    ends_at TEXT NOT NULL,
    timezone TEXT NOT NULL DEFAULT 'Europe/Amsterdam',
    meeting_url TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'scheduled' CHECK(status IN ('scheduled','cancelled','completed')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK(ends_at > starts_at)
  );
  CREATE INDEX IF NOT EXISTS idx_hiring_interviews_org_time ON hiring_interviews(organization_id,starts_at,status);
  CREATE INDEX IF NOT EXISTS idx_hiring_interviews_application ON hiring_interviews(application_id,starts_at);
  CREATE TABLE IF NOT EXISTS job_match_reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    application_id INTEGER NOT NULL REFERENCES job_applications(id) ON DELETE CASCADE,
    requested_by INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    match_score INTEGER NOT NULL CHECK(match_score BETWEEN 0 AND 100),
    analysis TEXT NOT NULL,
    provider TEXT NOT NULL DEFAULT 'rules' CHECK(provider IN ('rules','openai')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_job_match_reviews_application ON job_match_reviews(application_id,created_at DESC);
`)

// Stage 18: auditable administration and organization-scoped workspace settings.
db.exec(`
  CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    actor_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    action TEXT NOT NULL CHECK(length(action) BETWEEN 3 AND 160),
    resource_type TEXT NOT NULL DEFAULT 'http',
    resource_id TEXT NOT NULL DEFAULT '',
    http_method TEXT NOT NULL DEFAULT '',
    http_status INTEGER CHECK(http_status IS NULL OR http_status BETWEEN 100 AND 599),
    request_id TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON audit_logs(actor_user_id,created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action,created_at DESC);

  CREATE TABLE IF NOT EXISTS organization_settings (
    organization_id INTEGER NOT NULL REFERENCES employer_organizations(id) ON DELETE CASCADE,
    setting_key TEXT NOT NULL CHECK(length(setting_key) BETWEEN 1 AND 80),
    setting_value TEXT NOT NULL DEFAULT '',
    updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY(organization_id,setting_key)
  );
`)


// Stage 19: revocable server-side sessions. Existing JWT cookies are intentionally
// invalidated on upgrade because they do not have a persisted session identifier.
db.exec(`
  CREATE TABLE IF NOT EXISTS auth_sessions (
    id TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    user_agent TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at TEXT NOT NULL,
    last_seen_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    revoked_at TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_auth_sessions_user_active ON auth_sessions(user_id,revoked_at,expires_at);
  CREATE INDEX IF NOT EXISTS idx_auth_sessions_expiry ON auth_sessions(expires_at);
`);

// Stage 20: SaaS plans, scoped subscriptions and immutable billing invoices.
db.exec(`
  CREATE TABLE IF NOT EXISTS subscription_plans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE CHECK(code IN ('free','basic','professional','enterprise')),
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    monthly_price_toman INTEGER NOT NULL DEFAULT 0 CHECK(monthly_price_toman >= 0),
    yearly_price_toman INTEGER NOT NULL DEFAULT 0 CHECK(yearly_price_toman >= 0),
    features_json TEXT NOT NULL DEFAULT '{}',
    is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN (0,1)),
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS subscriptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    organization_id INTEGER REFERENCES employer_organizations(id) ON DELETE CASCADE,
    plan_id INTEGER NOT NULL REFERENCES subscription_plans(id) ON DELETE RESTRICT,
    billing_interval TEXT NOT NULL CHECK(billing_interval IN ('monthly','yearly','lifetime')),
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','trialing','active','past_due','canceled','expired')),
    current_period_start TEXT,
    current_period_end TEXT,
    cancel_at_period_end INTEGER NOT NULL DEFAULT 0 CHECK(cancel_at_period_end IN (0,1)),
    canceled_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK((user_id IS NOT NULL AND organization_id IS NULL) OR (user_id IS NULL AND organization_id IS NOT NULL))
  );
  CREATE INDEX IF NOT EXISTS idx_subscriptions_user_status ON subscriptions(user_id,status,current_period_end);
  CREATE INDEX IF NOT EXISTS idx_subscriptions_org_status ON subscriptions(organization_id,status,current_period_end);
  CREATE INDEX IF NOT EXISTS idx_subscriptions_plan ON subscriptions(plan_id,status);
  CREATE UNIQUE INDEX IF NOT EXISTS idx_subscriptions_one_pending_user ON subscriptions(user_id) WHERE user_id IS NOT NULL AND status='pending';
  CREATE UNIQUE INDEX IF NOT EXISTS idx_subscriptions_one_pending_org ON subscriptions(organization_id) WHERE organization_id IS NOT NULL AND status='pending';
  CREATE UNIQUE INDEX IF NOT EXISTS idx_subscriptions_one_current_user ON subscriptions(user_id) WHERE user_id IS NOT NULL AND status IN ('active','trialing','past_due');
  CREATE UNIQUE INDEX IF NOT EXISTS idx_subscriptions_one_current_org ON subscriptions(organization_id) WHERE organization_id IS NOT NULL AND status IN ('active','trialing','past_due');
  CREATE TABLE IF NOT EXISTS subscription_invoices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    invoice_number TEXT NOT NULL UNIQUE,
    subscription_id INTEGER NOT NULL REFERENCES subscriptions(id) ON DELETE RESTRICT,
    user_id INTEGER REFERENCES users(id) ON DELETE RESTRICT,
    organization_id INTEGER REFERENCES employer_organizations(id) ON DELETE RESTRICT,
    plan_code TEXT NOT NULL,
    plan_name TEXT NOT NULL,
    billing_interval TEXT NOT NULL CHECK(billing_interval IN ('monthly','yearly')),
    subtotal_toman INTEGER NOT NULL CHECK(subtotal_toman >= 0),
    total_toman INTEGER NOT NULL CHECK(total_toman >= 0),
    currency TEXT NOT NULL DEFAULT 'TOMAN',
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','paid','failed','void')),
    payment_provider TEXT CHECK(payment_provider IS NULL OR payment_provider IN ('stripe','mollie')),
    provider_checkout_id TEXT,
    provider_checkout_url TEXT,
    provider_payment_id TEXT,
    provider_amount INTEGER,
    provider_currency TEXT,
    paid_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK((user_id IS NOT NULL AND organization_id IS NULL) OR (user_id IS NULL AND organization_id IS NOT NULL))
  );
  CREATE INDEX IF NOT EXISTS idx_subscription_invoices_user ON subscription_invoices(user_id,created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_subscription_invoices_org ON subscription_invoices(organization_id,created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_subscription_invoices_status ON subscription_invoices(status,created_at);
  CREATE UNIQUE INDEX IF NOT EXISTS idx_subscription_invoice_checkout ON subscription_invoices(payment_provider,provider_checkout_id) WHERE provider_checkout_id IS NOT NULL;
`)

const seedPlans = [
  ['free','Free','برای شروع یادگیری و آشنایی با آکادمی',0,0,JSON.stringify({maxCourses:3,maxStudents:100,aiAssistant:false,advancedAnalytics:false,employerSeats:1,maxJobPosts:1,apiAccess:false}),0],
  ['basic','Basic','برای مدرس‌ها و تیم‌های آموزشی کوچک',490000,4900000,JSON.stringify({maxCourses:20,maxStudents:1000,aiAssistant:true,advancedAnalytics:false,employerSeats:3,maxJobPosts:10,apiAccess:false}),1],
  ['professional','Professional','برای آکادمی‌های در حال رشد',1290000,12900000,JSON.stringify({maxCourses:100,maxStudents:10000,aiAssistant:true,advancedAnalytics:true,employerSeats:10,maxJobPosts:100,apiAccess:true}),2],
  ['enterprise','Enterprise','برای سازمان‌ها و آکادمی‌های بزرگ؛ قیمت توافقی',0,0,JSON.stringify({maxCourses:-1,maxStudents:-1,aiAssistant:true,advancedAnalytics:true,employerSeats:-1,maxJobPosts:-1,apiAccess:true,customBranding:true}),3],
]
const seedPlan = db.prepare(`INSERT INTO subscription_plans (code,name,description,monthly_price_toman,yearly_price_toman,features_json,sort_order)
  VALUES (?,?,?,?,?,?,?) ON CONFLICT(code) DO NOTHING`)
const seedPlansTransaction = db.transaction(() => seedPlans.forEach(plan => seedPlan.run(...plan)))
seedPlansTransaction()



// Stage 21: academy tenants, custom domains, affiliate attribution and recurring billing metadata.
const subscriptionColumns = new Set(db.prepare('PRAGMA table_info(subscriptions)').all().map(column => column.name))
for (const [name, definition] of [
  ['billing_mode', "TEXT NOT NULL DEFAULT 'prepaid' CHECK(billing_mode IN ('prepaid','recurring'))"],
  ['provider_subscription_id', 'TEXT'],
  ['provider_customer_id', 'TEXT'],
  ['trial_ends_at', 'TEXT'],
]) if (!subscriptionColumns.has(name)) db.exec(`ALTER TABLE subscriptions ADD COLUMN ${name} ${definition}`)

const invoiceColumns = new Set(db.prepare('PRAGMA table_info(subscription_invoices)').all().map(column => column.name))
for (const [name, definition] of [
  ['tax_toman', 'INTEGER NOT NULL DEFAULT 0 CHECK(tax_toman >= 0)'],
  ['tax_rate_bps', 'INTEGER NOT NULL DEFAULT 0 CHECK(tax_rate_bps BETWEEN 0 AND 30000)'],
  ['billing_details_json', "TEXT NOT NULL DEFAULT '{}'"],
]) if (!invoiceColumns.has(name)) db.exec(`ALTER TABLE subscription_invoices ADD COLUMN ${name} ${definition}`)

db.exec(`
  CREATE UNIQUE INDEX IF NOT EXISTS idx_subscription_provider_id ON subscriptions(provider_subscription_id) WHERE provider_subscription_id IS NOT NULL;
  CREATE UNIQUE INDEX IF NOT EXISTS idx_subscription_invoice_provider_payment ON subscription_invoices(provider_payment_id) WHERE provider_payment_id IS NOT NULL;

  CREATE TABLE IF NOT EXISTS academies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE COLLATE NOCASE CHECK(length(slug) BETWEEN 3 AND 60),
    name TEXT NOT NULL CHECK(length(name) BETWEEN 2 AND 100),
    owner_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','suspended')),
    default_locale TEXT NOT NULL DEFAULT 'en' CHECK(default_locale IN ('fa','en','de')),
    timezone TEXT NOT NULL DEFAULT 'Europe/Amsterdam',
    currency TEXT NOT NULL DEFAULT 'EUR' CHECK(length(currency)=3),
    branding_json TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_academies_owner ON academies(owner_user_id,status);
  CREATE TABLE IF NOT EXISTS academy_memberships (
    academy_id INTEGER NOT NULL REFERENCES academies(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    member_role TEXT NOT NULL CHECK(member_role IN ('owner','admin','instructor','student')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY(academy_id,user_id)
  );
  CREATE INDEX IF NOT EXISTS idx_academy_memberships_user ON academy_memberships(user_id,academy_id);
  CREATE TABLE IF NOT EXISTS academy_domains (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    academy_id INTEGER NOT NULL REFERENCES academies(id) ON DELETE CASCADE,
    domain TEXT NOT NULL UNIQUE COLLATE NOCASE,
    verification_token TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','verified','disabled')),
    verified_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(academy_id,domain)
  );
  CREATE INDEX IF NOT EXISTS idx_academy_domains_status ON academy_domains(status,domain);
  CREATE TABLE IF NOT EXISTS affiliate_accounts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    referral_code TEXT NOT NULL UNIQUE COLLATE NOCASE,
    commission_rate_bps INTEGER NOT NULL DEFAULT 1000 CHECK(commission_rate_bps BETWEEN 0 AND 5000),
    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','paused','blocked')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS affiliate_referrals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    affiliate_id INTEGER NOT NULL REFERENCES affiliate_accounts(id) ON DELETE RESTRICT,
    referred_user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK(affiliate_id > 0)
  );
  CREATE INDEX IF NOT EXISTS idx_affiliate_referrals_affiliate ON affiliate_referrals(affiliate_id,created_at DESC);
  CREATE TABLE IF NOT EXISTS affiliate_commissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    affiliate_id INTEGER NOT NULL REFERENCES affiliate_accounts(id) ON DELETE RESTRICT,
    invoice_id INTEGER NOT NULL UNIQUE REFERENCES subscription_invoices(id) ON DELETE RESTRICT,
    amount_toman INTEGER NOT NULL CHECK(amount_toman >= 0),
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','paid','rejected')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_affiliate_commissions_status ON affiliate_commissions(status,created_at DESC);
  CREATE TABLE IF NOT EXISTS subscription_trials (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    organization_id INTEGER REFERENCES employer_organizations(id) ON DELETE CASCADE,
    subscription_id INTEGER NOT NULL UNIQUE REFERENCES subscriptions(id) ON DELETE CASCADE,
    claimed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK((user_id IS NOT NULL AND organization_id IS NULL) OR (user_id IS NULL AND organization_id IS NOT NULL))
  );
  CREATE UNIQUE INDEX IF NOT EXISTS idx_trial_once_user ON subscription_trials(user_id) WHERE user_id IS NOT NULL;
  CREATE UNIQUE INDEX IF NOT EXISTS idx_trial_once_org ON subscription_trials(organization_id) WHERE organization_id IS NOT NULL;
`)

// Stage 22: academy-scoped subscriptions and explicit legacy-course migration.
const subscriptionAcademyColumns = new Set(db.prepare('PRAGMA table_info(subscriptions)').all().map(column => column.name))
if (!subscriptionAcademyColumns.has('academy_id')) db.exec('ALTER TABLE subscriptions ADD COLUMN academy_id INTEGER REFERENCES academies(id) ON DELETE CASCADE')
const invoiceAcademyColumns = new Set(db.prepare('PRAGMA table_info(subscription_invoices)').all().map(column => column.name))
if (!invoiceAcademyColumns.has('academy_id')) db.exec('ALTER TABLE subscription_invoices ADD COLUMN academy_id INTEGER REFERENCES academies(id) ON DELETE CASCADE')
db.exec(`
  DROP INDEX IF EXISTS idx_subscriptions_one_pending_user;
  DROP INDEX IF EXISTS idx_subscriptions_one_current_user;
  CREATE UNIQUE INDEX IF NOT EXISTS idx_subscriptions_one_pending_user_legacy ON subscriptions(user_id) WHERE user_id IS NOT NULL AND organization_id IS NULL AND academy_id IS NULL AND status='pending';
  CREATE UNIQUE INDEX IF NOT EXISTS idx_subscriptions_one_current_user_legacy ON subscriptions(user_id) WHERE user_id IS NOT NULL AND organization_id IS NULL AND academy_id IS NULL AND status IN ('active','trialing','past_due');
  CREATE UNIQUE INDEX IF NOT EXISTS idx_subscriptions_one_pending_academy ON subscriptions(academy_id) WHERE academy_id IS NOT NULL AND status='pending';
  CREATE UNIQUE INDEX IF NOT EXISTS idx_subscriptions_one_current_academy ON subscriptions(academy_id) WHERE academy_id IS NOT NULL AND status IN ('active','trialing','past_due');
  CREATE INDEX IF NOT EXISTS idx_subscriptions_academy_status ON subscriptions(academy_id,status,current_period_end);
  CREATE INDEX IF NOT EXISTS idx_subscription_invoices_academy ON subscription_invoices(academy_id,created_at DESC);
  CREATE TABLE IF NOT EXISTS academy_data_migrations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    academy_id INTEGER NOT NULL REFERENCES academies(id) ON DELETE RESTRICT,
    migration_key TEXT NOT NULL,
    moved_courses INTEGER NOT NULL CHECK(moved_courses >= 0),
    actor_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(migration_key)
  );
`)

const courseColumns = new Set(db.prepare('PRAGMA table_info(courses)').all().map(column => column.name))
if (!courseColumns.has('academy_id')) db.exec('ALTER TABLE courses ADD COLUMN academy_id INTEGER REFERENCES academies(id) ON DELETE CASCADE')
db.exec('CREATE INDEX IF NOT EXISTS idx_courses_academy_status ON courses(academy_id,status,created_at DESC)')

// Expire elapsed fixed-term subscriptions; renewal is explicitly customer-initiated.
db.prepare(`UPDATE subscriptions SET status='expired',updated_at=CURRENT_TIMESTAMP WHERE status IN ('active','trialing') AND current_period_end IS NOT NULL AND datetime(current_period_end)<=datetime('now')`).run()


// Stage 23: secure academy invitations, granular member permissions and ownership history.
db.exec(`
  CREATE TABLE IF NOT EXISTS academy_invitations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    academy_id INTEGER NOT NULL REFERENCES academies(id) ON DELETE CASCADE,
    email TEXT NOT NULL COLLATE NOCASE,
    member_role TEXT NOT NULL CHECK(member_role IN ('admin','instructor','student')),
    token_hash TEXT NOT NULL UNIQUE,
    invited_by INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    expires_at TEXT NOT NULL,
    accepted_at TEXT,
    revoked_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_academy_invitations_lookup ON academy_invitations(academy_id,email,expires_at);
  CREATE TABLE IF NOT EXISTS academy_member_permissions (
    academy_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    permissions_json TEXT NOT NULL DEFAULT '[]',
    updated_by INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY(academy_id,user_id),
    FOREIGN KEY(academy_id,user_id) REFERENCES academy_memberships(academy_id,user_id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS academy_ownership_transfers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    academy_id INTEGER NOT NULL REFERENCES academies(id) ON DELETE CASCADE,
    previous_owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    new_owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    transferred_by INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK(previous_owner_id <> new_owner_id)
  );
  CREATE INDEX IF NOT EXISTS idx_academy_ownership_history ON academy_ownership_transfers(academy_id,created_at DESC);
`)

// Stage 25: academy public pages and media-link library.
db.exec(`
  CREATE TABLE IF NOT EXISTS academy_pages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    academy_id INTEGER NOT NULL REFERENCES academies(id) ON DELETE CASCADE,
    slug TEXT NOT NULL CHECK(length(slug) BETWEEN 2 AND 80),
    title TEXT NOT NULL CHECK(length(title) BETWEEN 2 AND 140),
    content_json TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published')),
    created_by INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(academy_id,slug)
  );
  CREATE INDEX IF NOT EXISTS idx_academy_pages_public ON academy_pages(academy_id,status,slug);
  CREATE TABLE IF NOT EXISTS academy_media_links (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    academy_id INTEGER NOT NULL REFERENCES academies(id) ON DELETE CASCADE,
    title TEXT NOT NULL CHECK(length(title) BETWEEN 2 AND 140),
    media_url TEXT NOT NULL CHECK(length(media_url) BETWEEN 8 AND 2048),
    media_type TEXT NOT NULL DEFAULT 'link' CHECK(media_type IN ('image','video','document','link')),
    created_by INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_academy_media_links ON academy_media_links(academy_id,created_at DESC);
`)

// Stage 26: uploaded academy assets are indexed through academy_media_links.

// Stage 31: durable background video-processing queue.
db.exec(`
  CREATE TABLE IF NOT EXISTS video_processing_jobs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    source_file TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'queued' CHECK(status IN ('queued','processing','completed','failed')),
    duration_seconds REAL,
    width INTEGER,
    height INTEGER,
    poster_file TEXT,
    hls_dir TEXT NOT NULL DEFAULT '',
    error_message TEXT NOT NULL DEFAULT '',
    attempts INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    started_at TEXT,
    completed_at TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_video_jobs_queue ON video_processing_jobs(status,created_at);
  CREATE INDEX IF NOT EXISTS idx_video_jobs_lesson ON video_processing_jobs(lesson_id,created_at DESC);
`)

// Stage 32: adaptive HLS output directory for each completed lesson video.
const videoJobColumns = db.prepare('PRAGMA table_info(video_processing_jobs)').all().map(row => row.name)
if (!videoJobColumns.includes('hls_dir')) db.exec("ALTER TABLE video_processing_jobs ADD COLUMN hls_dir TEXT NOT NULL DEFAULT ''")


// Stage 33: privacy-conscious video engagement events (idempotent client event IDs).
db.exec(`
  CREATE TABLE IF NOT EXISTS lesson_video_watch_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id TEXT NOT NULL UNIQUE,
    lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    watched_seconds INTEGER NOT NULL CHECK(watched_seconds BETWEEN 0 AND 30),
    position_seconds INTEGER NOT NULL CHECK(position_seconds BETWEEN 0 AND 86400),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_video_watch_course_date ON lesson_video_watch_events(course_id,created_at);
  CREATE INDEX IF NOT EXISTS idx_video_watch_lesson_user ON lesson_video_watch_events(lesson_id,user_id);
`);


// Stage 37: personal learning notes and timestamp bookmarks.
db.exec(`
  CREATE TABLE IF NOT EXISTS lesson_learning_marks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    kind TEXT NOT NULL CHECK(kind IN ('note','bookmark')),
    title TEXT NOT NULL DEFAULT '',
    body TEXT NOT NULL DEFAULT '',
    position_seconds INTEGER NOT NULL DEFAULT 0 CHECK(position_seconds BETWEEN 0 AND 86400),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_learning_marks_user_lesson
    ON lesson_learning_marks(user_id,lesson_id,kind,position_seconds);
`);


// Stage 39: spaced-repetition schedule for completed lessons.
db.exec(`
  CREATE TABLE IF NOT EXISTS lesson_review_schedules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    repetitions INTEGER NOT NULL DEFAULT 0 CHECK(repetitions >= 0),
    ease_factor REAL NOT NULL DEFAULT 2.5 CHECK(ease_factor BETWEEN 1.3 AND 3.0),
    interval_days INTEGER NOT NULL DEFAULT 0 CHECK(interval_days >= 0),
    last_quality INTEGER CHECK(last_quality BETWEEN 0 AND 5),
    due_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_reviewed_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id,lesson_id)
  );
  CREATE INDEX IF NOT EXISTS idx_lesson_reviews_due ON lesson_review_schedules(user_id,due_at);
`);

// Stage 40: student motivation, XP ledger, streaks and achievements.
db.exec(`
  CREATE TABLE IF NOT EXISTS student_gamification (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    total_xp INTEGER NOT NULL DEFAULT 0 CHECK(total_xp >= 0),
    current_streak INTEGER NOT NULL DEFAULT 0 CHECK(current_streak >= 0),
    longest_streak INTEGER NOT NULL DEFAULT 0 CHECK(longest_streak >= 0),
    last_activity_date TEXT,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS student_xp_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    event_key TEXT NOT NULL,
    event_type TEXT NOT NULL,
    xp INTEGER NOT NULL CHECK(xp > 0),
    description TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id,event_key)
  );
  CREATE INDEX IF NOT EXISTS idx_student_xp_recent ON student_xp_events(user_id,created_at DESC);
  CREATE TABLE IF NOT EXISTS student_achievements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    achievement_key TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    icon TEXT NOT NULL DEFAULT '🏅',
    awarded_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id,achievement_key)
  );
`)

// Stage 43: private, academy-scoped direct messaging.
db.exec(`
  CREATE TABLE IF NOT EXISTS direct_conversations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    academy_id INTEGER NOT NULL REFERENCES academies(id) ON DELETE CASCADE,
    participant_a INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    participant_b INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK(participant_a < participant_b),
    UNIQUE(academy_id,participant_a,participant_b)
  );
  CREATE INDEX IF NOT EXISTS idx_direct_conversations_a ON direct_conversations(participant_a,updated_at DESC);
  CREATE INDEX IF NOT EXISTS idx_direct_conversations_b ON direct_conversations(participant_b,updated_at DESC);
  CREATE TABLE IF NOT EXISTS direct_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    conversation_id INTEGER NOT NULL REFERENCES direct_conversations(id) ON DELETE CASCADE,
    sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    body TEXT NOT NULL CHECK(length(body) BETWEEN 1 AND 4000),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    read_at TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_direct_messages_conversation ON direct_messages(conversation_id,id);
  CREATE INDEX IF NOT EXISTS idx_direct_messages_unread ON direct_messages(conversation_id,sender_id,read_at);
`);

// Stage 42: academy community discussions, replies and reactions.
db.exec(`
  CREATE TABLE IF NOT EXISTS community_posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    academy_id INTEGER NOT NULL REFERENCES academies(id) ON DELETE CASCADE,
    author_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL CHECK(length(title) BETWEEN 3 AND 120),
    body TEXT NOT NULL CHECK(length(body) BETWEEN 5 AND 4000),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_community_posts_academy ON community_posts(academy_id,created_at DESC);
  CREATE TABLE IF NOT EXISTS community_comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    post_id INTEGER NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
    author_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    body TEXT NOT NULL CHECK(length(body) BETWEEN 2 AND 1500),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_community_comments_post ON community_comments(post_id,created_at);
  CREATE TABLE IF NOT EXISTS community_reactions (
    post_id INTEGER NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reaction TEXT NOT NULL DEFAULT 'like' CHECK(reaction='like'),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY(post_id,user_id)
  );
`);

// Stage 47: personal career roadmaps and milestone progress.
db.exec(`
  CREATE TABLE IF NOT EXISTS student_career_roadmaps (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    target_role TEXT NOT NULL CHECK(length(target_role) BETWEEN 2 AND 100),
    target_date TEXT,
    current_level TEXT NOT NULL DEFAULT 'beginner' CHECK(current_level IN ('beginner','intermediate','advanced')),
    focus_skills_json TEXT NOT NULL DEFAULT '[]',
    milestones_json TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

// Stage 48: project rubrics and immutable submission revision history.
db.exec(`
  CREATE TABLE IF NOT EXISTS assignment_rubric_criteria (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    assignment_id INTEGER NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
    title TEXT NOT NULL CHECK(length(title) BETWEEN 2 AND 100),
    max_points INTEGER NOT NULL CHECK(max_points BETWEEN 1 AND 1000),
    sort_order INTEGER NOT NULL DEFAULT 0,
    UNIQUE(assignment_id, title)
  );
  CREATE INDEX IF NOT EXISTS idx_assignment_rubric_order ON assignment_rubric_criteria(assignment_id,sort_order);
  CREATE TABLE IF NOT EXISTS submission_revisions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    submission_id INTEGER NOT NULL REFERENCES assignment_submissions(id) ON DELETE CASCADE,
    revision_number INTEGER NOT NULL CHECK(revision_number > 0),
    body TEXT NOT NULL DEFAULT '',
    attachment_url TEXT NOT NULL DEFAULT '',
    submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(submission_id,revision_number)
  );
  CREATE INDEX IF NOT EXISTS idx_submission_revisions ON submission_revisions(submission_id,revision_number DESC);
  CREATE TABLE IF NOT EXISTS submission_rubric_scores (
    submission_id INTEGER NOT NULL REFERENCES assignment_submissions(id) ON DELETE CASCADE,
    criterion_id INTEGER NOT NULL REFERENCES assignment_rubric_criteria(id) ON DELETE CASCADE,
    score INTEGER NOT NULL CHECK(score >= 0),
    PRIMARY KEY(submission_id,criterion_id)
  );
`);


// Stage 49: instructor-approved student project showcase.
db.exec(`
  CREATE TABLE IF NOT EXISTS project_showcases (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    submission_id INTEGER NOT NULL UNIQUE REFERENCES assignment_submissions(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    academy_id INTEGER REFERENCES academies(id) ON DELETE CASCADE,
    title TEXT NOT NULL CHECK(length(title) BETWEEN 3 AND 140),
    summary TEXT NOT NULL CHECK(length(summary) BETWEEN 30 AND 2000),
    repo_url TEXT NOT NULL DEFAULT '',
    demo_url TEXT NOT NULL DEFAULT '',
    technologies_json TEXT NOT NULL DEFAULT '[]',
    slug TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
    review_note TEXT NOT NULL DEFAULT '',
    reviewed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    reviewed_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_showcases_public ON project_showcases(academy_id,status,created_at DESC);
  CREATE TABLE IF NOT EXISTS project_showcase_votes (
    showcase_id INTEGER NOT NULL REFERENCES project_showcases(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY(showcase_id,user_id)
  );
`);


// Stage 50: employer feedback on approved student showcase projects.
db.exec(`
  CREATE TABLE IF NOT EXISTS employer_project_reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    showcase_id INTEGER NOT NULL REFERENCES project_showcases(id) ON DELETE CASCADE,
    organization_id INTEGER NOT NULL REFERENCES employer_organizations(id) ON DELETE CASCADE,
    reviewer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    technical_depth INTEGER NOT NULL CHECK(technical_depth BETWEEN 1 AND 5),
    documentation INTEGER NOT NULL CHECK(documentation BETWEEN 1 AND 5),
    presentation INTEGER NOT NULL CHECK(presentation BETWEEN 1 AND 5),
    feedback TEXT NOT NULL CHECK(length(feedback) BETWEEN 20 AND 1500),
    interest_status TEXT NOT NULL DEFAULT 'general' CHECK(interest_status IN ('general','follow_up')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(showcase_id,organization_id)
  );
  CREATE INDEX IF NOT EXISTS idx_employer_project_reviews_student ON employer_project_reviews(showcase_id,created_at DESC);
`);

// Stage 54: daily completion markers for personalized learning-coach tasks.
db.exec(`CREATE TABLE IF NOT EXISTS learning_coach_completions (id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,task_key TEXT NOT NULL CHECK(length(task_key) BETWEEN 3 AND 180),completed_on TEXT NOT NULL DEFAULT (date('now')),created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,UNIQUE(user_id,task_key,completed_on)); CREATE INDEX IF NOT EXISTS idx_learning_coach_user_day ON learning_coach_completions(user_id,completed_on);`);

// Stage 55: private, lesson-scoped conversations for the AI learning tutor.
db.exec(`CREATE TABLE IF NOT EXISTS learning_tutor_messages (id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,role TEXT NOT NULL CHECK(role IN ('user','assistant')),content TEXT NOT NULL CHECK(length(content) BETWEEN 1 AND 4000),created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP); CREATE INDEX IF NOT EXISTS idx_learning_tutor_history ON learning_tutor_messages(user_id,lesson_id,id DESC);`);


db.exec(`CREATE TABLE IF NOT EXISTS language_practice_attempts (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, language TEXT NOT NULL DEFAULT 'en', target_text TEXT NOT NULL, transcript TEXT NOT NULL, score INTEGER NOT NULL CHECK(score BETWEEN 0 AND 100), created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP); CREATE INDEX IF NOT EXISTS idx_language_practice_user ON language_practice_attempts(user_id, created_at DESC);`)


db.exec(`CREATE TABLE IF NOT EXISTS language_assessment_attempts (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, language TEXT NOT NULL, score INTEGER NOT NULL CHECK(score BETWEEN 0 AND 100), cefr_level TEXT NOT NULL, answers_json TEXT NOT NULL, result_json TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP); CREATE INDEX IF NOT EXISTS idx_language_assessment_user ON language_assessment_attempts(user_id, created_at DESC);`)


db.exec(`CREATE TABLE IF NOT EXISTS language_learning_plans (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, language TEXT NOT NULL, goal TEXT NOT NULL, current_level TEXT NOT NULL, target_level TEXT NOT NULL, weeks INTEGER NOT NULL CHECK(weeks BETWEEN 1 AND 12), plan_json TEXT NOT NULL, is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN (0,1)), created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP); CREATE INDEX IF NOT EXISTS idx_language_plans_user ON language_learning_plans(user_id,is_active,created_at DESC);`)
db.exec(`CREATE TABLE IF NOT EXISTS learning_scheduler_preferences (user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, daily_goal_minutes INTEGER NOT NULL DEFAULT 30 CHECK(daily_goal_minutes BETWEEN 10 AND 240), study_days_json TEXT NOT NULL DEFAULT '[1,2,3,4,5]', reminder_time TEXT NOT NULL DEFAULT '19:00', updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP); CREATE TABLE IF NOT EXISTS learning_study_sessions (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, duration_minutes INTEGER NOT NULL CHECK(duration_minutes BETWEEN 1 AND 600), note TEXT NOT NULL DEFAULT '', study_date TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP); CREATE INDEX IF NOT EXISTS idx_study_sessions_user_date ON learning_study_sessions(user_id,study_date DESC); CREATE TABLE IF NOT EXISTS learning_scheduler_task_completions (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, task_date TEXT NOT NULL, task_key TEXT NOT NULL, completed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(user_id,task_date,task_key));`)

// Stage 61: per-user notification preferences and idempotent reminder delivery.
db.exec(`CREATE TABLE IF NOT EXISTS notification_preferences (user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, review_reminders INTEGER NOT NULL DEFAULT 1 CHECK(review_reminders IN (0,1)), study_reminders INTEGER NOT NULL DEFAULT 1 CHECK(study_reminders IN (0,1)), assignment_reminders INTEGER NOT NULL DEFAULT 1 CHECK(assignment_reminders IN (0,1)), reminder_time TEXT NOT NULL DEFAULT '19:00', quiet_start TEXT NOT NULL DEFAULT '22:00', quiet_end TEXT NOT NULL DEFAULT '08:00', updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP); CREATE TABLE IF NOT EXISTS notification_reminder_keys (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, reminder_key TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(user_id,reminder_key)); CREATE INDEX IF NOT EXISTS idx_notification_reminder_keys_created ON notification_reminder_keys(created_at);`);
db.exec(`CREATE TABLE IF NOT EXISTS notification_delivery_preferences (user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, email_enabled INTEGER NOT NULL DEFAULT 0 CHECK(email_enabled IN (0,1)), updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP); CREATE INDEX IF NOT EXISTS idx_email_outbox_status ON email_outbox(status, created_at);`);

// Stage 64: per-user Web Push subscriptions and idempotent delivery ledger.
db.exec(`CREATE TABLE IF NOT EXISTS push_subscriptions (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, endpoint TEXT NOT NULL UNIQUE, p256dh TEXT NOT NULL, auth TEXT NOT NULL, expiration_time INTEGER, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP); CREATE INDEX IF NOT EXISTS idx_push_subscriptions_user ON push_subscriptions(user_id); CREATE TABLE IF NOT EXISTS push_notification_deliveries (id INTEGER PRIMARY KEY AUTOINCREMENT, notification_id INTEGER NOT NULL REFERENCES notifications(id) ON DELETE CASCADE, subscription_id INTEGER NOT NULL REFERENCES push_subscriptions(id) ON DELETE CASCADE, status TEXT NOT NULL DEFAULT 'sent' CHECK(status IN ('sent','failed')), last_error TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(notification_id,subscription_id)); CREATE INDEX IF NOT EXISTS idx_push_deliveries_notification ON push_notification_deliveries(notification_id);`);

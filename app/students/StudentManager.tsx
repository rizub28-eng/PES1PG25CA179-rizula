'use client';

import { useState, type ChangeEvent, type FormEvent } from 'react';
import styles from './student-manager.module.css';

/*
  Core concepts used in this project:
  1. useState  – every piece of data on the page lives in React state.
  2. Forms     – controlled inputs with validation before submit.
  3. CRUD      – create, read, update and delete on client-side state only.
  Records are not persisted; they reset when the page reloads (as per the brief).
*/

const COURSES = ['MCA', 'MBA', 'BCA', 'BBA', 'B.Tech CSE', 'M.Tech'];
const SEMESTERS = ['1', '2', '3', '4', '5', '6', '7', '8'];

type Student = {
  id: string;
  srn: string;
  name: string;
  course: string;
  semester: number;
  email: string;
  cgpa: number | null;
};

type FormState = {
  srn: string;
  name: string;
  course: string;
  semester: string;
  email: string;
  cgpa: string;
};

type FormErrors = Partial<Record<keyof FormState, string>>;
type SortKey = 'srn' | 'name' | 'course' | 'semester' | 'cgpa';
type Notice = { id: number; message: string; tone: 'ok' | 'warn' };

const emptyForm: FormState = { srn: '', name: '', course: '', semester: '', email: '', cgpa: '' };

// Synthetic sample records for demonstration (no real student data).
const SAMPLE_STUDENTS: Omit<Student, 'id'>[] = [
  { srn: 'PES1PG25CA001', name: 'Ananya Rao', course: 'MCA', semester: 2, email: 'ananya.rao@example.com', cgpa: 8.7 },
  { srn: 'PES1PG25CA014', name: 'Rohan Mehta', course: 'MCA', semester: 2, email: 'rohan.mehta@example.com', cgpa: 7.9 },
  { srn: 'PES1PG25BA007', name: 'Meera Iyer', course: 'MBA', semester: 1, email: '', cgpa: 9.1 },
  { srn: 'PES1UG24CS112', name: 'Karthik Nair', course: 'B.Tech CSE', semester: 4, email: 'karthik.nair@example.com', cgpa: 8.2 },
  { srn: 'PES1UG24CA045', name: 'Sneha Kulkarni', course: 'BCA', semester: 3, email: 'sneha.k@example.com', cgpa: null },
  { srn: 'PES1UG23BB019', name: 'Arjun Shetty', course: 'BBA', semester: 5, email: 'arjun.shetty@example.com', cgpa: 7.4 },
];

let idCounter = 0;
function makeId() {
  idCounter += 1;
  return `${Date.now()}-${idCounter}`;
}

function cx(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(' ');
}

function validate(form: FormState, students: Student[], editingId: string | null): FormErrors {
  const errors: FormErrors = {};

  const srn = form.srn.trim();
  if (!srn) errors.srn = 'SRN / ID is required.';
  else if (!/^[A-Za-z0-9-]{3,20}$/.test(srn)) errors.srn = 'Use 3–20 letters, digits or hyphens.';
  else if (students.some((s) => s.srn.toLowerCase() === srn.toLowerCase() && s.id !== editingId))
    errors.srn = 'This SRN / ID is already in the register.';

  const name = form.name.trim();
  if (!name) errors.name = 'Name is required.';
  else if (!/^[A-Za-z][A-Za-z .'-]{1,49}$/.test(name)) errors.name = 'Use letters only (2–50 characters).';

  if (!form.course) errors.course = 'Select a course.';
  if (!form.semester) errors.semester = 'Select a semester.';

  const email = form.email.trim();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Enter a valid email address.';

  const cgpa = form.cgpa.trim();
  if (cgpa) {
    const value = Number(cgpa);
    if (Number.isNaN(value) || value < 0 || value > 10) errors.cgpa = 'CGPA must be between 0 and 10.';
  }

  return errors;
}

export default function StudentManager() {
  const [students, setStudents] = useState<Student[]>([]);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [errors, setErrors] = useState<FormErrors>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('All');
  const [sortKey, setSortKey] = useState<SortKey>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [viewing, setViewing] = useState<Student | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  function notify(message: string, tone: Notice['tone'] = 'ok') {
    const id = Date.now();
    setNotice({ id, message, tone });
    setTimeout(() => setNotice((n) => (n && n.id === id ? null : n)), 2800);
  }

  /* ---------- Form ---------- */

  function handleChange(e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    const field = e.target.name as keyof FormState;
    const value = e.target.value;
    setForm((f) => ({ ...f, [field]: value }));
    if (errors[field]) setErrors((er) => ({ ...er, [field]: undefined }));
  }

  function resetForm() {
    setForm(emptyForm);
    setErrors({});
    setEditingId(null);
  }

  // CREATE and UPDATE
  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const found = validate(form, students, editingId);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      notify('Please correct the highlighted fields.', 'warn');
      return;
    }

    const record = {
      srn: form.srn.trim().toUpperCase(),
      name: form.name.trim(),
      course: form.course,
      semester: Number(form.semester),
      email: form.email.trim(),
      cgpa: form.cgpa.trim() ? Number(Number(form.cgpa).toFixed(2)) : null,
    };

    if (editingId) {
      setStudents((prev) => prev.map((s) => (s.id === editingId ? { ...s, ...record } : s)));
      notify(`Record for ${record.name} updated.`);
    } else {
      setStudents((prev) => [...prev, { id: makeId(), ...record }]);
      notify(`${record.name} added to the register.`);
    }
    resetForm();
  }

  function startEdit(s: Student) {
    setForm({
      srn: s.srn,
      name: s.name,
      course: s.course,
      semester: String(s.semester),
      email: s.email,
      cgpa: s.cgpa === null ? '' : String(s.cgpa),
    });
    setEditingId(s.id);
    setErrors({});
    setViewing(null);
    setConfirmDeleteId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // DELETE
  function handleDelete(id: string) {
    const removed = students.find((s) => s.id === id);
    setStudents((prev) => prev.filter((s) => s.id !== id));
    if (editingId === id) resetForm();
    setConfirmDeleteId(null);
    if (removed) notify(`${removed.name} removed from the register.`, 'warn');
  }

  function loadSamples() {
    const existing = new Set(students.map((s) => s.srn.toLowerCase()));
    const additions = SAMPLE_STUDENTS.filter((s) => !existing.has(s.srn.toLowerCase())).map((s) => ({
      ...s,
      id: makeId(),
    }));
    if (additions.length === 0) {
      notify('Sample records are already in the register.', 'warn');
      return;
    }
    setStudents((prev) => [...prev, ...additions]);
    notify(`${additions.length} sample records added.`);
  }

  function clearRegister() {
    setStudents([]);
    resetForm();
    setConfirmClear(false);
    setSearch('');
    setCourseFilter('All');
    notify('Register cleared.', 'warn');
  }

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDir('asc');
    }
  }

  /* ---------- READ: search, filter, sort ---------- */

  const courseCounts: Record<string, number> = {};
  for (const s of students) courseCounts[s.course] = (courseCounts[s.course] ?? 0) + 1;

  const activeCourse = courseFilter !== 'All' && !courseCounts[courseFilter] ? 'All' : courseFilter;
  const query = search.trim().toLowerCase();

  const visible = students
    .filter((s) => activeCourse === 'All' || s.course === activeCourse)
    .filter(
      (s) =>
        !query ||
        s.name.toLowerCase().includes(query) ||
        s.srn.toLowerCase().includes(query) ||
        s.course.toLowerCase().includes(query)
    )
    .sort((a, b) => {
      const dir = sortDir === 'asc' ? 1 : -1;
      if (sortKey === 'cgpa' || sortKey === 'semester') {
        const av = a[sortKey];
        const bv = b[sortKey];
        if (av === null) return 1;
        if (bv === null) return -1;
        return (av - bv) * dir;
      }
      return a[sortKey].localeCompare(b[sortKey], undefined, { numeric: true }) * dir;
    });

  const graded = students.filter((s) => s.cgpa !== null);
  const meanCgpa = graded.length ? (graded.reduce((t, s) => t + (s.cgpa ?? 0), 0) / graded.length).toFixed(2) : '—';
  const topStudent = graded.reduce<Student | null>((best, s) => (!best || (s.cgpa ?? 0) > (best.cgpa ?? 0) ? s : best), null);
  const editingStudent = students.find((s) => s.id === editingId);

  const sortMark = (key: SortKey) =>
    sortKey === key ? <span className={styles.sortMark}>{sortDir === 'asc' ? '↑' : '↓'}</span> : null;

  /* ---------- Field helper ---------- */

  function fieldClass(name: keyof FormState) {
    return cx(styles.input, errors[name] && styles.invalid);
  }

  return (
    <div className={styles.page}>
      <div className={styles.shell}>
        <header className={styles.masthead}>
          <div className={styles.mastTop}>
            <span>Department of Computer Applications</span>
            <span>Student Profile Management System</span>
          </div>
          <h1 className={styles.title}>Student Register</h1>
          <p className={styles.lede}>Add, review, amend and remove student records.</p>
        </header>

        <dl className={styles.figures}>
          <div className={styles.figure}>
            <dt>Enrolled</dt>
            <dd>{String(students.length).padStart(2, '0')}</dd>
          </div>
          <div className={styles.figure}>
            <dt>Courses</dt>
            <dd>{String(Object.keys(courseCounts).length).padStart(2, '0')}</dd>
          </div>
          <div className={styles.figure}>
            <dt>Mean CGPA</dt>
            <dd>{meanCgpa}</dd>
          </div>
          <div className={styles.figure}>
            <dt>Highest CGPA</dt>
            <dd>
              {topStudent?.cgpa != null ? topStudent.cgpa.toFixed(2) : '—'}
              {topStudent && <span className={styles.figureNote}>{topStudent.name}</span>}
            </dd>
          </div>
        </dl>

        <div className={styles.layout}>
          {/* ---------------- Entry form ---------------- */}
          <form
            className={cx(styles.entry, editingId && styles.entryEditing)}
            onSubmit={handleSubmit}
            noValidate
            aria-label={editingId ? 'Edit student' : 'Add student'}
          >
            <div className={styles.sectionHead}>
              <h2>{editingId ? 'Edit student' : 'Add student'}</h2>
            </div>
            {editingStudent && (
              <p className={styles.editingNote}>
                Editing <strong>{editingStudent.name}</strong> ({editingStudent.srn})
              </p>
            )}

            <div className={styles.field}>
              <label htmlFor="srn">
                SRN / ID<span className={styles.req}>*</span>
              </label>
              <input
                id="srn"
                name="srn"
                value={form.srn}
                onChange={handleChange}
                placeholder="PES1PG25CA001"
                autoComplete="off"
                className={fieldClass('srn')}
                aria-invalid={!!errors.srn}
              />
              {errors.srn && <p className={styles.fieldError}>{errors.srn}</p>}
            </div>

            <div className={styles.field}>
              <label htmlFor="name">
                Full name<span className={styles.req}>*</span>
              </label>
              <input
                id="name"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Ananya Rao"
                autoComplete="off"
                className={fieldClass('name')}
                aria-invalid={!!errors.name}
              />
              {errors.name && <p className={styles.fieldError}>{errors.name}</p>}
            </div>

            <div className={styles.pair}>
              <div className={styles.field}>
                <label htmlFor="course">
                  Course<span className={styles.req}>*</span>
                </label>
                <select
                  id="course"
                  name="course"
                  value={form.course}
                  onChange={handleChange}
                  className={fieldClass('course')}
                  aria-invalid={!!errors.course}
                >
                  <option value="">Select</option>
                  {COURSES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                {errors.course && <p className={styles.fieldError}>{errors.course}</p>}
              </div>

              <div className={styles.field}>
                <label htmlFor="semester">
                  Semester<span className={styles.req}>*</span>
                </label>
                <select
                  id="semester"
                  name="semester"
                  value={form.semester}
                  onChange={handleChange}
                  className={fieldClass('semester')}
                  aria-invalid={!!errors.semester}
                >
                  <option value="">Select</option>
                  {SEMESTERS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                {errors.semester && <p className={styles.fieldError}>{errors.semester}</p>}
              </div>
            </div>

            <div className={styles.field}>
              <label htmlFor="email">
                Email <span className={styles.opt}>optional</span>
              </label>
              <input
                id="email"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                placeholder="name@example.com"
                autoComplete="off"
                className={fieldClass('email')}
                aria-invalid={!!errors.email}
              />
              {errors.email && <p className={styles.fieldError}>{errors.email}</p>}
            </div>

            <div className={styles.field}>
              <label htmlFor="cgpa">
                CGPA <span className={styles.opt}>optional · 0–10</span>
              </label>
              <input
                id="cgpa"
                name="cgpa"
                type="number"
                step="0.01"
                min="0"
                max="10"
                value={form.cgpa}
                onChange={handleChange}
                placeholder="8.50"
                className={fieldClass('cgpa')}
                aria-invalid={!!errors.cgpa}
              />
              {errors.cgpa && <p className={styles.fieldError}>{errors.cgpa}</p>}
            </div>

            <div className={styles.formActions}>
              <button type="submit" className={styles.primaryBtn}>
                {editingId ? 'Save changes' : 'Add student'}
              </button>
              <button type="button" className={styles.textBtn} onClick={resetForm}>
                {editingId ? 'Cancel' : 'Clear form'}
              </button>
            </div>
          </form>

          {/* ---------------- Register ---------------- */}
          <section className={styles.register} aria-label="Student list">
            <div className={styles.sectionHead}>
              <h2>Register</h2>
              {students.length > 0 && (
                <span className={styles.count}>
                  {visible.length} of {students.length} shown
                </span>
              )}
              <button type="button" className={cx(styles.textBtn, styles.pushRight)} onClick={loadSamples}>
                Load sample records
              </button>
            </div>

            <div className={styles.controls}>
              <input
                className={styles.search}
                type="search"
                placeholder="Search by name, ID or course"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search students"
              />
              {students.length > 0 && (
                <div className={styles.tabs} role="group" aria-label="Filter by course">
                  {['All', ...COURSES.filter((c) => courseCounts[c])].map((c) => (
                    <button
                      key={c}
                      type="button"
                      className={cx(styles.tab, activeCourse === c && styles.tabActive)}
                      aria-pressed={activeCourse === c}
                      onClick={() => setCourseFilter(c)}
                    >
                      {c}
                      <span className={styles.tabCount}>{c === 'All' ? students.length : courseCounts[c]}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {students.length === 0 ? (
              <div className={styles.empty}>
                <p className={styles.emptyTitle}>The register is empty.</p>
                <p className={styles.emptyText}>Add a student using the form, or load a few sample records.</p>
                <button type="button" className={styles.textBtn} onClick={loadSamples}>
                  Load sample records
                </button>
              </div>
            ) : visible.length === 0 ? (
              <div className={styles.empty}>
                <p className={styles.emptyTitle}>No matching students.</p>
                <p className={styles.emptyText}>
                  Nothing matches {query ? <>&ldquo;{search.trim()}&rdquo;</> : 'this filter'}
                  {activeCourse !== 'All' ? ` in ${activeCourse}` : ''}.
                </p>
                <button
                  type="button"
                  className={styles.textBtn}
                  onClick={() => {
                    setSearch('');
                    setCourseFilter('All');
                  }}
                >
                  Clear search
                </button>
              </div>
            ) : (
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>
                        <button type="button" className={styles.sortBtn} onClick={() => toggleSort('srn')}>
                          ID{sortMark('srn')}
                        </button>
                      </th>
                      <th>
                        <button type="button" className={styles.sortBtn} onClick={() => toggleSort('name')}>
                          Name{sortMark('name')}
                        </button>
                      </th>
                      <th>
                        <button type="button" className={styles.sortBtn} onClick={() => toggleSort('course')}>
                          Course{sortMark('course')}
                        </button>
                      </th>
                      <th className={styles.num}>
                        <button type="button" className={styles.sortBtn} onClick={() => toggleSort('semester')}>
                          Sem{sortMark('semester')}
                        </button>
                      </th>
                      <th className={styles.num}>
                        <button type="button" className={styles.sortBtn} onClick={() => toggleSort('cgpa')}>
                          CGPA{sortMark('cgpa')}
                        </button>
                      </th>
                      <th className={styles.actionCol}>Edit</th>
                      <th className={styles.actionCol}>Delete</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((s) => (
                      <tr key={s.id} className={cx(s.id === editingId && styles.editingRow)}>
                        <td className={styles.idCell}>{s.srn}</td>
                        <td>
                          <button
                            type="button"
                            className={styles.nameLink}
                            onClick={() => setViewing(s)}
                            title="View full record"
                          >
                            {s.name}
                          </button>
                        </td>
                        <td>{s.course}</td>
                        <td className={styles.num}>{s.semester}</td>
                        <td className={styles.num}>
                          {s.cgpa !== null ? s.cgpa.toFixed(2) : <span className={styles.dash}>—</span>}
                        </td>
                        <td className={styles.actionCol}>
                          <button type="button" className={styles.linkBtn} onClick={() => startEdit(s)}>
                            Edit
                          </button>
                        </td>
                        <td className={styles.actionCol}>
                          {confirmDeleteId === s.id ? (
                            <span className={styles.confirm}>
                              Sure?
                              <button
                                type="button"
                                className={cx(styles.linkBtn, styles.linkDanger, styles.strong)}
                                onClick={() => handleDelete(s.id)}
                              >
                                Yes
                              </button>
                              <button type="button" className={styles.linkBtn} onClick={() => setConfirmDeleteId(null)}>
                                No
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              className={cx(styles.linkBtn, styles.linkDanger)}
                              onClick={() => setConfirmDeleteId(s.id)}
                            >
                              Delete
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className={styles.registerFoot}>
              <span>Records are kept in memory and reset when the page is reloaded.</span>
              {students.length > 0 &&
                (confirmClear ? (
                  <span className={styles.confirm}>
                    Clear all records?
                    <button
                      type="button"
                      className={cx(styles.linkBtn, styles.linkDanger, styles.strong)}
                      onClick={clearRegister}
                    >
                      Yes, clear
                    </button>
                    <button type="button" className={styles.linkBtn} onClick={() => setConfirmClear(false)}>
                      Keep
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    className={cx(styles.linkBtn, styles.linkDanger)}
                    onClick={() => setConfirmClear(true)}
                  >
                    Clear register
                  </button>
                ))}
            </div>
          </section>
        </div>
      </div>

      {/* ---------------- Record view (READ one) ---------------- */}
      {viewing && (
        <div className={styles.backdrop} onClick={() => setViewing(null)}>
          <aside
            className={styles.drawer}
            role="dialog"
            aria-modal="true"
            aria-labelledby="record-name"
            onClick={(e) => e.stopPropagation()}
          >
            <p className={styles.kicker}>Student record</p>
            <h2 id="record-name" className={styles.drawerName}>
              {viewing.name}
            </h2>
            <p className={styles.drawerId}>{viewing.srn}</p>
            <dl className={styles.record}>
              <div>
                <dt>Course</dt>
                <dd>{viewing.course}</dd>
              </div>
              <div>
                <dt>Semester</dt>
                <dd>{viewing.semester}</dd>
              </div>
              <div>
                <dt>CGPA</dt>
                <dd>{viewing.cgpa !== null ? viewing.cgpa.toFixed(2) : 'Not recorded'}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{viewing.email || 'Not recorded'}</dd>
              </div>
            </dl>
            <div className={styles.formActions}>
              <button type="button" className={styles.primaryBtn} onClick={() => startEdit(viewing)}>
                Edit record
              </button>
              <button type="button" className={styles.textBtn} onClick={() => setViewing(null)}>
                Close
              </button>
            </div>
          </aside>
        </div>
      )}

      {notice && (
        <div key={notice.id} className={cx(styles.notice, notice.tone === 'warn' && styles.noticeWarn)} role="status">
          {notice.message}
        </div>
      )}
    </div>
  );
}

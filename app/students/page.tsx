import StudentManager from './StudentManager';

export const metadata = {
  title: 'Student Manager | Student Profile Management System',
  description: 'Add, view, edit, delete and search student records.',
};

export default function StudentsPage() {
  return (
    <main>
      <StudentManager />
    </main>
  );
}

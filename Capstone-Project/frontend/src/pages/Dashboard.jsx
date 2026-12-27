import { useEffect, useState } from 'react';
import api, { errorMessage } from '../api/axiosClient.js';
import { useAuth } from '../context/AuthContext.jsx';
import StatusMessage from '../components/StatusMessage.jsx';
export default function Dashboard() {
  const { user, isAdmin } = useAuth();
  const [students, setStudents] = useState([]);
  const [courseCount, setCourseCount] = useState(0);
  const [marksCount, setMarksCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const load = async () => {
    setLoading(true); setError('');
    try {
      const [s, c, m, n] = await Promise.all([
        api.get('/api/students'), api.get('/api/courses'),
        api.get('/api/marks'), api.get('/api/marks/notifications'),
      ]);
      setStudents(s.data); setCourseCount(c.data.length);
      setMarksCount(m.data.length); setNotifications(n.data.slice(0, 5));
    } catch (err) { setError(errorMessage(err)); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);
  const handleSearch = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const url = search.trim()
        ? `/api/students/search?name=${encodeURIComponent(search.trim())}`
        : '/api/students';
      const { data } = await api.get(url);
      setStudents(data);
    } catch (err) { setError(errorMessage(err)); }
  };
  const handleDelete = async (id) => {
    if (!window.confirm('Delete this student?')) return;
    try {
      await api.delete(`/api/students/${id}`);
      setSuccess('Student deleted.');
      await load();
    } catch (err) { setError(errorMessage(err, 'Delete failed (ADMIN role required).')); }
  };
  const showCourse = async (id) => {
    try {
      const { data } = await api.get(`/api/students/${id}/course`);
      window.alert(`Course: ${data.courseName} (${data.courseCode}) - source: ${data.source}`);
    } catch (err) { setError(errorMessage(err, 'Could not load course for this student.')); }
  };
  return (
    <>
      <h1>Student Dashboard</h1>
      <p className="muted">Welcome, {user.username} ({user.role})</p>
      <StatusMessage loading={loading} error={error} success={success} />
      <div className="grid">
        <div className="card"><div className="stat">{students.length}</div>Students shown</div>
        <div className="card"><div className="stat">{courseCount}</div>Courses</div>
        <div className="card"><div className="stat">{marksCount}</div>Marks records</div>
      </div>
      <div className="card">
        <h2>Students</h2>
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: '0.5rem' }}>
          <input placeholder="Search by name" value={search}
            onChange={(e) => setSearch(e.target.value)} />
          <button type="submit">Search</button>
        </form>
        {students.length === 0 && !loading ? <p className="muted">No students found.</p> : (
          <table>
            <thead><tr><th>ID</th><th>Name</th><th>Department</th><th>Email</th>
              <th>Marks</th><th>Actions</th></tr></thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.studentId}>
                  <td>{s.studentId}</td><td>{s.studentName}</td><td>{s.department}</td>
                  <td>{s.email}</td><td>{s.marks}</td>
                  <td>
                    <button type="button" className="secondary"
                      onClick={() => showCourse(s.studentId)}>Course</button>
                    {isAdmin && <button type="button" className="danger"
                      onClick={() => handleDelete(s.studentId)}>Delete</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <div className="card">
        <h2>Latest registration notifications (Kafka)</h2>
        {notifications.length === 0
          ? <p className="muted">No notifications yet. Register a student to publish an event.</p>
          : <ul>{notifications.map((n) => <li key={n.id}>{n.message}</li>)}</ul>}
      </div>
    </>
  );
}

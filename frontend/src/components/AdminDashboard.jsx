import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('classes');
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [students, setStudents] = useState([]);
  const navigate = useNavigate();

  const api = axios.create({
    baseURL: 'http://localhost:5001/api/admin',
    headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
  });

  const fetchData = async () => {
    try {
      const [clsRes, subRes, trRes, stRes] = await Promise.all([
        api.get('/classes'),
        api.get('/subjects'),
        api.get('/teachers'),
        api.get('/students')
      ]);
      setClasses(clsRes.data);
      setSubjects(subRes.data);
      setTeachers(trRes.data);
      setStudents(stRes.data);
    } catch (err) {
      if (err.response?.status === 401 || err.response?.status === 403) {
        localStorage.clear();
        navigate('/');
      }
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleLogout = () => {
    localStorage.clear();
    navigate('/');
  };

  const handleCreateClass = async (e) => {
    e.preventDefault();
    const name = e.target.name.value;
    await api.post('/classes', { name });
    e.target.reset();
    fetchData();
  };

  const handleCreateSubject = async (e) => {
    e.preventDefault();
    const name = e.target.name.value;
    const class_id = e.target.class_id.value;
    await api.post('/subjects', { name, class_id });
    e.target.reset();
    fetchData();
  };

  const handleCreateUser = async (e, type) => {
    e.preventDefault();
    const name = e.target.name.value;
    const username = e.target.username.value;
    const class_id = e.target.class_id ? e.target.class_id.value : null;

    try {
      const endpoint = type === 'teacher' ? '/teachers' : '/students';
      const payload = type === 'teacher' ? { name, username } : { name, username, class_id };
      const res = await api.post(endpoint, payload);
      alert(`Created ${type}!\nUsername: ${res.data.username}\nPIN: ${res.data.plainPassword}\nPlease save this PIN!`);
      e.target.reset();
      fetchData();
    } catch (err) {
      alert('Error creating user');
    }
  };

  const handleAssignTeacher = async (e) => {
    e.preventDefault();
    const teacher_id = e.target.teacher_id.value;
    const subject_id = e.target.subject_id.value;
    try {
      await api.post('/teacher-assignments', { teacher_id, subject_id });
      alert('Teacher assigned successfully!');
      e.target.reset();
    } catch (err) {
      alert('Error assigning teacher');
    }
  };

  return (
    <div className="container">
      <header className="dashboard-header card">
        <h1 className="title" style={{marginBottom: 0}}>Admin Dashboard</h1>
        <button className="logout-btn" onClick={handleLogout}>Logout</button>
      </header>

      <div className="flex gap-4 mb-4">
        {['classes', 'subjects', 'teachers', 'students', 'assignments'].map(tab => (
          <button 
            key={tab}
            className={`btn ${activeTab === tab ? 'btn-primary' : ''}`}
            onClick={() => setActiveTab(tab)}
            style={activeTab !== tab ? {background: 'white', color: 'var(--text)', border: '1px solid var(--border)'} : {}}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      <div className="card">
        {activeTab === 'classes' && (
          <div className="grid grid-cols-2">
            <div>
              <h2 className="subtitle">Classes List</h2>
              <table>
                <thead><tr><th>ID</th><th>Name</th></tr></thead>
                <tbody>
                  {classes.map(c => <tr key={c.id}><td>{c.id}</td><td>{c.name}</td></tr>)}
                </tbody>
              </table>
            </div>
            <div>
              <h2 className="subtitle">Add Class</h2>
              <form onSubmit={handleCreateClass}>
                <div className="form-group">
                  <label className="form-label">Class Name</label>
                  <input type="text" name="name" className="form-input" required />
                </div>
                <button type="submit" className="btn btn-primary">Create</button>
              </form>
            </div>
          </div>
        )}

        {activeTab === 'subjects' && (
          <div className="grid grid-cols-2">
            <div>
              <h2 className="subtitle">Subjects List</h2>
              <table>
                <thead><tr><th>ID</th><th>Name</th><th>Class</th></tr></thead>
                <tbody>
                  {subjects.map(s => <tr key={s.id}><td>{s.id}</td><td>{s.name}</td><td>{s.class_name}</td></tr>)}
                </tbody>
              </table>
            </div>
            <div>
              <h2 className="subtitle">Add Subject</h2>
              <form onSubmit={handleCreateSubject}>
                <div className="form-group">
                  <label className="form-label">Subject Name</label>
                  <input type="text" name="name" className="form-input" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Class</label>
                  <select name="class_id" className="form-select" required>
                    <option value="">Select a class</option>
                    {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <button type="submit" className="btn btn-primary">Create</button>
              </form>
            </div>
          </div>
        )}

        {activeTab === 'teachers' && (
          <div className="grid grid-cols-2">
            <div>
              <h2 className="subtitle">Teachers List</h2>
              <table>
                <thead><tr><th>Name</th><th>Username</th></tr></thead>
                <tbody>
                  {teachers.map(t => <tr key={t.id}><td>{t.name}</td><td>{t.username}</td></tr>)}
                </tbody>
              </table>
            </div>
            <div>
              <h2 className="subtitle">Add Teacher</h2>
              <form onSubmit={(e) => handleCreateUser(e, 'teacher')}>
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <input type="text" name="name" className="form-input" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Username</label>
                  <input type="text" name="username" className="form-input" required />
                </div>
                <button type="submit" className="btn btn-primary">Create (Generates PIN)</button>
              </form>
            </div>
          </div>
        )}

        {activeTab === 'students' && (
          <div className="grid grid-cols-2">
            <div>
              <h2 className="subtitle">Students List</h2>
              <table>
                <thead><tr><th>Name</th><th>Username</th><th>Class</th></tr></thead>
                <tbody>
                  {students.map(s => <tr key={s.id}><td>{s.name}</td><td>{s.username}</td><td>{s.class_name}</td></tr>)}
                </tbody>
              </table>
            </div>
            <div>
              <h2 className="subtitle">Add Student</h2>
              <form onSubmit={(e) => handleCreateUser(e, 'student')}>
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <input type="text" name="name" className="form-input" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Username</label>
                  <input type="text" name="username" className="form-input" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Class</label>
                  <select name="class_id" className="form-select" required>
                    <option value="">Select a class</option>
                    {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <button type="submit" className="btn btn-primary">Create (Generates PIN)</button>
              </form>
            </div>
          </div>
        )}

        {activeTab === 'assignments' && (
          <div>
            <h2 className="subtitle">Assign Teacher to Subject</h2>
            <form onSubmit={handleAssignTeacher} style={{maxWidth: '500px'}}>
              <div className="form-group">
                <label className="form-label">Teacher</label>
                <select name="teacher_id" className="form-select" required>
                  <option value="">Select a teacher</option>
                  {teachers.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Subject</label>
                <select name="subject_id" className="form-select" required>
                  <option value="">Select a subject</option>
                  {subjects.map(s => <option key={s.id} value={s.id}>{s.name} ({s.class_name})</option>)}
                </select>
              </div>
              <button type="submit" className="btn btn-primary">Assign</button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;

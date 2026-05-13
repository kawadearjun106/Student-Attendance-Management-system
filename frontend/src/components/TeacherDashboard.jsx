import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const TeacherDashboard = () => {
  const [assignments, setAssignments] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [activeTab, setActiveTab] = useState('mark');
  const [reportData, setReportData] = useState([]);
  const navigate = useNavigate();

  const api = axios.create({
    baseURL: 'http://localhost:5001/api/teacher',
    headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
  });

  useEffect(() => {
    fetchAssignments();
  }, []);

  const fetchAssignments = async () => {
    try {
      const res = await api.get('/assignments');
      setAssignments(res.data);
    } catch (err) {
      if (err.response?.status === 401 || err.response?.status === 403) {
        localStorage.clear();
        navigate('/');
      }
    }
  };

  useEffect(() => {
    if (selectedSubject) {
      if (activeTab === 'mark') {
        fetchStudentsAndAttendance();
      } else if (activeTab === 'report') {
        fetchReport();
      }
    }
  }, [selectedSubject, date, activeTab]);

  const fetchReport = async () => {
    try {
      const res = await api.get(`/report?subject_id=${selectedSubject}`);
      const sorted = res.data.sort((a, b) => b.percentage - a.percentage);
      setReportData(sorted);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchStudentsAndAttendance = async () => {
    try {
      const studentRes = await api.get(`/students?subject_id=${selectedSubject}`);
      setStudents(studentRes.data);

      const attRes = await api.get(`/attendance?subject_id=${selectedSubject}&date=${date}`);
      
      const attMap = {};
      studentRes.data.forEach(s => { attMap[s.id] = 'ABSENT'; }); // default
      attRes.data.forEach(a => { attMap[a.student_id] = a.status; });
      setAttendance(attMap);
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate('/');
  };

  const toggleAttendance = (studentId) => {
    setAttendance(prev => ({
      ...prev,
      [studentId]: prev[studentId] === 'PRESENT' ? 'ABSENT' : 'PRESENT'
    }));
  };

  const submitAttendance = async () => {
    const data = students.map(s => ({
      student_id: s.id,
      status: attendance[s.id]
    }));
    try {
      await api.post('/attendance', { subject_id: selectedSubject, date, attendance_data: data });
      alert('Attendance saved successfully!');
    } catch (err) {
      alert('Failed to save attendance');
    }
  };

  return (
    <div className="container">
      <header className="dashboard-header card">
        <h1 className="title" style={{marginBottom: 0}}>Teacher Dashboard</h1>
        <button className="logout-btn" onClick={handleLogout}>Logout</button>
      </header>

      <div className="card mb-4">
        <div className="flex gap-4 items-center">
          <div className="form-group" style={{marginBottom: 0, flex: 1}}>
            <label className="form-label">Select Subject</label>
            <select 
              className="form-select" 
              value={selectedSubject} 
              onChange={e => setSelectedSubject(e.target.value)}
            >
              <option value="">-- Select --</option>
              {assignments.map(a => (
                <option key={a.subject_id} value={a.subject_id}>
                  {a.subject_name} ({a.class_name})
                </option>
              ))}
            </select>
          </div>
          <div className="form-group" style={{marginBottom: 0, flex: 1}}>
            <label className="form-label">Date</label>
            <input 
              type="date" 
              className="form-input" 
              value={date} 
              onChange={e => setDate(e.target.value)}
            />
          </div>
        </div>
      </div>

      {selectedSubject && (
        <div className="flex gap-4 mb-4">
          <button 
            className={`btn ${activeTab === 'mark' ? 'btn-primary' : ''}`}
            style={activeTab !== 'mark' ? { background: '#374151', color: 'white' } : {}}
            onClick={() => setActiveTab('mark')}
          >
            Mark Attendance
          </button>
          <button 
            className={`btn ${activeTab === 'report' ? 'btn-primary' : ''}`}
            style={activeTab !== 'report' ? { background: '#374151', color: 'white' } : {}}
            onClick={() => setActiveTab('report')}
          >
            View Report
          </button>
        </div>
      )}

      {selectedSubject && activeTab === 'mark' && (
        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <h2 className="subtitle" style={{marginBottom: 0}}>Mark Attendance</h2>
            <button className="btn btn-primary" onClick={submitAttendance}>Save Attendance</button>
          </div>
          
          {students.length === 0 ? (
            <p className="text-center text-light">No students found for this subject/class.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Student Name</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {students.map(s => (
                  <tr key={s.id}>
                    <td>{s.name}</td>
                    <td>
                      <span className={`badge ${attendance[s.id] === 'PRESENT' ? 'badge-present' : 'badge-absent'}`}>
                        {attendance[s.id]}
                      </span>
                    </td>
                    <td>
                      <button 
                        className={`btn ${attendance[s.id] === 'PRESENT' ? 'btn-danger' : 'btn-primary'}`}
                        style={{padding: '0.5rem 1rem', fontSize: '0.875rem'}}
                        onClick={() => toggleAttendance(s.id)}
                      >
                        Mark {attendance[s.id] === 'PRESENT' ? 'Absent' : 'Present'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {selectedSubject && activeTab === 'report' && (
        <div className="card">
          <h2 className="subtitle mb-4">Attendance Report</h2>
          {reportData.length === 0 ? (
            <p className="text-center text-light">No data available for this subject.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Student Name</th>
                  <th>Present / Total</th>
                  <th>Percentage</th>
                </tr>
              </thead>
              <tbody>
                {reportData.map(s => {
                  const isLow = s.percentage < 75;
                  return (
                    <tr key={s.student_id} style={isLow ? { backgroundColor: 'rgba(239, 68, 68, 0.1)' } : {}}>
                      <td style={isLow ? { color: '#EF4444', fontWeight: 600 } : {}}>{s.student_name}</td>
                      <td>{s.present_classes} / {s.total_classes}</td>
                      <td>
                        <span className={`badge ${isLow ? 'badge-absent' : 'badge-present'}`}>
                          {s.percentage}%
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
};

export default TeacherDashboard;

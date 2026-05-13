import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const StudentDashboard = () => {
  const [attendance, setAttendance] = useState([]);
  const [subjectsSummary, setSubjectsSummary] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const navigate = useNavigate();

  const api = axios.create({
    baseURL: 'http://localhost:5001/api/student',
    headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
  });

  useEffect(() => {
    fetchAttendance();
  }, []);

  const fetchAttendance = async () => {
    try {
      const attRes = await api.get('/attendance');
      setAttendance(attRes.data);
      
      const sumRes = await api.get('/subjects-summary');
      setSubjectsSummary(sumRes.data);
    } catch (err) {
      if (err.response?.status === 401 || err.response?.status === 403) {
        localStorage.clear();
        navigate('/');
      }
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate('/');
  };

  return (
    <div className="container">
      <header className="dashboard-header card">
        <h1 className="title" style={{marginBottom: 0}}>Student Dashboard</h1>
        <button className="logout-btn" onClick={handleLogout}>Logout</button>
      </header>

      {!selectedSubject ? (
        <>
          <h2 className="subtitle mb-4">My Subjects</h2>
          <div className="grid grid-cols-3 gap-4 mb-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))' }}>
            {subjectsSummary.map(sub => (
              <div 
                key={sub.subject_id} 
                className="card" 
                style={{ cursor: 'pointer', transition: 'transform 0.2s' }}
                onClick={() => setSelectedSubject(sub)}
                onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-5px)'}
                onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
              >
                <h3 className="subtitle text-center mb-2">{sub.subject_name}</h3>
                <div className="text-center" style={{fontSize: '2.5rem', fontWeight: 700, color: sub.percentage < 75 ? '#EF4444' : '#10B981'}}>
                  {sub.percentage}%
                </div>
                <div className="text-center text-light mt-2">
                  {sub.present_classes} / {sub.total_classes} Classes Attended
                </div>
              </div>
            ))}
            {subjectsSummary.length === 0 && (
              <div className="col-span-3 text-center text-light">No subjects found.</div>
            )}
          </div>
        </>
      ) : (
        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <h2 className="subtitle" style={{marginBottom: 0}}>{selectedSubject.subject_name} - Attendance History</h2>
            <button className="btn" style={{background: '#374151', color: 'white'}} onClick={() => setSelectedSubject(null)}>Back to Subjects</button>
          </div>
          
          {attendance.filter(a => a.subject_name === selectedSubject.subject_name).length === 0 ? (
            <p className="text-center text-light mt-4">No attendance records found for this subject.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {attendance
                  .filter(a => a.subject_name === selectedSubject.subject_name)
                  .map((record, idx) => {
                    const dateObj = new Date(record.date);
                    const formattedDate = dateObj.toLocaleDateString();
                    return (
                      <tr key={idx}>
                        <td>{formattedDate}</td>
                        <td>
                          <span className={`badge ${record.status === 'PRESENT' ? 'badge-present' : 'badge-absent'}`}>
                            {record.status}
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

export default StudentDashboard;

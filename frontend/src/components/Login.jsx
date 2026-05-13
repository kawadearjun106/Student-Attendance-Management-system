import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post('http://localhost:5001/api/auth/login', {
        username,
        password
      });

      localStorage.setItem('token', res.data.token);
      localStorage.setItem('role', res.data.user.role);

      if (res.data.user.role === 'ADMIN') navigate('/admin');
      if (res.data.user.role === 'TEACHER') navigate('/teacher');
      if (res.data.user.role === 'STUDENT') navigate('/student');
    } catch (err) {
      setError('Invalid credentials');
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="card auth-card">
        <h1 className="title text-center">Attendance Plus</h1>
        <p className="subtitle text-center mb-4">Sign in to your account</p>

        {error && <div className="text-danger mb-4 text-center">{error}</div>}

        <form onSubmit={handleLogin}>
          <div className="form-group">
            <label className="form-label">Username</label>
            <input
              type="text"
              className="form-input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              placeholder="e.g. admin"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Password/PIN</label>
            <input
              type="password"
              className="form-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="4-digit PIN"
            />
          </div>
          <button type="submit" className="btn btn-primary btn-block mt-4">
            Sign In
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;

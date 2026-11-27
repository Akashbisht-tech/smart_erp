
import { useState } from "react";
import api from "../services/api";
import { useNavigate, Link } from "react-router-dom";

function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    role: "student",
  });

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleRegister = async (e) => {
    e.preventDefault();

    try {
      setError("");
      setSuccess("");
      setLoading(true);

      const data = await api.post("/auth/register", form);

      setSuccess(data.message || "Registration successful!");

      setTimeout(() => navigate("/login"), 1200);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-box">
        <h1>Smart ERP</h1>
        <h2>Create Account</h2>

        <form onSubmit={handleRegister}>
          <label>Full Name</label>
          <input name="name" value={form.name} onChange={handleChange}
            placeholder="Enter name" required />

          <label>Email</label>
          <input type="email" name="email" value={form.email}
            onChange={handleChange} placeholder="Enter email" required />

          <label>Password</label>
          <input type="password" name="password" value={form.password}
            onChange={handleChange} placeholder="Create password"
            minLength={6} required />

          <label>Phone</label>
          <input name="phone" value={form.phone} onChange={handleChange}
            placeholder="Enter phone number" />

          <label>Role</label>
          <select name="role" value={form.role} onChange={handleChange}>
            <option value="student">Student</option>
            <option value="faculty">Faculty</option>
          </select>

          {error && <p style={{ color: "red" }}>{error}</p>}
          {success && <p style={{ color: "green" }}>{success}</p>}

          <button type="submit" disabled={loading}>
            {loading ? "Creating Account..." : "Register"}
          </button>
        </form>

        <p>
          Already registered? <Link to="/login">Login</Link>
        </p>
      </div>
    </div>
  );
}

export default Register;

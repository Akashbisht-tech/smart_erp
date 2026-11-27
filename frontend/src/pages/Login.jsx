
import { useState } from "react";
import api from "../services/api";
import { useAuth } from "../context/useAuth";
import { useNavigate } from "react-router-dom";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

    const { login } = useAuth();
    const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();

    try {
      setError("");
      setLoading(true);

      const data = await api.post("/auth/login", {
        email,
        password,
      });

      login(data);

        const role = JSON.parse(
        atob(data.accessToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))
        ).role;

        if (role === "student") navigate("/student");
        else if (role === "faculty") navigate("/faculty");
        else if (role === "admin") navigate("/admin");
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
        <p>Welcome back! Please login to your account.</p>

        <form onSubmit={handleLogin}>
          <label>Email Address</label>
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label>Password</label>
          <input
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {error && <p style={{ color: "red" }}>{error}</p>}

          <button type="submit" disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <p className="login-footer">
          Smart ERP Portal | College Management System
        </p>
      </div>
    </div>
  );
}

export default Login;

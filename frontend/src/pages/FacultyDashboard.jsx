
import { useAuth } from "../context/useAuth";

function FacultyDashboard() {
  const { user, logout } = useAuth();

  return (
    <div>
      <h1>Faculty Dashboard</h1>
      <h2>Welcome, Faculty!</h2>

      <p>User ID: {user?.id}</p>
      <p>Role: {user?.role}</p>

      <button onClick={logout}>Logout</button>
    </div>
  );
}

export default FacultyDashboard;

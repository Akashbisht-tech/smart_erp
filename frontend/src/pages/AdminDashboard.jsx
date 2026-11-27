
import { useAuth } from "../context/useAuth";

function AdminDashboard() {
  const { user, logout } = useAuth();

  return (
    <div>
      <h1>Admin Dashboard</h1>
      <h2>Welcome, Admin!</h2>

      <p>User ID: {user?.id}</p>
      <p>Role: {user?.role}</p>

      <button onClick={logout}>Logout</button>
    </div>
  );
}

export default AdminDashboard;

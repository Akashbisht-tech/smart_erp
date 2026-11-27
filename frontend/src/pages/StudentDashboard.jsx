
import { useEffect, useState } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import { useAuth } from "../context/useAuth";
import api from "../services/api";

function StudentDashboard() {
  const { user } = useAuth();

  const [student, setStudent] = useState(null);
  const [attendance, setAttendance] = useState(null);
  const [performance, setPerformance] = useState(null);
  const [pendingAssignments, setPendingAssignments] = useState(0);
  const [noticeCount] = useState("--");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setLoading(true);
        setError("");

        // Student details
        const studentResponse = await api.get("/student/dashboard");
        setStudent(studentResponse.student);

        // Attendance
        try {
          const response = await api.get(
            "/attendance/student-attendance-percentage"
          );
          setAttendance(response.data || response);
        } catch (err) {
          console.log("Attendance error:", err.message);
        }

        // Performance
        try {
          const response = await api.get("/marks/getPerformance");
          setPerformance(response);
        } catch (err) {
          console.log("Performance error:", err.message);
        }

        // Assignments
        const assignmentResponse = await api.get("/assignments/list");

        const assignments = assignmentResponse.assignments || [];

        let pendingCount = 0;

        for (const assignment of assignments) {
          const statusResponse = await api.get(
            `/assignments/status/${assignment._id}`
          );

          if (statusResponse.status === "pending") {
            pendingCount++;
          }
        }

        setPendingAssignments(pendingCount);

      } catch (err) {
        console.error("Dashboard error:", err);
        setError(err.message || "Unable to load dashboard");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  const studentName = student?.name || user?.name || "Student";

  const attendancePercentage =
    attendance?.attendancePercentage ??
    attendance?.percentage ??
    attendance?.attendancePercent ??
    null;

  const averageMarks = performance?.overallPercentage;

  if (loading) {
    return (
      <DashboardLayout>
        <h2>Loading your dashboard...</h2>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="dashboard-header">
        <div>
          <h1>Student Dashboard</h1>
          <p>Welcome back! Here's your academic overview.</p>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="dashboard-welcome">
        <h2>Welcome, {studentName}!</h2>
        <p>Manage your academic activities from one place.</p>

        <p>Role: {user?.role}</p>
        <p>Student ID: {student?.studentId || "Not available"}</p>
        <p>Roll Number: {student?.rollNumber || "Not available"}</p>
        <p>Semester: {student?.semester || "Not available"}</p>
      </div>

      <div className="dashboard-cards">
        <div className="dashboard-card">
          <h3>Attendance</h3>
          <h2>
            {attendancePercentage != null
              ? `${attendancePercentage}%`
              : "--"}
          </h2>
          <p>Overall attendance</p>
        </div>

        <div className="dashboard-card">
          <h3>Average Marks</h3>
          <h2>
            {averageMarks != null ? `${averageMarks}%` : "--"}
          </h2>
          <p>Academic performance</p>
        </div>

        <div className="dashboard-card">
          <h3>Assignments</h3>
          <h2>{pendingAssignments}</h2>
          <p>Pending assignments</p>
        </div>

        <div className="dashboard-card">
          <h3>Notices</h3>
          <h2>{noticeCount}</h2>
          <p>Latest announcements</p>
        </div>
      </div>
    </DashboardLayout>
  );
}

export default StudentDashboard;

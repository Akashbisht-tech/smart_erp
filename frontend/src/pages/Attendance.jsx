
import { useEffect, useState } from "react";
import api from "../services/api";
import DashboardLayout from "../layouts/DashboardLayout";

function Attendance() {
  const [records, setRecords] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchAttendance() {
      try {
        setLoading(true);
        setError("");

        const results = await Promise.allSettled([
          api.get("/attendance/student-attendance"),
          api.get("/attendance/student-attendance-percentage"),
        ]);

        if (results[0].status === "fulfilled") {
          setRecords(results[0].value.attendance || []);
        } else if (
          !results[0].reason.message.includes("no attendance record found")
        ) {
          throw results[0].reason;
        }

        if (results[1].status === "fulfilled") {
          setSubjects(results[1].value.attendance || []);
        } else if (
          !results[1].reason.message.includes("no attendance record found")
        ) {
          throw results[1].reason;
        }
      } catch (err) {
        setError(err.message || "Unable to load attendance");
      } finally {
        setLoading(false);
      }
    }

    fetchAttendance();
  }, []);

  const totalPresent = subjects.reduce(
    (sum, item) => sum + item.present,
    0
  );

  const totalClasses = subjects.reduce(
    (sum, item) => sum + item.total,
    0
  );

  const overallPercentage =
    totalClasses > 0
      ? ((totalPresent / totalClasses) * 100).toFixed(2)
      : "0.00";

  return (
    <DashboardLayout>
      <div className="dashboard-header">
        <h1>My Attendance</h1>
        <p>Track your attendance and subject-wise performance.</p>
      </div>

      {loading ? (
        <p>Loading attendance...</p>
      ) : error ? (
        <p className="attendance-error">{error}</p>
      ) : (
        <>
          <div className="attendance-summary">
            <div className="dashboard-card">
              <h3>Overall Attendance</h3>
              <h2>{overallPercentage}%</h2>
            </div>

            <div className="dashboard-card">
              <h3>Present Classes</h3>
              <h2>{totalPresent}</h2>
            </div>

            <div className="dashboard-card">
              <h3>Total Classes</h3>
              <h2>{totalClasses}</h2>
            </div>
          </div>

          <h2 className="attendance-section-title">
            Subject-wise Attendance
          </h2>

          {subjects.length === 0 ? (
            <p>No subject attendance data available yet.</p>
          ) : (
            <div className="attendance-table-wrapper">
              <table className="attendance-table">
                <thead>
                  <tr>
                    <th>Subject</th>
                    <th>Present</th>
                    <th>Total</th>
                    <th>Percentage</th>
                  </tr>
                </thead>
                <tbody>
                  {subjects.map((item, index) => (
                    <tr key={index}>
                      <td>{item.subject}</td>
                      <td>{item.present}</td>
                      <td>{item.total}</td>
                      <td>
                        <span
                          className={
                            item.percentage < 75
                              ? "attendance-low"
                              : "attendance-good"
                          }
                        >
                          {item.percentage.toFixed(2)}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <h2 className="attendance-section-title">
            Attendance History
          </h2>

          {records.length === 0 ? (
            <p>No attendance records available yet.</p>
          ) : (
            <div className="attendance-table-wrapper">
              <table className="attendance-table">
                <thead>
                  <tr>
                    <th>Subject</th>
                    <th>Teacher</th>
                    <th>Date</th>
                    <th>Lecture</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((item, index) => (
                    <tr key={index}>
                      <td>{item.subject}</td>
                      <td>{item.teacher}</td>
                      <td>
                        {new Date(item.date).toLocaleDateString()}
                      </td>
                      <td>{item.lectureNumber}</td>
                      <td>{item.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  );
}

export default Attendance;

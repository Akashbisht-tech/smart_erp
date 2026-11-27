import { Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { useAuth } from "./auth/AuthContext";
import { HOME_BY_ROLE } from "./auth/roles";
import AppShell from "./layouts/AppShell";
import { Empty, Loader } from "./components/ui";

import Login from "./pages/common/Login";
import Notices from "./pages/common/Notices";
import Notifications from "./pages/common/Notifications";

import StudentDashboard from "./pages/student/Dashboard";
import StudentAttendance from "./pages/student/Attendance";
import StudentMarks from "./pages/student/Marks";
import StudentTimetable from "./pages/student/Timetable";
import StudentAssignments from "./pages/student/Assignments";
import Assistant from "./pages/student/Assistant";

import FacultyDashboard from "./pages/faculty/Dashboard";
import MarkAttendance from "./pages/faculty/MarkAttendance";
import EnterMarks from "./pages/faculty/EnterMarks";
import FacultyAssignments from "./pages/faculty/Assignments";
import FacultyTimetable from "./pages/faculty/Timetable";

import AdminDashboard from "./pages/admin/Dashboard";
import AdminUsers from "./pages/admin/Users";
import AdminStudents from "./pages/admin/Students";
import AdminFaculty from "./pages/admin/Faculty";
import AdminDepartments from "./pages/admin/Departments";
import AdminSubjects from "./pages/admin/Subjects";
import AdminTimetable from "./pages/admin/Timetable";

function RequireAuth({ roles }) {
  const { status, user } = useAuth();
  const location = useLocation();
  if (status === "loading") return <div style={{ height: "100vh", display: "grid" }}><Loader /></div>;
  if (status !== "authed") return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (roles && !roles.includes(user.role)) return <Navigate to={HOME_BY_ROLE[user.role] || "/login"} replace />;
  return <Outlet />;
}

function Home() {
  const { user } = useAuth();
  return <Navigate to={HOME_BY_ROLE[user.role] || "/login"} replace />;
}

function NotFound() {
  return (
    <div className="card">
      <Empty icon="search" title="Page not found">That page doesn't exist.</Empty>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          <Route index element={<Home />} />
          <Route path="notices" element={<Notices />} />
          <Route path="notifications" element={<Notifications />} />

          <Route element={<RequireAuth roles={["student"]} />}>
            <Route path="student" element={<StudentDashboard />} />
            <Route path="student/attendance" element={<StudentAttendance />} />
            <Route path="student/marks" element={<StudentMarks />} />
            <Route path="student/timetable" element={<StudentTimetable />} />
            <Route path="student/assignments" element={<StudentAssignments />} />
            <Route path="student/assistant" element={<Assistant />} />
          </Route>

          <Route element={<RequireAuth roles={["faculty"]} />}>
            <Route path="faculty" element={<FacultyDashboard />} />
            <Route path="faculty/attendance" element={<MarkAttendance />} />
            <Route path="faculty/marks" element={<EnterMarks />} />
            <Route path="faculty/assignments" element={<FacultyAssignments />} />
            <Route path="faculty/timetable" element={<FacultyTimetable />} />
          </Route>

          <Route element={<RequireAuth roles={["admin"]} />}>
            <Route path="admin" element={<AdminDashboard />} />
            <Route path="admin/users" element={<AdminUsers />} />
            <Route path="admin/students" element={<AdminStudents />} />
            <Route path="admin/faculty" element={<AdminFaculty />} />
            <Route path="admin/departments" element={<AdminDepartments />} />
            <Route path="admin/subjects" element={<AdminSubjects />} />
            <Route path="admin/timetable" element={<AdminTimetable />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
    </Routes>
  );
}

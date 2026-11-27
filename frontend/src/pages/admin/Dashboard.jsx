import { Link } from "react-router-dom";
import { useApi } from "../../api/useApi";
import Icon from "../../components/Icon";
import { Badge, Card, Empty, ErrorState, Loader, StatTile, fmtDate } from "../../components/ui";

const ACTIONS = [
  { to: "/admin/students", icon: "grad", title: "Add a student" },
  { to: "/admin/faculty", icon: "briefcase", title: "Add a faculty member" },
  { to: "/admin/subjects", icon: "book", title: "Create a subject" },
  { to: "/admin/timetable", icon: "calendar", title: "Schedule a class" },
  { to: "/notices", icon: "megaphone", title: "Publish a notice" },
];

export default function AdminDashboard() {
  const { data, loading, error, reload } = useApi({
    users: "/admin/users",
    students: "/admin/students",
    faculty: "/admin/faculty",
    departments: "/admin/departments",
    subjects: "/admin/getAllSubjects",
  });

  if (loading) return <Loader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const users = data.users.users || [];
  const students = data.students.students || [];
  const faculty = data.faculty.faculty || [];
  const departments = data.departments.departments || [];
  const subjects = data.subjects.subjects || [];
  const admins = users.filter((u) => u.role === "admin").length;
  const orphanStudents = users.filter((u) => u.role === "student").length - students.length;
  const orphanFaculty = users.filter((u) => u.role === "faculty").length - faculty.length;
  const recent = [...users].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 6);
  const noDept = subjects.filter((s) => !s.departmentId).length;

  return (
    <>
      <div className="hero">
        <div>
          <h1>Administration</h1>
          <p>Manage people, departments, subjects and schedules.</p>
        </div>
      </div>

      <div className="grid grid-4" style={{ marginBottom: 16 }}>
        <StatTile label="Students" value={students.length} icon="grad" sub={`${students.filter((s) => s.status === "active").length} active`} />
        <StatTile label="Faculty" value={faculty.length} icon="briefcase" sub={`${admins} admin account${admins === 1 ? "" : "s"}`} />
        <StatTile label="Departments" value={departments.length} icon="building" sub={`${departments.filter((d) => d.isActive !== false).length} active`} />
        <StatTile label="Subjects" value={subjects.length} icon="book" sub={`${subjects.reduce((s, x) => s + (x.credits || 0), 0)} total credits`} />
      </div>

      <div className="grid grid-main">
        <div className="stack">
          {(orphanStudents > 0 || orphanFaculty > 0 || noDept > 0) && (
            <Card title="Needs attention">
              <div className="stack" style={{ gap: 10 }}>
                {orphanStudents > 0 && <div className="row"><Badge tone="warning">{orphanStudents}</Badge> student account(s) have no student profile — they can't use the student pages.</div>}
                {orphanFaculty > 0 && <div className="row"><Badge tone="warning">{orphanFaculty}</Badge> faculty account(s) have no faculty profile.</div>}
                {noDept > 0 && <div className="row"><Badge tone="warning">{noDept}</Badge> subject(s) have no department — faculty can't create assignments for them.</div>}
              </div>
            </Card>
          )}

          <Card title="Recently added users" flush action={<Link to="/admin/users" className="btn btn-ghost btn-sm">All users <Icon name="arrowRight" /></Link>}>
            {recent.length ? (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Name</th><th>Role</th><th>Joined</th></tr></thead>
                  <tbody>
                    {recent.map((u) => (
                      <tr key={u._id}>
                        <td><div className="cell-main">{u.name}</div><div className="cell-sub">{u.email}</div></td>
                        <td><Badge tone={u.role === "admin" ? "critical" : u.role === "faculty" ? "accent" : undefined} icon={false}>{u.role}</Badge></td>
                        <td className="tabular">{fmtDate(u.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty icon="users">No users yet.</Empty>
            )}
          </Card>

          <Card title="Departments" flush action={<Link to="/admin/departments" className="btn btn-ghost btn-sm">Manage <Icon name="arrowRight" /></Link>}>
            {departments.length ? (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Code</th><th>Name</th><th className="num">Students</th><th className="num">Faculty</th><th className="num">Subjects</th></tr></thead>
                  <tbody>
                    {departments.map((d) => (
                      <tr key={d._id}>
                        <td className="mono">{d.code}</td>
                        <td className="cell-main">{d.name}</td>
                        <td className="num">{students.filter((s) => s.departmentId?._id === d._id).length}</td>
                        <td className="num">{faculty.filter((f) => f.departmentId?._id === d._id).length}</td>
                        <td className="num">{subjects.filter((s) => s.departmentId === d._id).length}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty icon="building">No departments yet.</Empty>
            )}
          </Card>
        </div>

        <Card title="Quick actions">
          <div className="stack" style={{ gap: 10 }}>
            {ACTIONS.map((a) => (
              <Link key={a.to} to={a.to} className="row" style={{ padding: 12, border: "1px solid var(--border)", borderRadius: 12, color: "inherit", textDecoration: "none", flexWrap: "nowrap" }}>
                <span className="stat-icon"><Icon name={a.icon} /></span>
                <span style={{ flex: 1, fontWeight: 600 }}>{a.title}</span>
                <Icon name="arrowRight" size={16} />
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}

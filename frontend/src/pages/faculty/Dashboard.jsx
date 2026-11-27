import { Link } from "react-router-dom";
import { useApi } from "../../api/useApi";
import { useAuth } from "../../auth/AuthContext";
import Icon from "../../components/Icon";
import { Card, Empty, ErrorState, Loader, StatTile } from "../../components/ui";
import { SlotCard } from "../../components/WeekTimetable";
import { todayName } from "../../components/days";

const ACTIONS = [
  { to: "/faculty/attendance", icon: "clipboard", title: "Mark attendance", text: "Record today's lecture" },
  { to: "/faculty/marks", icon: "award", title: "Enter marks", text: "Publish assessment scores" },
  { to: "/faculty/assignments", icon: "file", title: "New assignment", text: "Set work for a class" },
  { to: "/notices", icon: "megaphone", title: "Post a notice", text: "Announce to students" },
];

export default function FacultyDashboard() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useApi({
    subjects: "/faculty/subjects",
    timetable: "/timetable/faculty",
  });

  if (loading) return <Loader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const subjects = data.subjects.subjects || [];
  const week = data.timetable.timetable || [];
  const today = week.filter((s) => s.day === todayName()).sort((a, b) => a.startTime.localeCompare(b.startTime));
  const first = (user.name || "").split(" ")[0];

  return (
    <>
      <div className="hero">
        <div>
          <h1>{first ? `Good to see you, ${first}` : "Welcome back"}</h1>
          <p>{new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })} · {today.length ? `${today.length} class${today.length > 1 ? "es" : ""} today` : "No classes today"}</p>
        </div>
      </div>

      <div className="grid grid-3" style={{ marginBottom: 16 }}>
        <StatTile label="Assigned subjects" value={subjects.length} icon="book" sub={subjects.map((s) => s.code).join(", ") || "None yet"} />
        <StatTile label="Classes per week" value={week.length} icon="calendar" sub={`${new Set(week.map((w) => w.day)).size} teaching days`} />
        <StatTile label="Today" value={today.length} icon="clock" sub={today[0] ? `Next: ${today[0].startTime} ${today[0].subjectId?.code || ""}` : "Free day"} />
      </div>

      <div className="grid grid-main">
        <div className="stack">
          <Card title="Today's schedule" action={<Link to="/faculty/timetable" className="btn btn-ghost btn-sm">Full week <Icon name="arrowRight" /></Link>}>
            {today.length ? (
              <div className="stack" style={{ gap: 10 }}>
                {today.map((s) => (
                  <div key={s._id} className="row" style={{ flexWrap: "nowrap", alignItems: "stretch" }}>
                    <div style={{ flex: 1 }}><SlotCard slot={s} showFaculty={false} showClass /></div>
                    <Link to={`/faculty/attendance?subject=${s.subjectId?._id || ""}`} className="btn btn-secondary btn-sm" style={{ alignSelf: "center" }}>
                      <Icon name="clipboard" /> Attendance
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <Empty icon="calendar" title="No classes today">Enjoy the breather.</Empty>
            )}
          </Card>

          <Card title="My subjects" flush>
            {subjects.length ? (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Code</th><th>Subject</th><th>Semester</th><th>Credits</th><th>Type</th></tr></thead>
                  <tbody>
                    {subjects.map((s) => (
                      <tr key={s._id}>
                        <td className="mono">{s.code}</td>
                        <td className="cell-main">{s.name}</td>
                        <td className="tabular">{s.semester}</td>
                        <td className="tabular">{s.credits}</td>
                        <td style={{ textTransform: "capitalize" }}>{s.type}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty icon="book" title="No subjects assigned">Ask an administrator to assign subjects to you.</Empty>
            )}
          </Card>
        </div>

        <Card title="Quick actions">
          <div className="stack" style={{ gap: 10 }}>
            {ACTIONS.map((a) => (
              <Link key={a.to} to={a.to} className="row" style={{ padding: 12, border: "1px solid var(--border)", borderRadius: 12, color: "inherit", textDecoration: "none", flexWrap: "nowrap" }}>
                <span className="stat-icon"><Icon name={a.icon} /></span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600 }}>{a.title}</div>
                  <div className="muted" style={{ fontSize: 12.5 }}>{a.text}</div>
                </div>
                <Icon name="arrowRight" size={16} />
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}

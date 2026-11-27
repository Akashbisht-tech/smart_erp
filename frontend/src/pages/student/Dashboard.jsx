import { Link } from "react-router-dom";
import { useApi } from "../../api/useApi";
import Icon from "../../components/Icon";
import {
  Alert, Badge, Card, Empty, ErrorState, Loader, MeterList, StatTile,
  TONE_LABEL, attendanceTone, marksTone, pct, timeAgo,
} from "../../components/ui";

const RISK_TONE = { Low: "good", Medium: "warning", High: "critical" };

export default function StudentDashboard() {
  const { data, loading, error, reload } = useApi({
    profile: "/student/dashboard",
    summary: "/analytics/dashboard",
    attendance: ["/analytics/attendance", { emptyOn404: true }],
    marks: ["/analytics/marks", { emptyOn404: true }],
    notifications: "/notification/list",
  });

  if (loading) return <Loader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const s = data.profile.student;
  const { attendance: att, marks, risk } = data.summary;
  const subjAtt = data.attendance?.attendance || [];
  const subjMarks = data.marks?.subjects || [];
  const recent = (data.notifications.notifications || []).slice(0, 5);
  const riskTone = RISK_TONE[risk.level] || "accent";
  const hasAttendance = att.totalClasses > 0;
  const hasMarks = marks.totalMaximum > 0;

  return (
    <>
      <div className="hero">
        <div>
          <h1>Hello, {s.name.split(" ")[0]} 👋</h1>
          <p>Here's how your semester is going.</p>
        </div>
        <div className="chips-row">
          <span className="pill">ID {s.studentId}</span>
          <span className="pill">Roll {s.rollNumber}</span>
          <span className="pill">Semester {s.semester}{s.section ? ` · ${s.section}` : ""}</span>
        </div>
      </div>

      {risk.level !== "Low" && hasAttendance && (
        <div style={{ marginBottom: 16 }}>
          <Alert tone={riskTone}>
            <b>{risk.level} academic risk.</b> {risk.reasons.join(". ")}.{" "}
            <Link to="/student/assistant">Ask the assistant how to recover →</Link>
          </Alert>
        </div>
      )}

      <div className="grid grid-3" style={{ marginBottom: 16 }}>
        <StatTile
          label="Overall attendance"
          value={hasAttendance ? pct(att.percentage) : "—"}
          sub={hasAttendance ? `${att.presentClasses} of ${att.totalClasses} classes attended` : "No classes recorded yet"}
          icon="checkCircle"
          tone={hasAttendance ? attendanceTone(att.percentage) : undefined}
        />
        <StatTile
          label="Overall marks"
          value={hasMarks ? pct(marks.percentage) : "—"}
          sub={hasMarks ? `${marks.totalObtained} / ${marks.totalMaximum} marks` : "No marks published yet"}
          icon="award"
          tone={hasMarks ? marksTone(marks.percentage) : undefined}
        />
        <StatTile
          label="Academic risk"
          value={hasAttendance || hasMarks ? risk.level : "—"}
          sub={risk.reasons.length ? risk.reasons[0] : "You're on track"}
          icon="shield"
          tone={hasAttendance || hasMarks ? riskTone : undefined}
        />
      </div>

      <div className="grid grid-main">
        <div className="stack">
          <Card
            title="Attendance by subject"
            subtitle="Minimum 75% required in each subject"
            action={<Link to="/student/attendance" className="btn btn-ghost btn-sm">Details <Icon name="arrowRight" /></Link>}
          >
            {subjAtt.length ? (
              <MeterList
                threshold={75}
                items={subjAtt.map((a) => {
                  const tone = attendanceTone(a.percentage);
                  return {
                    name: a.subject,
                    sub: `${a.presentLectures}/${a.totalLectures} · ${TONE_LABEL[tone]}`,
                    pct: a.percentage,
                    tone,
                  };
                })}
              />
            ) : (
              <Empty icon="checkCircle" title="No attendance yet">Your attendance will appear once faculty start marking it.</Empty>
            )}
          </Card>

          <Card
            title="Marks by subject"
            action={<Link to="/student/marks" className="btn btn-ghost btn-sm">Details <Icon name="arrowRight" /></Link>}
          >
            {subjMarks.length ? (
              <MeterList
                legend={false}
                items={subjMarks.map((m, i) => {
                  const tone = marksTone(m.percentage);
                  return {
                    name: subjMarks.filter((x) => x.subject === m.subject).length > 1 ? `${m.subject} #${i + 1}` : m.subject,
                    sub: `${m.marksObtained}/${m.maxMarks} · ${m.performance}`,
                    pct: m.percentage,
                    tone,
                  };
                })}
              />
            ) : (
              <Empty icon="award" title="No marks yet">Marks will show here once they're published.</Empty>
            )}
          </Card>
        </div>

        <div className="stack">
          <Card title="Profile">
            <dl style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "10px 16px", margin: 0 }}>
              <dt className="muted">Email</dt><dd style={{ margin: 0, overflowWrap: "anywhere" }}>{s.email}</dd>
              <dt className="muted">Phone</dt><dd style={{ margin: 0 }}>{s.phone || "—"}</dd>
              <dt className="muted">Admitted</dt><dd style={{ margin: 0 }}>{s.admissionYear}</dd>
              <dt className="muted">Status</dt>
              <dd style={{ margin: 0 }}><Badge tone={s.status === "active" ? "good" : "warning"}>{s.status}</Badge></dd>
            </dl>
          </Card>

          <Card
            title="Recent alerts"
            flush
            action={<Link to="/notifications" className="btn btn-ghost btn-sm">All <Icon name="arrowRight" /></Link>}
          >
            {recent.length ? (
              <div className="list">
                {recent.map((n) => (
                  <div key={n._id} className={`list-item ${n.isRead ? "" : "unread"}`}>
                    <div className="list-icon accent"><Icon name="bell" /></div>
                    <div className="list-main">
                      <div className="list-title">{n.title}</div>
                      <div className="list-text">{n.message}</div>
                      <div className="list-meta">{timeAgo(n.createdAt)}</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <Empty icon="bell">You're all caught up.</Empty>
            )}
          </Card>

          <Link to="/student/assistant" className="card" style={{ display: "block", padding: 18, textDecoration: "none", color: "inherit" }}>
            <div className="row">
              <span className="stat-icon"><Icon name="sparkle" /></span>
              <div style={{ flex: 1 }}>
                <h3>Ask the AI assistant</h3>
                <p className="muted" style={{ fontSize: 13 }}>"How many classes can I miss?"</p>
              </div>
              <Icon name="arrowRight" size={18} />
            </div>
          </Link>
        </div>
      </div>
    </>
  );
}

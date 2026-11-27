import { useMemo, useState } from "react";
import { useApi } from "../../api/useApi";
import {
  Badge, Card, Empty, ErrorState, Field, Loader, MeterList, PageHeader, Select,
  TONE_LABEL, attendanceTone, fmtDate, pct,
} from "../../components/ui";

const STATUS_TONE = { present: "good", late: "warning", absent: "critical", excused: "accent" };

export default function StudentAttendance() {
  const { data, loading, error, reload } = useApi({
    summary: ["/analytics/attendance", { emptyOn404: true }],
    log: ["/attendance/student-attendance", { emptyOn404: true }],
  });
  const [subject, setSubject] = useState("");
  const [status, setStatus] = useState("");

  const log = useMemo(
    () => [...(data?.log?.attendance || [])].sort((a, b) => new Date(b.date) - new Date(a.date)),
    [data]
  );
  const filtered = log.filter((r) => (!subject || r.subject === subject) && (!status || r.status === status));

  if (loading) return <Loader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const summary = data.summary?.attendance || [];
  const subjects = [...new Set(log.map((r) => r.subject))];

  if (!summary.length && !log.length) {
    return (
      <>
        <PageHeader title="Attendance" />
        <div className="card"><Empty icon="checkCircle" title="No attendance recorded yet">Once your faculty mark attendance, it will show up here.</Empty></div>
      </>
    );
  }

  const total = summary.reduce((s, a) => s + a.totalLectures, 0);
  const present = summary.reduce((s, a) => s + a.presentLectures, 0);

  return (
    <>
      <PageHeader
        title="Attendance"
        subtitle={`Overall ${pct(total ? (present / total) * 100 : 0)} · ${present} of ${total} lectures attended`}
      />

      <div className="grid grid-main" style={{ marginBottom: 16 }}>
        <Card title="Subject-wise" subtitle="You need at least 75% in every subject">
          <MeterList
            threshold={75}
            items={summary.map((a) => {
              const tone = attendanceTone(a.percentage);
              return { name: a.subject, sub: TONE_LABEL[tone], pct: a.percentage, tone };
            })}
          />
        </Card>
        <Card title="Summary table" flush>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Subject</th><th className="num">Attended</th><th className="num">%</th></tr>
              </thead>
              <tbody>
                {summary.map((a) => (
                  <tr key={a.subject}>
                    <td className="cell-main">{a.subject}</td>
                    <td className="num">{a.presentLectures}/{a.totalLectures}</td>
                    <td className="num">
                      <Badge tone={attendanceTone(a.percentage)}>{pct(a.percentage)}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <Card title="Attendance log" subtitle={`${filtered.length} record${filtered.length === 1 ? "" : "s"}`} flush>
        <div className="toolbar" style={{ padding: "0 20px" }}>
          <Field label="Subject">
            <Select value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="All subjects" options={subjects} />
          </Field>
          <Field label="Status">
            <Select value={status} onChange={(e) => setStatus(e.target.value)} placeholder="Any status" options={["present", "absent", "late", "excused"]} />
          </Field>
        </div>
        {filtered.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Date</th><th>Subject</th><th>Lecture</th><th>Faculty</th><th>Status</th></tr>
              </thead>
              <tbody>
                {filtered.map((r, i) => (
                  <tr key={i}>
                    <td className="tabular">{fmtDate(r.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</td>
                    <td className="cell-main">{r.subject}</td>
                    <td className="tabular">{r.lectureNumber ?? "—"}</td>
                    <td className="mono">{r.teacher}</td>
                    <td><Badge tone={STATUS_TONE[r.status]} icon={false}>{r.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty icon="search">No records match these filters.</Empty>
        )}
      </Card>
    </>
  );
}

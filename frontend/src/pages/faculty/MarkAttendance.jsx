import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../../api/client";
import Icon from "../../components/Icon";
import {
  Alert, Button, Card, Empty, ErrorState, Field, Input, Loader, PageHeader, SearchBox, Select,
  todayISO, useToast,
} from "../../components/ui";
import { useRoster } from "./useRoster";

const STATUSES = [
  { key: "present", label: "P", title: "Present" },
  { key: "absent", label: "A", title: "Absent" },
  { key: "late", label: "L", title: "Late" },
  { key: "excused", label: "E", title: "Excused" },
];

export default function MarkAttendance() {
  const [params] = useSearchParams();
  const [subjectId, setSubjectId] = useState(params.get("subject") || "");
  const [date, setDate] = useState(todayISO());
  const [lecture, setLecture] = useState(1);
  const { subjects, subjectsLoading, subjectsError, students, rosterLoading, rosterError } = useRoster(subjectId);

  if (subjectsLoading) return <Loader />;
  if (subjectsError) return <ErrorState error={subjectsError} />;

  return (
    <>
      <PageHeader title="Mark attendance" subtitle="Everyone starts as present — tap to change, then save." />

      {subjects.length === 0 ? (
        <div className="card"><Empty icon="book" title="No subjects assigned">An administrator needs to assign subjects to you first.</Empty></div>
      ) : (
        <>
          <Card>
            <div className="toolbar" style={{ marginBottom: 0 }}>
              <Field label="Subject" htmlFor="subj">
                <Select id="subj" value={subjectId} onChange={(e) => setSubjectId(e.target.value)} placeholder="Select a subject"
                  options={subjects.map((s) => ({ value: s._id, label: `${s.code} — ${s.name} (Sem ${s.semester})` }))} />
              </Field>
              <Field label="Date" htmlFor="date">
                <Input id="date" type="date" value={date} max={todayISO()} onChange={(e) => setDate(e.target.value)} />
              </Field>
              <Field label="Lecture #" htmlFor="lec">
                <Input id="lec" type="number" min={1} max={12} value={lecture} onChange={(e) => setLecture(e.target.value)} style={{ width: 100 }} />
              </Field>
            </div>
          </Card>

          <div style={{ height: 16 }} />

          {!subjectId ? (
            <div className="card"><Empty icon="clipboard" title="Pick a subject">The class roster will load here.</Empty></div>
          ) : rosterLoading ? (
            <Loader />
          ) : rosterError ? (
            <ErrorState error={rosterError} />
          ) : students.length === 0 ? (
            <div className="card"><Empty icon="users" title="No students found">No active students match this subject's semester and department.</Empty></div>
          ) : (
            // keyed: changing subject / date / lecture remounts with fresh state
            <AttendanceRoster key={`${subjectId}|${date}|${lecture}`} students={students} subjectId={subjectId} date={date} lecture={lecture} />
          )}
        </>
      )}
    </>
  );
}

function AttendanceRoster({ students, subjectId, date, lecture }) {
  const [marks, setMarks] = useState(() => Object.fromEntries(students.map((s) => [s._id, "present"])));
  const [results, setResults] = useState({});
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const counts = useMemo(() => {
    const c = { present: 0, absent: 0, late: 0, excused: 0 };
    Object.values(marks).forEach((v) => c[v]++);
    return c;
  }, [marks]);

  const visible = students.filter((s) =>
    `${s.name} ${s.rollNumber} ${s.studentId}`.toLowerCase().includes(query.toLowerCase())
  );
  const setAll = (status) => setMarks(Object.fromEntries(students.map((s) => [s._id, status])));
  const allSaved = students.every((s) => results[s._id]?.ok);

  async function save() {
    setBusy(true);
    const next = { ...results };
    for (const s of students) {
      if (next[s._id]?.ok) continue;
      try {
        await api.post("/attendance/mark", {
          studentId: s._id,
          subjectId,
          date,
          status: marks[s._id],
          lectureNumber: Number(lecture),
        });
        next[s._id] = { ok: true };
      } catch (err) {
        const dup = /duplicate|E11000/i.test(err.message);
        next[s._id] = { ok: false, msg: dup ? "Already marked for this lecture" : err.message };
      }
      setResults({ ...next });
    }
    setBusy(false);
    const ok = students.filter((s) => next[s._id]?.ok).length;
    const failed = students.length - ok;
    toast(failed ? `${ok} saved, ${failed} failed — see rows marked in red` : `Attendance saved for ${ok} students`, failed ? "critical" : "good");
  }

  return (
    <Card
      title={`Roster · ${students.length} students`}
      subtitle={`${counts.present} present · ${counts.absent} absent · ${counts.late} late · ${counts.excused} excused`}
      action={
        <div className="row">
          <Button variant="secondary" size="sm" onClick={() => setAll("present")} disabled={busy}>All present</Button>
          <Button variant="secondary" size="sm" onClick={() => setAll("absent")} disabled={busy}>All absent</Button>
        </div>
      }
      flush
    >
      <div style={{ padding: "0 20px 12px" }}>
        <SearchBox value={query} onChange={setQuery} placeholder="Search name or roll no." />
      </div>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Roll</th><th>Student</th><th>Status</th><th style={{ width: 40 }}><span className="sr-only">Result</span></th></tr></thead>
          <tbody>
            {visible.map((s) => {
              const r = results[s._id];
              return (
                <tr key={s._id}>
                  <td className="mono">{s.rollNumber}</td>
                  <td>
                    <div className="cell-main">{s.name || s.studentId}</div>
                    <div className="cell-sub">{s.studentId}{s.section ? ` · Sec ${s.section}` : ""}</div>
                    {r && !r.ok && <div style={{ color: "var(--critical-ink)", fontSize: 12.5 }}>{r.msg}</div>}
                  </td>
                  <td>
                    <div className="seg" role="radiogroup" aria-label={`Status for ${s.name}`}>
                      {STATUSES.map((st) => (
                        <button key={st.key} type="button" title={st.title} role="radio" aria-checked={marks[s._id] === st.key}
                          disabled={r?.ok || busy}
                          className={`${marks[s._id] === st.key ? "on" : ""} ${st.key}`}
                          onClick={() => setMarks((m) => ({ ...m, [s._id]: st.key }))}>
                          {st.label}
                        </button>
                      ))}
                    </div>
                  </td>
                  <td>
                    {r && (
                      <span className={`result-dot ${r.ok ? "good" : "critical"}`}>
                        <Icon name={r.ok ? "checkCircle" : "xCircle"} title={r.ok ? "Saved" : "Failed"} />
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="row-between" style={{ padding: "14px 20px", borderTop: "1px solid var(--border)" }}>
        {allSaved ? <Alert tone="good">All attendance for this lecture is saved.</Alert> : <span className="muted">P = present · A = absent · L = late · E = excused</span>}
        <Button icon="check" onClick={save} loading={busy} disabled={allSaved}>
          {Object.keys(results).length ? "Retry failed" : "Save attendance"}
        </Button>
      </div>
    </Card>
  );
}

import { useState } from "react";
import { api } from "../../api/client";
import Icon from "../../components/Icon";
import {
  Button, Card, Empty, ErrorState, Field, Input, Loader, PageHeader, Select, useToast,
} from "../../components/ui";
import { useRoster } from "./useRoster";

function suggestGrade(p) {
  if (p >= 90) return "O";
  if (p >= 80) return "A+";
  if (p >= 70) return "A";
  if (p >= 60) return "B+";
  if (p >= 50) return "B";
  if (p >= 40) return "C";
  return "F";
}

export default function EnterMarks() {
  const [subjectId, setSubjectId] = useState("");
  const [maxMarks, setMaxMarks] = useState(100);
  const { subjects, subjectsLoading, subjectsError, students, rosterLoading, rosterError } = useRoster(subjectId);

  if (subjectsLoading) return <Loader />;
  if (subjectsError) return <ErrorState error={subjectsError} />;

  return (
    <>
      <PageHeader title="Enter marks" subtitle="Leave a row blank to skip that student. Grades are suggested automatically." />

      {subjects.length === 0 ? (
        <div className="card"><Empty icon="book" title="No subjects assigned">An administrator needs to assign subjects to you first.</Empty></div>
      ) : (
        <>
          <Card>
            <div className="toolbar" style={{ marginBottom: 0 }}>
              <Field label="Subject" htmlFor="subj">
                <Select id="subj" value={subjectId} onChange={(e) => setSubjectId(e.target.value)} placeholder="Select a subject"
                  options={subjects.map((s) => ({ value: s._id, label: `${s.code} — ${s.name}` }))} />
              </Field>
              <Field label="Maximum marks" htmlFor="max">
                <Input id="max" type="number" min={1} value={maxMarks} onChange={(e) => setMaxMarks(e.target.value)} style={{ width: 140 }} />
              </Field>
            </div>
          </Card>
          <div style={{ height: 16 }} />

          {!subjectId ? (
            <div className="card"><Empty icon="award" title="Pick a subject">The class roster will load here.</Empty></div>
          ) : rosterLoading ? (
            <Loader />
          ) : rosterError ? (
            <ErrorState error={rosterError} />
          ) : students.length === 0 ? (
            <div className="card"><Empty icon="users" title="No students found" /></div>
          ) : (
            // keyed: switching subject remounts with a clean sheet
            <MarksRoster key={subjectId} students={students} subjectId={subjectId} max={Number(maxMarks) || 0} />
          )}
        </>
      )}
    </>
  );
}

function MarksRoster({ students, subjectId, max }) {
  const [rows, setRows] = useState({});
  const [results, setResults] = useState({});
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const update = (id, patch) => setRows((r) => ({ ...r, [id]: { ...r[id], ...patch } }));
  const filled = students.filter((s) => rows[s._id]?.marks !== undefined && rows[s._id]?.marks !== "");
  const invalid = filled.filter((s) => Number(rows[s._id].marks) > max || Number(rows[s._id].marks) < 0);

  async function save() {
    setBusy(true);
    const next = { ...results };
    for (const s of filled) {
      if (next[s._id]?.ok) continue;
      const r = rows[s._id];
      const obtained = Number(r.marks);
      try {
        await api.post("/marks/create", {
          studentId: s._id,
          subjectId,
          marksObtained: obtained,
          maxMarks: max,
          grade: r.grade || suggestGrade((obtained / max) * 100),
          remarks: r.remarks || undefined,
        });
        next[s._id] = { ok: true };
      } catch (err) {
        next[s._id] = { ok: false, msg: /duplicate|E11000/i.test(err.message) ? "Marks already entered for this subject" : err.message };
      }
      setResults({ ...next });
    }
    setBusy(false);
    const failed = filled.filter((s) => !next[s._id]?.ok).length;
    toast(failed ? `${filled.length - failed} saved, ${failed} failed` : `Marks saved for ${filled.length} students`, failed ? "critical" : "good");
  }

  const pendingCount = filled.filter((s) => !results[s._id]?.ok).length;

  return (
    <Card title={`Roster · ${students.length} students`} subtitle={`${filled.length} filled`} flush>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr><th>Roll</th><th>Student</th><th>Marks / {max}</th><th>Grade</th><th>Remarks</th><th style={{ width: 40 }}><span className="sr-only">Result</span></th></tr>
          </thead>
          <tbody>
            {students.map((s) => {
              const r = rows[s._id] || {};
              const res = results[s._id];
              const val = r.marks === undefined || r.marks === "" ? null : Number(r.marks);
              const bad = val !== null && (val > max || val < 0);
              return (
                <tr key={s._id}>
                  <td className="mono">{s.rollNumber}</td>
                  <td>
                    <div className="cell-main">{s.name || s.studentId}</div>
                    <div className="cell-sub">{s.studentId}</div>
                    {res && !res.ok && <div style={{ color: "var(--critical-ink)", fontSize: 12.5 }}>{res.msg}</div>}
                  </td>
                  <td>
                    <Input className="input-sm" type="number" min={0} max={max} step="0.5" value={r.marks ?? ""} disabled={res?.ok || busy}
                      onChange={(e) => update(s._id, { marks: e.target.value })}
                      style={{ width: 96, borderColor: bad ? "var(--critical)" : undefined }}
                      aria-invalid={bad} aria-label={`Marks for ${s.name}`} />
                  </td>
                  <td>
                    <Input className="input-sm" value={r.grade ?? ""} disabled={res?.ok || busy}
                      placeholder={val !== null && max ? suggestGrade((val / max) * 100) : "—"}
                      onChange={(e) => update(s._id, { grade: e.target.value })} style={{ width: 70 }} aria-label="Grade" />
                  </td>
                  <td>
                    <Input className="input-sm" value={r.remarks ?? ""} disabled={res?.ok || busy} placeholder="Optional"
                      onChange={(e) => update(s._id, { remarks: e.target.value })} style={{ minWidth: 140 }} aria-label="Remarks" />
                  </td>
                  <td>
                    {res && (
                      <span className={`result-dot ${res.ok ? "good" : "critical"}`}>
                        <Icon name={res.ok ? "checkCircle" : "xCircle"} title={res.ok ? "Saved" : "Failed"} />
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
        <span style={{ color: invalid.length ? "var(--critical-ink)" : "var(--text-3)" }}>
          {invalid.length ? `${invalid.length} row(s) exceed the maximum of ${max}` : "Marks are visible to students as soon as they're saved."}
        </span>
        <Button icon="check" onClick={save} loading={busy} disabled={!pendingCount || invalid.length > 0 || !max}>
          Save {pendingCount || ""} marks
        </Button>
      </div>
    </Card>
  );
}

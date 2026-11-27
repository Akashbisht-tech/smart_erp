import { useState } from "react";
import { api } from "../../api/client";
import { useApi } from "../../api/useApi";
import {
  Alert, Button, Card, ErrorState, Field, Input, Loader, PageHeader, Select, useToast,
} from "../../components/ui";
import WeekTimetable from "../../components/WeekTimetable";
import { DAYS } from "../../components/days";

const EMPTY = { departmentId: "", subjectId: "", facultyId: "", semester: "1", section: "A", day: "Monday", startTime: "09:00", endTime: "10:00", room: "", type: "lecture" };

export default function AdminTimetable() {
  const { data, loading, error, reload } = useApi({
    departments: "/admin/departments",
    subjects: "/admin/getAllSubjects",
    faculty: "/admin/faculty",
  });
  const [f, setF] = useState(EMPTY);
  const [created, setCreated] = useState([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const toast = useToast();

  if (loading) return <Loader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const departments = data.departments.departments || [];
  const subjects = data.subjects.subjects || [];
  const faculty = data.faculty.faculty || [];
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  const subjectOpts = subjects
    .filter((s) => !f.departmentId || s.departmentId === f.departmentId)
    .map((s) => ({ value: s._id, label: `${s.code} — ${s.name} (Sem ${s.semester})` }));

  function pickSubject(e) {
    const s = subjects.find((x) => x._id === e.target.value);
    setF((v) => ({ ...v, subjectId: e.target.value, semester: s ? String(s.semester) : v.semester, departmentId: v.departmentId || s?.departmentId || "" }));
  }

  async function submit(e) {
    e.preventDefault();
    if (f.endTime <= f.startTime) return setErr("End time must be after start time.");
    setBusy(true);
    setErr("");
    try {
      const res = await api.post("/timetable/create", { ...f, semester: Number(f.semester), room: f.room || undefined });
      const subject = subjects.find((s) => s._id === f.subjectId);
      const fac = faculty.find((x) => x._id === f.facultyId);
      setCreated((c) => [...c, { ...res.timetable, subjectId: subject, facultyId: { facultyId: fac?.userId?.name || fac?.facultyId } }]);
      toast("Class scheduled");
      setF((v) => ({ ...v, startTime: v.endTime, endTime: addHour(v.endTime), room: v.room }));
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Timetable" subtitle="Schedule weekly classes for a semester and section" />

      <Card title="Add a class">
        <form onSubmit={submit}>
          {err && <div style={{ marginBottom: 14 }}><Alert tone="critical">{err}</Alert></div>}
          <div className="form-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
            <Field label="Department">
              <Select required value={f.departmentId} onChange={set("departmentId")} placeholder="Select…" options={departments.map((d) => ({ value: d._id, label: d.code }))} />
            </Field>
            <Field label="Subject">
              <Select required value={f.subjectId} onChange={pickSubject} placeholder="Select…" options={subjectOpts} />
            </Field>
            <Field label="Faculty">
              <Select required value={f.facultyId} onChange={set("facultyId")} placeholder="Select…" options={faculty.map((x) => ({ value: x._id, label: x.userId?.name || x.facultyId }))} />
            </Field>
            <Field label="Semester">
              <Select value={f.semester} onChange={set("semester")} options={[1, 2, 3, 4, 5, 6, 7, 8].map(String)} />
            </Field>
            <Field label="Section">
              <Input required value={f.section} onChange={set("section")} />
            </Field>
            <Field label="Day">
              <Select value={f.day} onChange={set("day")} options={DAYS} />
            </Field>
            <Field label="Start">
              <Input type="time" required value={f.startTime} onChange={set("startTime")} />
            </Field>
            <Field label="End">
              <Input type="time" required value={f.endTime} onChange={set("endTime")} />
            </Field>
            <Field label="Room (optional)">
              <Input value={f.room} onChange={set("room")} placeholder="e.g. LH-2" />
            </Field>
            <Field label="Type">
              <Select value={f.type} onChange={set("type")} options={["lecture", "lab", "tutorial"]} />
            </Field>
          </div>
          <div className="form-actions">
            <Button type="submit" icon="plus" loading={busy}>Add to timetable</Button>
          </div>
        </form>
      </Card>

      {created.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <h2 style={{ marginBottom: 12 }}>Added this session</h2>
          <WeekTimetable entries={created} showClass />
        </div>
      )}
    </>
  );
}

function addHour(t) {
  const [h, m] = t.split(":").map(Number);
  return `${String(Math.min(23, h + 1)).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

import { useState } from "react";
import { api } from "../../api/client";
import { useApi } from "../../api/useApi";
import Icon from "../../components/Icon";
import {
  Alert, Badge, Button, Empty, ErrorState, Field, Input, Loader, Modal, PageHeader, Select, Textarea,
  fmtDateTime, useToast,
} from "../../components/ui";

export default function FacultyAssignments() {
  const { data, loading, error, reload } = useApi({
    subjects: "/faculty/subjects",
    list: "/assignments/list",
  });
  const [creating, setCreating] = useState(false);

  if (loading) return <Loader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const subjects = data.subjects.subjects || [];
  const mine = new Set(subjects.map((s) => s._id));
  const list = (data.list.assignments || [])
    .filter((a) => mine.has(a.subjectId?._id))
    .sort((a, b) => new Date(b.dueDate) - new Date(a.dueDate));

  return (
    <>
      <PageHeader
        title="Assignments"
        subtitle="Assignments for the subjects you teach"
        actions={<Button icon="plus" onClick={() => setCreating(true)} disabled={!subjects.length}>New assignment</Button>}
      />

      {list.length === 0 ? (
        <div className="card">
          <Empty icon="file" title="No assignments yet" action={subjects.length > 0 && <Button icon="plus" onClick={() => setCreating(true)}>Create the first one</Button>}>
            {subjects.length ? "Set work for your students and track it here." : "You need assigned subjects before creating assignments."}
          </Empty>
        </div>
      ) : (
        <div className="grid grid-2">
          {list.map((a) => {
            const past = new Date(a.dueDate) < new Date();
            return (
              <article key={a._id} className="card assign-card">
                <div className="row-between">
                  <span className="badge outline mono">{a.subjectId?.code}</span>
                  <Badge tone={a.status === "published" ? (past ? "warning" : "good") : "accent"}>
                    {a.status === "published" && past ? "Past due" : a.status}
                  </Badge>
                </div>
                <h3 style={{ fontSize: 15 }}>{a.title}</h3>
                <p className="desc">{a.description}</p>
                <div className="list-meta" style={{ marginTop: 0 }}>
                  <span><Icon name="calendar" size={13} /> Due {fmtDateTime(a.dueDate)}</span>
                  <span>Max {a.maxMarks}</span>
                  {a.assignedTo?.name && <span>{a.assignedTo.name}</span>}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {creating && <CreateAssignment subjects={subjects} onClose={() => setCreating(false)} onCreated={() => { setCreating(false); reload(); }} />}
    </>
  );
}

function CreateAssignment({ subjects, onClose, onCreated }) {
  const [f, setF] = useState({ subjectId: "", title: "", description: "", dueDate: "", maxMarks: 10, status: "published" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const toast = useToast();
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const subject = subjects.find((s) => s._id === f.subjectId);

  async function submit(e) {
    e.preventDefault();
    if (!subject?.departmentId) return setErr("This subject has no department set, so it can't be assigned. Ask an admin to set one.");
    setBusy(true);
    setErr("");
    try {
      await api.post("/assignments/create", {
        ...f,
        maxMarks: Number(f.maxMarks),
        dueDate: new Date(f.dueDate).toISOString(),
        assignedTo: subject.departmentId,
      });
      toast("Assignment created");
      onCreated();
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="New assignment" onClose={onClose}>
      <form onSubmit={submit}>
        {err && <div style={{ marginBottom: 14 }}><Alert tone="critical">{err}</Alert></div>}
        <div className="form-grid">
          <Field label="Subject" className="full">
            <Select required value={f.subjectId} onChange={set("subjectId")} placeholder="Select a subject"
              options={subjects.map((s) => ({ value: s._id, label: `${s.code} — ${s.name}` }))} />
          </Field>
          <Field label="Title" className="full">
            <Input required value={f.title} onChange={set("title")} placeholder="e.g. Lab report 3: Sorting algorithms" />
          </Field>
          <Field label="Instructions" className="full">
            <Textarea required value={f.description} onChange={set("description")} placeholder="What should students do and submit?" />
          </Field>
          <Field label="Due date & time">
            <Input required type="datetime-local" value={f.dueDate} onChange={set("dueDate")} />
          </Field>
          <Field label="Maximum marks">
            <Input type="number" min={0} value={f.maxMarks} onChange={set("maxMarks")} />
          </Field>
          <Field label="Visibility" className="full">
            <Select value={f.status} onChange={set("status")} options={[{ value: "published", label: "Published — visible to students" }, { value: "draft", label: "Draft — hidden" }]} />
          </Field>
        </div>
        <div className="form-actions">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" icon="check" loading={busy}>Create assignment</Button>
        </div>
      </form>
    </Modal>
  );
}

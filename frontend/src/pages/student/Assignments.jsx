import { useEffect, useState } from "react";
import { api, request } from "../../api/client";
import { useApi } from "../../api/useApi";
import Icon from "../../components/Icon";
import {
  Alert, Badge, Button, Empty, ErrorState, Loader, Modal, PageHeader,
  fmtDateTime, useToast,
} from "../../components/ui";

function dueInfo(due) {
  const ms = new Date(due) - Date.now();
  if (ms < 0) return { label: "Past due", tone: "critical" };
  const h = ms / 36e5;
  if (h < 24) return { label: `Due in ${Math.max(1, Math.round(h))}h`, tone: "warning" };
  return { label: `Due in ${Math.round(h / 24)}d`, tone: "accent" };
}

export default function StudentAssignments() {
  const { data, loading, error, reload } = useApi("/assignments/list");
  const [statuses, setStatuses] = useState({});
  const [submitting, setSubmitting] = useState(null);
  const [tab, setTab] = useState("pending");

  const assignments = (data?.assignments || []).filter((a) => a.status !== "draft");

  useEffect(() => {
    if (!assignments.length) return;
    let alive = true;
    Promise.all(
      assignments.map((a) =>
        api.get(`/assignments/status/${a._id}`).then((r) => [a._id, r.submission || null]).catch(() => [a._id, null])
      )
    ).then((pairs) => alive && setStatuses(Object.fromEntries(pairs)));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  if (loading) return <Loader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const pending = assignments.filter((a) => !statuses[a._id]);
  const done = assignments.filter((a) => statuses[a._id]);
  const shown = (tab === "pending" ? pending : done).sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

  return (
    <>
      <PageHeader title="Assignments" subtitle={`${pending.length} pending · ${done.length} submitted`} />

      <div className="seg" style={{ marginBottom: 16 }} role="tablist">
        <button className={tab === "pending" ? "on" : ""} onClick={() => setTab("pending")} role="tab" aria-selected={tab === "pending"}>Pending ({pending.length})</button>
        <button className={tab === "done" ? "on" : ""} onClick={() => setTab("done")} role="tab" aria-selected={tab === "done"}>Submitted ({done.length})</button>
      </div>

      {shown.length === 0 ? (
        <div className="card">
          <Empty icon="file" title={tab === "pending" ? "Nothing pending" : "No submissions yet"}>
            {tab === "pending" ? "You're all caught up." : "Assignments you submit will appear here."}
          </Empty>
        </div>
      ) : (
        <div className="grid grid-2">
          {shown.map((a) => {
            const sub = statuses[a._id];
            const due = dueInfo(a.dueDate);
            const closed = a.status === "closed";
            return (
              <article key={a._id} className="card assign-card">
                <div className="row-between">
                  <span className="badge outline mono">{a.subjectId?.code || "—"}</span>
                  {sub ? (
                    <Badge tone={sub.status === "late" ? "warning" : "good"}>{sub.status === "late" ? "Submitted late" : "Submitted"}</Badge>
                  ) : closed ? (
                    <Badge tone="critical">Closed</Badge>
                  ) : (
                    <Badge tone={due.tone} icon="clock">{due.label}</Badge>
                  )}
                </div>
                <h3 style={{ fontSize: 15 }}>{a.title}</h3>
                <p className="desc">{a.description}</p>
                <div className="list-meta" style={{ marginTop: 0 }}>
                  <span><Icon name="calendar" size={13} /> Due {fmtDateTime(a.dueDate)}</span>
                  <span>Max {a.maxMarks} marks</span>
                  {a.subjectId?.name && <span>{a.subjectId.name}</span>}
                </div>
                {sub ? (
                  <div className="row-between" style={{ borderTop: "1px solid var(--border)", paddingTop: 10 }}>
                    <span className="muted" style={{ fontSize: 12.5 }}>Submitted {fmtDateTime(sub.submittedAt)}</span>
                    <div className="row">
                      {sub.marks != null && <Badge tone="accent" icon={false}>{sub.marks}/{a.maxMarks}</Badge>}
                      {sub.fileUrl && sub.fileUrl.startsWith("/uploads/") && (
                        <a className="btn btn-ghost btn-sm" href={sub.fileUrl} target="_blank" rel="noreferrer"><Icon name="link" /> View file</a>
                      )}
                    </div>
                  </div>
                ) : (
                  !closed && (
                    <div>
                      <Button size="sm" icon="upload" onClick={() => setSubmitting(a)}>Submit work</Button>
                    </div>
                  )
                )}
                {sub?.feedback && <Alert tone="info"><b>Feedback:</b> {sub.feedback}</Alert>}
              </article>
            );
          })}
        </div>
      )}

      {submitting && (
        <SubmitModal
          assignment={submitting}
          onClose={() => setSubmitting(null)}
          onDone={(submission) => {
            setStatuses((s) => ({ ...s, [submitting._id]: submission }));
            setSubmitting(null);
          }}
        />
      )}
    </>
  );
}

function SubmitModal({ assignment, onClose, onDone }) {
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const toast = useToast();
  const late = new Date(assignment.dueDate) < new Date();

  async function submit(e) {
    e.preventDefault();
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return setErr("File must be 5 MB or smaller.");
    setBusy(true);
    setErr("");
    const form = new FormData();
    form.append("file", file);
    try {
      const res = await request(`/assignments/submit/${assignment._id}`, { method: "POST", form });
      toast("Assignment submitted");
      onDone(res.submission);
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={`Submit · ${assignment.title}`} onClose={onClose} size="sm">
      <form onSubmit={submit} className="stack">
        {late && <Alert tone="warning">The due date has passed — this will be recorded as a late submission.</Alert>}
        {err && <Alert tone="critical">{err}</Alert>}
        <label
          className="card"
          style={{ display: "block", padding: 24, textAlign: "center", borderStyle: "dashed", cursor: "pointer", background: "var(--surface-2)" }}
        >
          <Icon name="upload" size={26} />
          <div style={{ fontWeight: 600, marginTop: 8 }}>{file ? file.name : "Choose a file"}</div>
          <div className="muted" style={{ fontSize: 12.5 }}>
            {file ? `${(file.size / 1024).toFixed(0)} KB` : "PDF, JPG or PNG · up to 5 MB"}
          </div>
          <input type="file" accept=".pdf,.jpg,.jpeg,.png" className="sr-only" onChange={(e) => setFile(e.target.files[0] || null)} />
        </label>
        <div className="form-actions" style={{ marginTop: 0 }}>
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" icon="upload" loading={busy} disabled={!file}>Submit</Button>
        </div>
      </form>
    </Modal>
  );
}

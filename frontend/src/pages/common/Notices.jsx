import { useState } from "react";
import { api } from "../../api/client";
import { useApi } from "../../api/useApi";
import { useAuth } from "../../auth/AuthContext";
import Icon from "../../components/Icon";
import {
  Alert, Badge, Button, Card, Empty, ErrorState, Field, Input, Loader, Modal, PageHeader, Select, Textarea,
  fmtDate, timeAgo, useToast,
} from "../../components/ui";

export default function Notices() {
  const { user } = useAuth();
  const canManage = user.role === "admin" || user.role === "faculty";
  const { data, loading, error, reload } = useApi("/notice/list");
  const [creating, setCreating] = useState(false);
  const [tab, setTab] = useState("published");
  const [publishing, setPublishing] = useState(null);
  const toast = useToast();

  if (loading) return <Loader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const now = new Date();
  const all = data.notices || [];
  const visible = all.filter((n) => {
    if (canManage) return true;
    const forMe = n.targetRole === "all" || n.targetRole === user.role;
    const live = !n.expiresAt || new Date(n.expiresAt) > now;
    return n.isPublished && forMe && live;
  });
  const drafts = visible.filter((n) => !n.isPublished);
  const shown = canManage && tab === "drafts" ? drafts : visible.filter((n) => n.isPublished);

  async function publish(n) {
    setPublishing(n._id);
    try {
      await api.patch(`/notice/publish/${n._id}`);
      toast("Notice published");
      reload();
    } catch (e) {
      toast(e.message, "critical");
    } finally {
      setPublishing(null);
    }
  }

  return (
    <>
      <PageHeader
        title="Notices"
        subtitle="Announcements from the administration and faculty"
        actions={canManage && <Button icon="plus" onClick={() => setCreating(true)}>New notice</Button>}
      />

      {canManage && (
        <div className="seg" style={{ marginBottom: 16 }} role="tablist">
          <button className={tab === "published" ? "on" : ""} onClick={() => setTab("published")}>Published</button>
          <button className={tab === "drafts" ? "on" : ""} onClick={() => setTab("drafts")}>Drafts ({drafts.length})</button>
        </div>
      )}

      <Card flush>
        {shown.length ? (
          <div className="list">
            {shown.map((n) => {
              const expired = n.expiresAt && new Date(n.expiresAt) < now;
              return (
                <article key={n._id} className="list-item">
                  <div className="list-icon accent"><Icon name="megaphone" /></div>
                  <div className="list-main">
                    <div className="row-between">
                      <div className="list-title">{n.title}</div>
                      <div className="row" style={{ gap: 6 }}>
                        {n.targetRole !== "all" && <Badge icon={false}>For {n.targetRole}s</Badge>}
                        {n.departmentId?.code && <Badge icon={false}>{n.departmentId.code}</Badge>}
                        {expired && <Badge tone="warning">Expired</Badge>}
                        {!n.isPublished && <Badge tone="accent" icon={false}>Draft</Badge>}
                      </div>
                    </div>
                    <div className="list-text">{n.content}</div>
                    <div className="list-meta">
                      <span>{n.createdBy?.name || "Admin"}{n.createdBy?.role ? ` · ${n.createdBy.role}` : ""}</span>
                      <span>{n.isPublished ? `Published ${timeAgo(n.publishedAt || n.createdAt)}` : `Created ${timeAgo(n.createdAt)}`}</span>
                      {n.expiresAt && <span>Expires {fmtDate(n.expiresAt)}</span>}
                      {n.attachment && <a href={n.attachment} target="_blank" rel="noreferrer"><Icon name="link" size={13} /> Attachment</a>}
                      {!n.isPublished && canManage && (
                        <Button size="sm" icon="send" loading={publishing === n._id} onClick={() => publish(n)}>Publish</Button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <Empty icon="megaphone" title={tab === "drafts" ? "No drafts" : "No notices"}>
            {tab === "drafts" ? "Notices you create start as drafts until published." : "There are no announcements right now."}
          </Empty>
        )}
      </Card>

      {creating && (
        <CreateNotice
          isAdmin={user.role === "admin"}
          onClose={() => setCreating(false)}
          onCreated={() => { setCreating(false); setTab("drafts"); reload(); }}
        />
      )}
    </>
  );
}

function CreateNotice({ isAdmin, onClose, onCreated }) {
  const [f, setF] = useState({ title: "", content: "", targetRole: "all", departmentId: "", expiresAt: "", attachment: "" });
  const [publishNow, setPublishNow] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const toast = useToast();
  const depts = useApi(isAdmin ? "/admin/departments" : null);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const body = Object.fromEntries(Object.entries(f).filter(([, v]) => v !== ""));
      const res = await api.post("/notice/create", body);
      if (publishNow) await api.patch(`/notice/publish/${res.notice._id}`);
      toast(publishNow ? "Notice published" : "Saved as draft");
      onCreated();
    } catch (e2) {
      setErr(e2.message);
      setBusy(false);
    }
  }

  return (
    <Modal title="New notice" onClose={onClose}>
      <form onSubmit={submit}>
        {err && <div style={{ marginBottom: 14 }}><Alert tone="critical">{err}</Alert></div>}
        <div className="form-grid">
          <Field label="Title" className="full"><Input required value={f.title} onChange={set("title")} /></Field>
          <Field label="Message" className="full"><Textarea required value={f.content} onChange={set("content")} style={{ minHeight: 130 }} /></Field>
          <Field label="Audience">
            <Select value={f.targetRole} onChange={set("targetRole")} options={[
              { value: "all", label: "Everyone" }, { value: "student", label: "Students" },
              { value: "faculty", label: "Faculty" }, { value: "admin", label: "Admins" },
            ]} />
          </Field>
          {isAdmin && (
            <Field label="Department (optional)">
              <Select value={f.departmentId} onChange={set("departmentId")} placeholder="All departments"
                options={(depts.data?.departments || []).map((d) => ({ value: d._id, label: d.code }))} />
            </Field>
          )}
          <Field label="Expires on (optional)"><Input type="date" value={f.expiresAt} onChange={set("expiresAt")} /></Field>
          <Field label="Attachment link (optional)"><Input type="url" value={f.attachment} onChange={set("attachment")} placeholder="https://…" /></Field>
        </div>
        <label className="row" style={{ marginTop: 16, cursor: "pointer" }}>
          <input type="checkbox" checked={publishNow} onChange={(e) => setPublishNow(e.target.checked)} />
          Publish immediately
        </label>
        <div className="form-actions">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" icon={publishNow ? "send" : "check"} loading={busy}>{publishNow ? "Publish" : "Save draft"}</Button>
        </div>
      </form>
    </Modal>
  );
}

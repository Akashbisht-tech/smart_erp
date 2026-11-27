import { useState } from "react";
import { api } from "../../api/client";
import { useApi } from "../../api/useApi";
import { useAuth } from "../../auth/AuthContext";
import {
  Badge, Button, Card, Empty, ErrorState, Field, Loader, Modal, PageHeader, SearchBox, Select,
  fmtDate, useToast,
} from "../../components/ui";

const ROLE_TONE = { admin: "critical", faculty: "accent" };

export default function AdminUsers() {
  const { data, loading, error, reload } = useApi("/admin/users");
  const { user: me } = useAuth();
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [editing, setEditing] = useState(null);

  if (loading) return <Loader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const users = data.users || [];
  const shown = users.filter(
    (u) => (!role || u.role === role) && `${u.name} ${u.email}`.toLowerCase().includes(q.toLowerCase())
  );

  return (
    <>
      <PageHeader title="All users" subtitle={`${users.length} accounts`} />
      <Card flush>
        <div className="toolbar" style={{ padding: "4px 20px 0" }}>
          <SearchBox value={q} onChange={setQ} placeholder="Search name or email" />
          <Select value={role} onChange={(e) => setRole(e.target.value)} placeholder="All roles" options={["student", "faculty", "admin"]} style={{ width: 160 }} aria-label="Filter by role" />
        </div>
        {shown.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Name</th><th>Phone</th><th>Role</th><th>Status</th><th>Joined</th><th /></tr></thead>
              <tbody>
                {shown.map((u) => (
                  <tr key={u._id}>
                    <td><div className="cell-main">{u.name}{u._id === me.id && <span className="muted"> (you)</span>}</div><div className="cell-sub">{u.email}</div></td>
                    <td className="tabular">{u.phone || <span className="muted">—</span>}</td>
                    <td><Badge tone={ROLE_TONE[u.role]} icon={false}>{u.role}</Badge></td>
                    <td><Badge tone={u.isActive === false ? "warning" : "good"}>{u.isActive === false ? "Inactive" : "Active"}</Badge></td>
                    <td className="tabular">{fmtDate(u.createdAt)}</td>
                    <td className="num">
                      {u._id !== me.id && <Button variant="ghost" size="sm" onClick={() => setEditing(u)}>Change role</Button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty icon="search">No users match.</Empty>
        )}
      </Card>
      {editing && <RoleModal user={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
    </>
  );
}

function RoleModal({ user, onClose, onSaved }) {
  const [role, setRole] = useState(user.role);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  async function save() {
    setBusy(true);
    try {
      await api.patch(`/admin/user/${user._id}/role`, { role });
      toast(`${user.name} is now ${role}`);
      onSaved();
    } catch (e) {
      toast(e.message, "critical");
      setBusy(false);
    }
  }

  return (
    <Modal title="Change role" onClose={onClose} size="sm">
      <div className="stack">
        <p className="text-2">Changing <b>{user.name}</b>'s role changes what they can see and do. Students and faculty also need a matching profile.</p>
        <Field label="Role">
          <Select value={role} onChange={(e) => setRole(e.target.value)} options={["student", "faculty", "admin"]} />
        </Field>
        {role === "admin" && role !== user.role && <div className="alert warning">Admins have full control over every account.</div>}
        <div className="form-actions" style={{ marginTop: 4 }}>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={save} loading={busy} disabled={role === user.role}>Save</Button>
        </div>
      </div>
    </Modal>
  );
}

import { useState } from "react";
import { api } from "../../api/client";
import { useApi } from "../../api/useApi";
import Icon from "../../components/Icon";
import { Button, Card, Empty, ErrorState, Loader, PageHeader, timeAgo, useToast } from "../../components/ui";

const TYPE_ICON = { assignment: "file", attendance: "checkCircle", marks: "award", exam: "file", fee: "briefcase", notice: "megaphone", smart_alert: "alert" };

export default function Notifications() {
  const { data, loading, error, reload } = useApi("/notification/list");
  const [filter, setFilter] = useState("all");
  const [readIds, setReadIds] = useState(new Set());
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  if (loading) return <Loader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const items = (data.notifications || []).map((n) => (readIds.has(n._id) ? { ...n, isRead: true } : n));
  const unread = items.filter((n) => !n.isRead);
  const shown = filter === "unread" ? unread : items;

  async function markRead(id) {
    try {
      await api.patch(`/notification/read/${id}`);
      setReadIds((s) => new Set(s).add(id));
    } catch (e) {
      toast(e.message, "critical");
    }
  }

  async function markAll() {
    setBusy(true);
    try {
      await api.patch("/notification/read-all");
    } catch (e) {
      toast(e.message, "critical");
      setBusy(false);
      return;
    }
    setReadIds((s) => new Set([...s, ...unread.map((n) => n._id)]));
    setBusy(false);
  }

  return (
    <>
      <PageHeader
        title="Notifications"
        subtitle={unread.length ? `${unread.length} unread` : "You're all caught up"}
        actions={unread.length > 0 && <Button variant="secondary" icon="check" onClick={markAll} loading={busy}>Mark all as read</Button>}
      />
      <div className="seg" style={{ marginBottom: 16 }} role="tablist">
        <button className={filter === "all" ? "on" : ""} onClick={() => setFilter("all")}>All ({items.length})</button>
        <button className={filter === "unread" ? "on" : ""} onClick={() => setFilter("unread")}>Unread ({unread.length})</button>
      </div>
      <Card flush>
        {shown.length ? (
          <div className="list">
            {shown.map((n) => (
              <div key={n._id} className={`list-item ${n.isRead ? "" : "unread"}`}>
                <div className={`list-icon ${n.type === "smart_alert" ? "critical" : "accent"}`}><Icon name={TYPE_ICON[n.type] || "bell"} /></div>
                <div className="list-main">
                  <div className="list-title">{n.title}</div>
                  <div className="list-text">{n.message}</div>
                  <div className="list-meta">
                    <span>{timeAgo(n.createdAt)}</span>
                    {!n.isRead && <Button variant="ghost" size="sm" onClick={() => markRead(n._id)}>Mark as read</Button>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <Empty icon="bell" title={filter === "unread" ? "No unread notifications" : "No notifications yet"}>
            Alerts about attendance, assignments and notices will appear here.
          </Empty>
        )}
      </Card>
    </>
  );
}

import { useState } from "react";
import { api } from "../../api/client";
import {
  Alert, Button, Card, Empty, Field, Input, Modal, PageHeader, SearchBox, Select, Textarea, useToast,
} from "../../components/ui";

/**
 * Generic "list + create" page used by the admin screens.
 *  fields: [{ name, label, type?, required?, options?, full?, hint?, placeholder?, min?, max? }]
 *  columns: [{ label, render(row), className? }]
 */
export function CrudPage({
  title, subtitle, rows, columns, searchText, emptyIcon, emptyText,
  createLabel, createTitle, fields, endpoint, transform = (v) => v, onCreated, initial = {}, extraActions,
}) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const shown = rows.filter((r) => !q || searchText(r).toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={
          <>
            {extraActions}
            {fields && <Button icon="plus" onClick={() => setOpen(true)}>{createLabel}</Button>}
          </>
        }
      />
      <Card flush>
        {rows.length > 0 && (
          <div className="toolbar" style={{ padding: "4px 20px 0" }}>
            <SearchBox value={q} onChange={setQ} />
          </div>
        )}
        {shown.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead><tr>{columns.map((c) => <th key={c.label} className={c.className}>{c.label}</th>)}</tr></thead>
              <tbody>
                {shown.map((r) => (
                  <tr key={r._id}>{columns.map((c) => <td key={c.label} className={c.className}>{c.render(r)}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty icon={emptyIcon} title={rows.length ? "No matches" : `No ${title.toLowerCase()} yet`}
            action={!rows.length && fields && <Button icon="plus" onClick={() => setOpen(true)}>{createLabel}</Button>}>
            {rows.length ? "Try a different search." : emptyText}
          </Empty>
        )}
      </Card>
      {open && (
        <FormModal
          title={createTitle || createLabel}
          fields={fields}
          initial={initial}
          onClose={() => setOpen(false)}
          onSubmit={async (values) => {
            await api.post(endpoint, transform(values));
            setOpen(false);
            onCreated();
          }}
        />
      )}
    </>
  );
}

export function FormModal({ title, fields, initial = {}, onClose, onSubmit, submitLabel = "Create" }) {
  const [values, setValues] = useState(() =>
    Object.fromEntries(fields.map((f) => [f.name, initial[f.name] ?? ""]))
  );
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const toast = useToast();
  const set = (name) => (e) => setValues((v) => ({ ...v, [name]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      await onSubmit(values);
      toast(`${title} — done`);
    } catch (e2) {
      setErr(friendly(e2.message));
      setBusy(false);
    }
  }

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit}>
        {err && <div style={{ marginBottom: 14 }}><Alert tone="critical">{err}</Alert></div>}
        <div className="form-grid">
          {fields.map((f) => (
            <Field key={f.name} label={`${f.label}${f.required ? "" : " (optional)"}`} hint={f.hint} className={f.full ? "full" : ""} htmlFor={`f-${f.name}`}>
              {f.options ? (
                <Select id={`f-${f.name}`} required={f.required} value={values[f.name]} onChange={set(f.name)} options={f.options} placeholder={f.placeholder ?? "Select…"} />
              ) : f.type === "textarea" ? (
                <Textarea id={`f-${f.name}`} required={f.required} value={values[f.name]} onChange={set(f.name)} placeholder={f.placeholder} />
              ) : (
                <Input id={`f-${f.name}`} type={f.type || "text"} required={f.required} value={values[f.name]} onChange={set(f.name)}
                  placeholder={f.placeholder} min={f.min} max={f.max} minLength={f.minLength} autoComplete={f.type === "password" ? "new-password" : "off"} />
              )}
            </Field>
          ))}
        </div>
        <div className="form-actions">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" icon="check" loading={busy}>{submitLabel}</Button>
        </div>
      </form>
    </Modal>
  );
}

function friendly(msg = "") {
  const dup = msg.match(/E11000.*index: (\w+)_1/);
  if (dup) return `That ${dup[1]} is already in use.`;
  if (/validation failed/i.test(msg)) return msg.replace(/^.*validation failed: /i, "Please check: ");
  return msg;
}

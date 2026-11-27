import { useApi } from "../../api/useApi";
import { Badge, ErrorState, Loader, clean } from "../../components/ui";
import { CrudPage } from "./CrudPage";

const STATUS_TONE = { active: "good", inactive: "warning", suspended: "critical", graduated: "accent" };

export default function AdminStudents() {
  const { data, loading, error, reload } = useApi({ students: "/admin/students", departments: "/admin/departments" });
  if (loading) return <Loader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const rows = data.students.students || [];
  const departments = data.departments.departments || [];
  const year = new Date().getFullYear();

  return (
    <CrudPage
      title="Students"
      subtitle={`${rows.length} enrolled`}
      rows={rows}
      searchText={(s) => `${s.userId?.name} ${s.userId?.email} ${s.studentId} ${s.rollNumber}`}
      emptyIcon="grad"
      emptyText="Add your first student to get started."
      columns={[
        { label: "Student", render: (s) => <><div className="cell-main">{s.userId?.name || "—"}</div><div className="cell-sub">{s.userId?.email}</div></> },
        { label: "Student ID", render: (s) => <span className="mono">{s.studentId}</span> },
        { label: "Roll", render: (s) => <span className="mono">{s.rollNumber}</span> },
        { label: "Department", render: (s) => s.departmentId?.code || <span className="muted">—</span> },
        { label: "Sem / Sec", render: (s) => <span className="tabular">{s.semester}{s.section ? ` / ${s.section}` : ""}</span> },
        { label: "Batch", render: (s) => <span className="tabular">{s.admissionYear}</span> },
        { label: "Status", render: (s) => <Badge tone={STATUS_TONE[s.status]}>{s.status}</Badge> },
      ]}
      createLabel="Add student"
      endpoint="/admin/create-student"
      onCreated={reload}
      initial={{ admissionYear: year, semester: 1 }}
      transform={(v) => clean({ ...v, semester: Number(v.semester), admissionYear: Number(v.admissionYear) })}
      fields={[
        { name: "name", label: "Full name", required: true, full: true },
        { name: "email", label: "Email", type: "email", required: true },
        { name: "password", label: "Initial password", type: "password", required: true, minLength: 6, hint: "Share this with the student securely." },
        { name: "phone", label: "Phone", type: "tel" },
        { name: "departmentId", label: "Department", options: departments.map((d) => ({ value: d._id, label: `${d.code} — ${d.name}` })) },
        { name: "studentId", label: "Student ID", required: true, placeholder: "e.g. 24CSE001" },
        { name: "rollNumber", label: "Roll number", required: true },
        { name: "semester", label: "Semester", required: true, options: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ value: n, label: `Semester ${n}` })), placeholder: undefined },
        { name: "section", label: "Section", placeholder: "e.g. A" },
        { name: "admissionYear", label: "Admission year", type: "number", required: true, min: 2000, max: year + 1 },
      ]}
    />
  );
}

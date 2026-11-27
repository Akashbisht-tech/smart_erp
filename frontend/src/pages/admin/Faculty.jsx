import { useApi } from "../../api/useApi";
import { Badge, ErrorState, Loader, clean } from "../../components/ui";
import { CrudPage } from "./CrudPage";

const DESIGNATIONS = [
  { value: "professor", label: "Professor" },
  { value: "associate_professor", label: "Associate professor" },
  { value: "assistant_professor", label: "Assistant professor" },
  { value: "lecturer", label: "Lecturer" },
  { value: "hod", label: "Head of department" },
];
const label = (v) => DESIGNATIONS.find((d) => d.value === v)?.label || v;

export default function AdminFaculty() {
  const { data, loading, error, reload } = useApi({ faculty: "/admin/faculty", departments: "/admin/departments" });
  if (loading) return <Loader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const rows = data.faculty.faculty || [];
  const departments = data.departments.departments || [];

  return (
    <CrudPage
      title="Faculty"
      subtitle={`${rows.length} members`}
      rows={rows}
      searchText={(f) => `${f.userId?.name} ${f.userId?.email} ${f.facultyId} ${f.employeeId}`}
      emptyIcon="briefcase"
      emptyText="Add faculty members so they can take attendance and enter marks."
      columns={[
        { label: "Name", render: (f) => <><div className="cell-main">{f.userId?.name || "—"}</div><div className="cell-sub">{f.userId?.email}</div></> },
        { label: "Faculty ID", render: (f) => <span className="mono">{f.facultyId}</span> },
        { label: "Employee ID", render: (f) => <span className="mono">{f.employeeId}</span> },
        { label: "Designation", render: (f) => label(f.designation) },
        { label: "Department", render: (f) => f.departmentId?.code || <span className="muted">—</span> },
        { label: "Specialization", render: (f) => f.specialization || <span className="muted">—</span> },
        { label: "Status", render: (f) => <Badge tone={f.status === "active" ? "good" : "warning"}>{f.status}</Badge> },
      ]}
      createLabel="Add faculty"
      endpoint="/admin/create-faculty"
      onCreated={reload}
      transform={clean}
      fields={[
        { name: "name", label: "Full name", required: true, full: true },
        { name: "email", label: "Email", type: "email", required: true },
        { name: "password", label: "Initial password", type: "password", required: true, minLength: 6 },
        { name: "phone", label: "Phone", type: "tel" },
        { name: "departmentId", label: "Department", options: departments.map((d) => ({ value: d._id, label: `${d.code} — ${d.name}` })) },
        { name: "facultyId", label: "Faculty ID", required: true },
        { name: "employeeId", label: "Employee ID", required: true },
        { name: "designation", label: "Designation", required: true, options: DESIGNATIONS },
        { name: "qualification", label: "Qualification", placeholder: "e.g. PhD" },
        { name: "specialization", label: "Specialization", full: true },
      ]}
    />
  );
}

import { useApi } from "../../api/useApi";
import { Badge, ErrorState, Loader, clean } from "../../components/ui";
import { CrudPage } from "./CrudPage";

export default function AdminDepartments() {
  const { data, loading, error, reload } = useApi("/admin/departments");
  if (loading) return <Loader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const rows = data.departments || [];

  return (
    <CrudPage
      title="Departments"
      subtitle={`${rows.length} departments`}
      rows={rows}
      searchText={(d) => `${d.name} ${d.code}`}
      emptyIcon="building"
      emptyText="Create departments first — students, faculty and subjects belong to them."
      columns={[
        { label: "Code", render: (d) => <span className="mono">{d.code}</span> },
        { label: "Name", render: (d) => <span className="cell-main">{d.name}</span> },
        { label: "Description", render: (d) => <span className="text-2">{d.description || "—"}</span> },
        { label: "Established", render: (d) => <span className="tabular">{d.establishedYear || "—"}</span> },
        { label: "Status", render: (d) => <Badge tone={d.isActive === false ? "warning" : "good"}>{d.isActive === false ? "Inactive" : "Active"}</Badge> },
      ]}
      createLabel="Add department"
      endpoint="/admin/create-department"
      onCreated={reload}
      transform={(v) => clean({ ...v, establishedYear: v.establishedYear ? Number(v.establishedYear) : "" })}
      fields={[
        { name: "name", label: "Name", required: true, placeholder: "Computer Science & Engineering" },
        { name: "code", label: "Code", required: true, placeholder: "CSE" },
        { name: "establishedYear", label: "Established year", type: "number", min: 1800, max: new Date().getFullYear() },
        { name: "description", label: "Description", type: "textarea", full: true },
      ]}
    />
  );
}

import { useState } from "react";
import { api } from "../../api/client";
import { useApi } from "../../api/useApi";
import { Badge, Button, ErrorState, Loader, clean } from "../../components/ui";
import { CrudPage, FormModal } from "./CrudPage";

export default function AdminSubjects() {
  const { data, loading, error, reload } = useApi({
    subjects: "/admin/getAllSubjects",
    departments: "/admin/departments",
    faculty: "/admin/faculty",
  });
  const [assignFor, setAssignFor] = useState(null); // subject id or "" for picker

  if (loading) return <Loader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const rows = data.subjects.subjects || [];
  const departments = data.departments.departments || [];
  const faculty = data.faculty.faculty || [];
  const deptCode = (id) => departments.find((d) => d._id === id)?.code;

  return (
    <>
      <CrudPage
        title="Subjects"
        subtitle={`${rows.length} subjects`}
        rows={rows}
        searchText={(s) => `${s.name} ${s.code}`}
        emptyIcon="book"
        emptyText="Create subjects, then assign them to faculty."
        extraActions={rows.length > 0 && <Button variant="secondary" icon="briefcase" onClick={() => setAssignFor("")}>Assign faculty</Button>}
        columns={[
          { label: "Code", render: (s) => <span className="mono">{s.code}</span> },
          { label: "Subject", render: (s) => <><div className="cell-main">{s.name}</div>{s.description && <div className="cell-sub">{s.description}</div>}</> },
          { label: "Department", render: (s) => deptCode(s.departmentId) || <Badge tone="warning">None</Badge> },
          { label: "Sem", render: (s) => <span className="tabular">{s.semester}</span> },
          { label: "Credits", render: (s) => <span className="tabular">{s.credits}</span> },
          { label: "Type", render: (s) => <span style={{ textTransform: "capitalize" }}>{s.type}</span> },
          { label: "", className: "num", render: (s) => <Button variant="ghost" size="sm" onClick={() => setAssignFor(s._id)}>Assign</Button> },
        ]}
        createLabel="Add subject"
        endpoint="/admin/createSubject"
        onCreated={reload}
        initial={{ type: "theory", semester: 1, credits: 3 }}
        transform={(v) => clean({ ...v, semester: Number(v.semester), credits: Number(v.credits) })}
        fields={[
          { name: "name", label: "Name", required: true, placeholder: "Data Structures" },
          { name: "code", label: "Code", required: true, placeholder: "CS201" },
          { name: "departmentId", label: "Department", required: true, options: departments.map((d) => ({ value: d._id, label: `${d.code} — ${d.name}` })), hint: "Needed so students and assignments can be matched." },
          { name: "semester", label: "Semester", required: true, options: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ value: n, label: `Semester ${n}` })) },
          { name: "credits", label: "Credits", type: "number", required: true, min: 1, max: 10 },
          { name: "type", label: "Type", required: true, options: [{ value: "theory", label: "Theory" }, { value: "practical", label: "Practical" }, { value: "both", label: "Theory + practical" }] },
          { name: "description", label: "Description", type: "textarea", full: true },
        ]}
      />

      {assignFor !== null && (
        <FormModal
          title="Assign faculty to subject"
          submitLabel="Assign"
          initial={{ subjectId: assignFor }}
          onClose={() => setAssignFor(null)}
          fields={[
            { name: "subjectId", label: "Subject", required: true, full: true, options: rows.map((s) => ({ value: s._id, label: `${s.code} — ${s.name}` })) },
            { name: "facultyId", label: "Faculty member", required: true, full: true, options: faculty.map((f) => ({ value: f._id, label: `${f.userId?.name || f.facultyId} (${f.facultyId})` })) },
          ]}
          onSubmit={async (v) => {
            await api.post("/admin/assignFacultyToSubject", v);
            setAssignFor(null);
          }}
        />
      )}
    </>
  );
}

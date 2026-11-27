import { useApi } from "../../api/useApi";

// Stable fallback so effects that depend on `students` don't re-run every render.
const EMPTY = [];

/** Faculty's assigned subjects + the student roster for the selected subject. */
export function useRoster(subjectId) {
  const subjects = useApi("/faculty/subjects");
  const roster = useApi(subjectId ? `/faculty/students?subjectId=${subjectId}` : null);
  return {
    subjects: subjects.data?.subjects || EMPTY,
    subjectsLoading: subjects.loading,
    subjectsError: subjects.error,
    students: roster.data?.students || EMPTY,
    rosterLoading: roster.loading,
    rosterError: roster.error,
  };
}

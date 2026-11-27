import { useApi } from "../../api/useApi";
import { ErrorState, Loader, PageHeader } from "../../components/ui";
import WeekTimetable from "../../components/WeekTimetable";

export default function FacultyTimetable() {
  const { data, loading, error, reload } = useApi("/timetable/faculty");
  if (loading) return <Loader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  return (
    <>
      <PageHeader title="Timetable" subtitle="Your weekly teaching schedule" />
      <WeekTimetable entries={data.timetable || []} showFaculty={false} showClass />
    </>
  );
}

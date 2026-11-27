import Icon from "./Icon";
import { Empty } from "./ui";
import { DAYS, todayName } from "./days";

const byStart = (a, b) => (a.startTime || "").localeCompare(b.startTime || "");

/** entries: timetable docs with populated subjectId / facultyId */
export default function WeekTimetable({ entries = [], showFaculty = true, showClass = false }) {
  if (!entries.length) {
    return (
      <div className="card">
        <Empty icon="calendar" title="No classes scheduled">
          The timetable hasn't been set up yet.
        </Empty>
      </div>
    );
  }
  const today = todayName();
  return (
    <div className="week">
      {DAYS.map((day) => {
        const slots = entries.filter((e) => e.day === day).sort(byStart);
        return (
          <div key={day} className={`day-col ${day === today ? "today" : ""}`}>
            <div className="day-name">
              <span>{day}</span>
              {day === today && <span className="badge accent">Today</span>}
            </div>
            {slots.length === 0 && <div className="muted" style={{ fontSize: 12.5, padding: "0 4px" }}>No classes</div>}
            {slots.map((s) => (
              <SlotCard key={s._id} slot={s} showFaculty={showFaculty} showClass={showClass} />
            ))}
          </div>
        );
      })}
    </div>
  );
}

export function SlotCard({ slot: s, showFaculty = true, showClass = false }) {
  return (
    <div className={`slot ${s.type || "lecture"}`}>
      <div className="slot-time">{s.startTime} – {s.endTime}</div>
      <div className="slot-title">{s.subjectId?.name || "Subject"}</div>
      <div className="slot-meta">
        {s.subjectId?.code && <span className="mono">{s.subjectId.code}</span>}
        {s.room && (
          <span className="row" style={{ gap: 3 }}>
            <Icon name="mapPin" size={12} /> {s.room}
          </span>
        )}
        <span style={{ textTransform: "capitalize" }}>{s.type || "lecture"}</span>
        {showClass && <span>Sem {s.semester} · {s.section}</span>}
        {showFaculty && s.facultyId?.facultyId && <span>{s.facultyId.facultyId}</span>}
      </div>
    </div>
  );
}

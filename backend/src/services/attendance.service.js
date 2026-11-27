const attendanceModel = require("../models/attendance.model");

/**
 * Single source of truth for attendance maths.
 * "Attended" = present + late. Absent and excused are not attended.
 */
const ATTENDED = ["present", "late"];
const REQUIRED_PERCENT = 75;

const round2 = (n) => Number(n.toFixed(2));

/** Per-subject attendance for a student, with subject name/code joined in one query. */
async function subjectWiseAttendance(studentId, subjectId) {
    const match = { studentId };
    if (subjectId) match.subjectId = subjectId;

    const rows = await attendanceModel.aggregate([
        { $match: match },
        {
            $group: {
                _id: "$subjectId",
                total: { $sum: 1 },
                present: { $sum: { $cond: [{ $eq: ["$status", "present"] }, 1, 0] } },
                late: { $sum: { $cond: [{ $eq: ["$status", "late"] }, 1, 0] } },
                absent: { $sum: { $cond: [{ $eq: ["$status", "absent"] }, 1, 0] } },
                excused: { $sum: { $cond: [{ $eq: ["$status", "excused"] }, 1, 0] } },
            },
        },
        { $lookup: { from: "subjects", localField: "_id", foreignField: "_id", as: "subject" } },
        { $unwind: { path: "$subject", preserveNullAndEmptyArrays: true } },
        { $sort: { "subject.code": 1 } },
    ]);

    return rows.map((r) => {
        const attended = r.present + r.late;
        return {
            subjectId: r._id,
            subjectCode: r.subject?.code || "Unknown",
            subjectName: r.subject?.name || "Unknown",
            total: r.total,
            present: r.present,
            late: r.late,
            absent: r.absent,
            excused: r.excused,
            attended,
            percentage: r.total ? round2((attended / r.total) * 100) : 0,
        };
    });
}

function summarize(subjects) {
    const total = subjects.reduce((s, x) => s + x.total, 0);
    const attended = subjects.reduce((s, x) => s + x.attended, 0);
    const absent = subjects.reduce((s, x) => s + x.absent, 0);
    const late = subjects.reduce((s, x) => s + x.late, 0);
    const present = subjects.reduce((s, x) => s + x.present, 0);
    const percentage = total ? round2((attended / total) * 100) : 0;
    return { total, attended, present, late, absent, percentage, ...planFor75(attended, total) };
}

/** Closed-form: classes needed to reach 75%, or classes that can be missed while staying ≥75%. */
function planFor75(attended, total) {
    const r = REQUIRED_PERCENT / 100;
    if (total === 0) return { classesNeededFor75: 0, classesCanMiss: 0, isEligible: false };
    const pct = attended / total;
    if (pct >= r) {
        return { classesNeededFor75: 0, classesCanMiss: Math.floor(attended / r - total), isEligible: true };
    }
    return { classesNeededFor75: Math.ceil((r * total - attended) / (1 - r)), classesCanMiss: 0, isEligible: false };
}

function riskFrom(attendancePct, hasAttendance, marksPct, hasMarks) {
    const reasons = [];
    if (hasAttendance && attendancePct < REQUIRED_PERCENT) reasons.push("Attendance is below 75%");
    if (hasMarks && marksPct < 50) reasons.push("Academic performance is low");

    let level = "Low";
    if ((hasAttendance && attendancePct < 60) || (hasMarks && marksPct < 40)) level = "High";
    else if ((hasAttendance && attendancePct < 75) || (hasMarks && marksPct < 60)) level = "Medium";
    return { level, reasons };
}

module.exports = { ATTENDED, REQUIRED_PERCENT, round2, subjectWiseAttendance, summarize, planFor75, riskFrom };

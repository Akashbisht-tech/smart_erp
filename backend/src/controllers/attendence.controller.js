const attendanceModel = require("../models/attendance.model");
const studentModel = require("../models/students.model");
const subjectModel = require("../models/subject.model");
const { getFacultyForUser, assertTeaches } = require("../services/access.service");
const { subjectWiseAttendance, REQUIRED_PERCENT } = require("../services/attendance.service");
const { createNotification } = require("./notification.controller");

const STATUSES = ["present", "absent", "late", "excused"];

// =========================
// MARK ATTENDANCE  (faculty, own subjects only)
// =========================
async function markAttendence(req, res) {
    const { studentId, subjectId, date, status, lectureNumber } = req.body;

    if (!studentId || !subjectId || !date || !status) {
        return res.status(400).json({ message: "studentId, subjectId, date and status are required" });
    }
    if (!STATUSES.includes(status)) {
        return res.status(400).json({ message: `status must be one of: ${STATUSES.join(", ")}` });
    }
    const day = new Date(date);
    if (Number.isNaN(day.getTime())) {
        return res.status(400).json({ message: "Invalid date" });
    }
    if (day > new Date(Date.now() + 24 * 60 * 60 * 1000)) {
        return res.status(400).json({ message: "Cannot mark attendance for a future date" });
    }

    const [student, subject, faculty] = await Promise.all([
        studentModel.findById(studentId),
        subjectModel.findById(subjectId),
        getFacultyForUser(req.user.id),
    ]);
    if (!student) return res.status(404).json({ message: "student not found" });
    if (!subject) return res.status(404).json({ message: "subject not found" });

    await assertTeaches(faculty._id, subject._id);

    const attendance = await attendanceModel.create({
        studentId: student._id,
        subjectId: subject._id,
        facultyId: faculty._id,
        date: day,
        status,
        lectureNumber,
    });

    // Smart alert: one unread low-attendance alert per student+subject at a time.
    const [stats] = await subjectWiseAttendance(student._id, subject._id);
    if (stats && stats.total >= 3 && stats.percentage < REQUIRED_PERCENT) {
        await createNotification({
            userId: student.userId,
            title: "Low Attendance Alert",
            message: `Your attendance in ${subject.code} is ${stats.percentage}%. Please maintain at least ${REQUIRED_PERCENT}% attendance.`,
            type: "smart_alert",
            relatedId: subject._id,
            dedupe: true,
        });
    }

    res.status(201).json({ message: "attendance marked successfully", attendance });
}

async function findStudent(req, res) {
    const student = await studentModel.findOne({ userId: req.user.id });
    if (!student) res.status(404).json({ message: "student not found" });
    return student;
}

// =========================
// GET STUDENT ATTENDANCE (log)
// =========================
async function getStudentAttendance(req, res) {
    const student = await findStudent(req, res);
    if (!student) return;

    const records = await attendanceModel
        .find({ studentId: student._id })
        .sort({ date: -1, lectureNumber: -1 })
        .populate("subjectId", "name code")
        .populate("facultyId", "facultyId");

    if (records.length === 0) {
        return res.status(404).json({ message: "no attendance record found" });
    }

    const attendance = records.map((item) => ({
        subject: item.subjectId?.code || "Unknown",
        teacher: item.facultyId?.facultyId || "—",
        date: item.date,
        status: item.status,
        lectureNumber: item.lectureNumber,
    }));

    res.status(200).json({ message: "attendance fetched successfully", attendance });
}

// =========================
// GET ATTENDANCE PERCENTAGE (per subject)
// =========================
async function getAttendancePercentage(req, res) {
    const student = await findStudent(req, res);
    if (!student) return;

    const subjects = await subjectWiseAttendance(student._id);
    if (subjects.length === 0) {
        return res.status(404).json({ message: "no attendance record found" });
    }

    res.status(200).json({
        message: "attendance percentage fetched successfully",
        attendance: subjects.map((s) => ({
            subject: s.subjectCode,
            present: s.attended,
            total: s.total,
            percentage: s.percentage,
        })),
    });
}

module.exports = {
    markAttendence,
    getStudentAttendance,
    getAttendancePercentage,
};

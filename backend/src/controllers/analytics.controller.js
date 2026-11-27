const marksModel = require("../models/marks.model");
const studentModel = require("../models/students.model");
const {
    round2,
    subjectWiseAttendance,
    summarize,
    riskFrom,
} = require("../services/attendance.service");

async function findStudent(req, res) {
    const student = await studentModel.findOne({ userId: req.user.id });
    if (!student) res.status(404).json({ message: "student not found" });
    return student;
}

function marksSummary(marks) {
    const totalObtained = marks.reduce((s, m) => s + m.marksObtained, 0);
    const totalMaximum = marks.reduce((s, m) => s + m.maxMarks, 0);
    return {
        totalObtained,
        totalMaximum,
        percentage: totalMaximum ? round2((totalObtained / totalMaximum) * 100) : 0,
    };
}

const performanceLabel = (p) => (p >= 75 ? "Good" : p >= 50 ? "Average" : "Low");

// GET /api/analytics/attendance
async function getAttendanceAnalytics(req, res) {
    const student = await findStudent(req, res);
    if (!student) return;

    const subjects = await subjectWiseAttendance(student._id);
    if (subjects.length === 0) {
        return res.status(404).json({ message: "no attendance data found" });
    }

    res.status(200).json({
        message: "attendance analytics fetched successfully",
        attendance: subjects.map((s) => ({
            subject: s.subjectCode,
            subjectName: s.subjectName,
            totalLectures: s.total,
            presentLectures: s.attended,
            lateLectures: s.late,
            percentage: s.percentage,
            status: s.percentage < 75 ? "Low" : "Good",
        })),
    });
}

// GET /api/analytics/marks
async function getMarksAnalytics(req, res) {
    const student = await findStudent(req, res);
    if (!student) return;

    const marks = await marksModel.find({ studentId: student._id }).populate("subjectId", "name code");
    if (marks.length === 0) {
        return res.status(404).json({ message: "no marks data found" });
    }

    const summary = marksSummary(marks);
    res.status(200).json({
        message: "marks analytics fetched successfully",
        overallPercentage: summary.percentage,
        totalObtained: summary.totalObtained,
        totalMaximum: summary.totalMaximum,
        subjects: marks.map((m) => {
            const percentage = round2((m.marksObtained / m.maxMarks) * 100);
            return {
                subject: m.subjectId?.code || "Unknown",
                marksObtained: m.marksObtained,
                maxMarks: m.maxMarks,
                percentage,
                performance: performanceLabel(percentage),
            };
        }),
    });
}

async function computeOverview(studentId) {
    const [subjects, marks] = await Promise.all([
        subjectWiseAttendance(studentId),
        marksModel.find({ studentId }),
    ]);
    const att = summarize(subjects);
    const mk = marksSummary(marks);
    const risk = riskFrom(att.percentage, att.total > 0, mk.percentage, marks.length > 0);
    return { att, mk, risk };
}

// GET /api/analytics/risk-analysis
async function getRiskAnalysis(req, res) {
    const student = await findStudent(req, res);
    if (!student) return;

    const { att, mk, risk } = await computeOverview(student._id);
    res.status(200).json({
        message: "risk analysis completed",
        attendancePercentage: att.percentage,
        marksPercentage: mk.percentage,
        riskLevel: risk.level,
        reasons: risk.reasons,
    });
}

// GET /api/analytics/dashboard
async function getDashboardAnalytics(req, res) {
    const student = await findStudent(req, res);
    if (!student) return;

    const { att, mk, risk } = await computeOverview(student._id);
    res.status(200).json({
        message: "dashboard analytics fetched successfully",
        attendance: {
            totalClasses: att.total,
            presentClasses: att.attended,
            lateClasses: att.late,
            absentClasses: att.total - att.attended,
            percentage: att.percentage,
            classesNeededFor75: att.classesNeededFor75,
            classesCanMiss: att.classesCanMiss,
        },
        marks: mk,
        risk,
    });
}

module.exports = {
    getAttendanceAnalytics,
    getMarksAnalytics,
    getRiskAnalysis,
    getDashboardAnalytics,
};

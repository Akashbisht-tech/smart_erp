const marksModel = require("../models/marks.model");
const studentModel = require("../models/students.model");
const subjectModel = require("../models/subject.model");
const { getFacultyForUser, assertTeaches } = require("../services/access.service");
const { round2 } = require("../services/attendance.service");

const isNum = (v) => typeof v === "number" && Number.isFinite(v);

/** Faculty may only grade subjects they teach; admins may grade anything. */
async function assertCanGrade(user, subjectId) {
    if (user.role === "admin") return;
    const faculty = await getFacultyForUser(user.id);
    await assertTeaches(faculty._id, subjectId);
}

// POST /api/marks/create
async function create(req, res) {
    const { studentId, subjectId, examId, grade, remarks } = req.body;
    const marksObtained = Number(req.body.marksObtained);
    const maxMarks = Number(req.body.maxMarks);

    if (!studentId || !subjectId) {
        return res.status(400).json({ message: "studentId and subjectId are required" });
    }
    if (!isNum(marksObtained) || !isNum(maxMarks) || maxMarks <= 0 || marksObtained < 0) {
        return res.status(400).json({ message: "marksObtained and maxMarks must be valid numbers (maxMarks > 0)" });
    }
    if (marksObtained > maxMarks) {
        return res.status(400).json({ message: "marksObtained cannot exceed maxMarks" });
    }

    const [student, subject] = await Promise.all([
        studentModel.findById(studentId),
        subjectModel.findById(subjectId),
    ]);
    if (!student) return res.status(404).json({ message: "student does not exist" });
    if (!subject) return res.status(404).json({ message: "subject does not exist" });

    await assertCanGrade(req.user, subject._id);

    const marks = await marksModel.create({
        studentId: student._id,
        subjectId: subject._id,
        examId,
        marksObtained,
        maxMarks,
        grade,
        remarks,
    });

    res.status(201).json({ message: "created", marks });
}

// PATCH /api/marks/update/:id   (POST kept for old clients)
async function updateMarks(req, res) {
    const marks = await marksModel.findById(req.params.id);
    if (!marks) {
        return res.status(404).json({ message: "marks not found" });
    }

    await assertCanGrade(req.user, marks.subjectId);

    const { grade, remarks } = req.body;
    if (req.body.marksObtained !== undefined) {
        const obtained = Number(req.body.marksObtained);
        if (!isNum(obtained) || obtained < 0) {
            return res.status(400).json({ message: "marksObtained must be a non-negative number" });
        }
        if (obtained > marks.maxMarks) {
            return res.status(400).json({ message: `marksObtained cannot exceed maxMarks (${marks.maxMarks})` });
        }
        marks.marksObtained = obtained;
    }
    if (grade !== undefined) marks.grade = grade;
    if (remarks !== undefined) marks.remarks = remarks;

    await marks.save();

    res.status(200).json({ message: "marks updated successfully", marks });
}

async function findStudent(req, res) {
    const student = await studentModel.findOne({ userId: req.user.id });
    if (!student) res.status(404).json({ message: "student not found" });
    return student;
}

// GET /api/marks/student-marks
async function getStudentMarks(req, res) {
    const student = await findStudent(req, res);
    if (!student) return;

    const marks = await marksModel.find({ studentId: student._id }).populate("subjectId", "name code");
    if (marks.length === 0) {
        return res.status(404).json({ message: "no marks found" });
    }

    res.status(200).json({
        message: "marks fetched successfully",
        marks: marks.map((item) => ({
            id: item._id,
            subject: item.subjectId?.name || "Unknown",
            subjectCode: item.subjectId?.code,
            marksObtained: item.marksObtained,
            maxMarks: item.maxMarks,
            grade: item.grade,
            remarks: item.remarks,
        })),
    });
}

// GET /api/marks/getPerformance
async function getPerformance(req, res) {
    const student = await findStudent(req, res);
    if (!student) return;

    const marks = await marksModel.find({ studentId: student._id });
    if (marks.length === 0) {
        return res.status(404).json({ message: "no marks found" });
    }

    let totalObtained = 0;
    let totalMaxMarks = 0;
    const performance = marks.map((item) => {
        totalObtained += item.marksObtained;
        totalMaxMarks += item.maxMarks;
        return {
            subjectId: item.subjectId,
            marksObtained: item.marksObtained,
            maxMarks: item.maxMarks,
            percentage: round2((item.marksObtained / item.maxMarks) * 100),
            grade: item.grade,
        };
    });

    res.status(200).json({
        message: "performance fetched successfully",
        performance,
        overallPercentage: round2((totalObtained / totalMaxMarks) * 100),
    });
}

module.exports = { create, updateMarks, getStudentMarks, getPerformance };

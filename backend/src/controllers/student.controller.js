const studentModel = require("../models/students.model");
const userModel = require("../models/user.model");

// POST /api/student/profile  (admin)
async function createStudentProfile(req, res) {
    const {
        userId, studentId, rollNumber, departmentId, semester, section,
        admissionYear, dateOfBirth, gender, address, guardianName, guardianPhone,
    } = req.body;

    const user = await userModel.findById(userId);
    if (!user) {
        return res.status(404).json({ message: "User not found" });
    }
    if (user.role !== "student") {
        return res.status(400).json({ message: "User is not a student" });
    }
    if (await studentModel.exists({ userId })) {
        return res.status(409).json({ message: "Student profile already exists" });
    }

    const newStudent = await studentModel.create({
        userId, studentId, rollNumber, departmentId, semester, section,
        admissionYear, dateOfBirth, gender, address, guardianName, guardianPhone,
    });

    res.status(201).json({ message: "Student profile created", student: newStudent });
}

// GET /api/student/dashboard
async function getStudentDashboard(req, res) {
    const [student, user] = await Promise.all([
        studentModel.findOne({ userId: req.user.id }).populate("departmentId", "name code"),
        userModel.findById(req.user.id).select("name email phone"),
    ]);

    if (!student) {
        return res.status(404).json({ message: "Student profile not found" });
    }
    if (!user) {
        return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({
        message: "Student dashboard",
        student: {
            name: user.name,
            email: user.email,
            phone: user.phone,
            studentId: student.studentId,
            rollNumber: student.rollNumber,
            semester: student.semester,
            section: student.section,
            admissionYear: student.admissionYear,
            status: student.status,
            department: student.departmentId
                ? { name: student.departmentId.name, code: student.departmentId.code }
                : null,
        },
    });
}

// GET /api/student/getAcademicData
async function getAcademicData(req, res) {
    const student = await studentModel.findOne({ userId: req.user.id });
    if (!student) {
        return res.status(404).json({ message: "Student profile not found" });
    }

    res.status(200).json({
        message: "Academic data",
        academicData: {
            studentId: student.studentId,
            rollNumber: student.rollNumber,
            semester: student.semester,
            section: student.section,
        },
    });
}

module.exports = {
    createStudentProfile,
    getStudentDashboard,
    getAcademicData,
};

const facultyModel = require("../models/faculty.model");
const userModel = require("../models/user.model");
const facultySubjectModel = require("../models/facultySubject.model");
const subjectModel = require("../models/subject.model");
const studentModel = require("../models/students.model");
const mongoose = require("mongoose");
const { getFacultyForUser, assertTeaches } = require("../services/access.service");

// POST /api/faculty/profile  (admin)
async function createFacultyProfile(req, res) {
    const { userId, facultyId, employeeId, departmentId, designation, qualification, specialization, joiningDate, phone, officeRoom } = req.body;

    const user = await userModel.findById(userId);
    if (!user) {
        return res.status(404).json({ message: "User not found" });
    }
    if (user.role !== "faculty") {
        return res.status(400).json({ message: "User is not a faculty" });
    }
    if (await facultyModel.exists({ userId })) {
        return res.status(409).json({ message: "faculty already exists" });
    }

    const faculty = await facultyModel.create({
        userId, facultyId, employeeId, departmentId, designation, qualification, specialization, joiningDate, phone, officeRoom,
    });

    res.status(201).json({
        message: "new faculty added",
        Faculty: {
            id: faculty._id,
            facultyId: faculty.facultyId,
            designation: faculty.designation,
            qualification: faculty.qualification,
            specialization: faculty.specialization,
            phone: faculty.phone,
            officeRoom: faculty.officeRoom,
        },
    });
}

async function assignedSubjects(userId) {
    const faculty = await getFacultyForUser(userId);
    const assigned = await facultySubjectModel
        .find({ facultyId: faculty._id })
        .populate("subjectId", "name code semester departmentId credits type");
    return assigned.map((a) => a.subjectId).filter(Boolean);
}

// GET /api/faculty/assigned-subjects  (names only — legacy)
async function seeSubject(req, res) {
    const subjects = await assignedSubjects(req.user.id);
    if (subjects.length === 0) {
        return res.status(404).json({ message: "No subjects assigned" });
    }
    res.status(200).json({ message: "class fetch", sub: subjects.map((s) => s.name) });
}

// GET /api/faculty/subjects  (full subject docs with ids)
async function getMySubjects(req, res) {
    res.status(200).json({ subjects: await assignedSubjects(req.user.id) });
}

// GET /api/faculty/students?subjectId=
async function getStudentsForSubject(req, res) {
    const { subjectId } = req.query;
    if (!subjectId || !mongoose.isValidObjectId(subjectId)) {
        return res.status(400).json({ message: "valid subjectId is required" });
    }
    const subject = await subjectModel.findById(subjectId);
    if (!subject) {
        return res.status(404).json({ message: "Subject not found" });
    }

    if (req.user.role === "faculty") {
        const faculty = await getFacultyForUser(req.user.id);
        await assertTeaches(faculty._id, subject._id);
    }

    const filter = { semester: subject.semester, status: "active" };
    if (subject.departmentId) filter.departmentId = subject.departmentId;

    const students = await studentModel
        .find(filter)
        .populate("userId", "name email")
        .sort({ rollNumber: 1 });

    res.status(200).json({
        students: students.map((s) => ({
            _id: s._id,
            studentId: s.studentId,
            rollNumber: s.rollNumber,
            section: s.section,
            semester: s.semester,
            name: s.userId ? s.userId.name : "",
            email: s.userId ? s.userId.email : "",
        })),
    });
}

module.exports = {
    getMySubjects,
    getStudentsForSubject,
    createFacultyProfile,
    seeSubject,
};

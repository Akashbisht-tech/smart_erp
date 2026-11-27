const timetableModel = require("../models/timetable.model");
const studentModel = require("../models/students.model");
const { getFacultyForUser, assertTeaches } = require("../services/access.service");

const FIELDS = ["departmentId", "subjectId", "facultyId", "semester", "section", "day", "startTime", "endTime", "room", "type"];
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

function pick(body) {
    return Object.fromEntries(FIELDS.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));
}

function validateTimes({ startTime, endTime }) {
    if (startTime !== undefined && !TIME.test(startTime)) return "startTime must be HH:MM (24h)";
    if (endTime !== undefined && !TIME.test(endTime)) return "endTime must be HH:MM (24h)";
    if (startTime && endTime && endTime <= startTime) return "endTime must be after startTime";
    return null;
}

/** Faculty can only schedule themselves, for subjects they teach. */
async function enforceFacultyScope(user, data) {
    if (user.role !== "faculty") return;
    const faculty = await getFacultyForUser(user.id);
    data.facultyId = faculty._id;
    if (data.subjectId) await assertTeaches(faculty._id, data.subjectId);
}

/** Rejects a slot that overlaps another class for the same section or the same faculty member. */
async function findClash(data, excludeId) {
    const overlap = { day: data.day, startTime: { $lt: data.endTime }, endTime: { $gt: data.startTime } };
    if (excludeId) overlap._id = { $ne: excludeId };
    return timetableModel.findOne({
        ...overlap,
        $or: [
            { departmentId: data.departmentId, semester: data.semester, section: data.section },
            { facultyId: data.facultyId },
        ],
    });
}

// POST /api/timetable/create
async function createTimetable(req, res) {
    const data = pick(req.body);
    const bad = validateTimes(data);
    if (bad) return res.status(400).json({ message: bad });

    await enforceFacultyScope(req.user, data);

    if (await findClash(data)) {
        return res.status(409).json({ message: "This slot clashes with another class for the same section or faculty" });
    }

    const timetable = await timetableModel.create(data);
    res.status(201).json({ message: "Timetable created successfully", timetable });
}

// PUT /api/timetable/update/:id
async function updateTimetable(req, res) {
    const existing = await timetableModel.findById(req.params.id);
    if (!existing) {
        return res.status(404).json({ message: "Timetable not found" });
    }

    if (req.user.role === "faculty") {
        const faculty = await getFacultyForUser(req.user.id);
        if (!existing.facultyId.equals(faculty._id)) {
            return res.status(403).json({ message: "You can only edit your own classes" });
        }
    }

    const data = pick(req.body);
    await enforceFacultyScope(req.user, data);

    const merged = { ...existing.toObject(), ...data };
    const bad = validateTimes(merged);
    if (bad) return res.status(400).json({ message: bad });
    if (await findClash(merged, existing._id)) {
        return res.status(409).json({ message: "This slot clashes with another class for the same section or faculty" });
    }

    Object.assign(existing, data);
    await existing.save();

    res.status(200).json({ message: "Timetable updated successfully", timetable: existing });
}

// GET /api/timetable/student
async function getStudentTimetable(req, res) {
    const student = await studentModel.findOne({ userId: req.user.id });
    if (!student) {
        return res.status(404).json({ message: "Student profile not found" });
    }

    const filter = { semester: student.semester };
    if (student.section) filter.section = student.section;
    if (student.departmentId) filter.departmentId = student.departmentId;

    const timetable = await timetableModel
        .find(filter)
        .sort({ startTime: 1 })
        .populate("subjectId", "name code")
        .populate("facultyId", "facultyId designation")
        .populate("departmentId", "name");

    res.status(200).json({ message: "Student timetable fetched successfully", timetable });
}

// GET /api/timetable/faculty
async function getFacultyTimetable(req, res) {
    const faculty = await getFacultyForUser(req.user.id);

    const timetable = await timetableModel
        .find({ facultyId: faculty._id })
        .sort({ startTime: 1 })
        .populate("subjectId", "name code")
        .populate("departmentId", "name")
        .populate("facultyId", "facultyId designation");

    res.status(200).json({ message: "Faculty timetable fetched successfully", timetable });
}

module.exports = {
    createTimetable,
    updateTimetable,
    getStudentTimetable,
    getFacultyTimetable,
};

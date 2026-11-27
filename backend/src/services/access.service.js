const facultyModel = require("../models/faculty.model");
const facultySubjectModel = require("../models/facultySubject.model");

class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

/** Faculty profile for the logged-in user, or throws 404. */
async function getFacultyForUser(userId) {
    const faculty = await facultyModel.findOne({ userId });
    if (!faculty) throw new HttpError(404, "Faculty profile not found");
    return faculty;
}

/** Throws 403 unless the faculty member is assigned to the subject. */
async function assertTeaches(facultyId, subjectId) {
    const assigned = await facultySubjectModel.exists({ facultyId, subjectId });
    if (!assigned) throw new HttpError(403, "You are not assigned to this subject");
}

module.exports = { HttpError, getFacultyForUser, assertTeaches };

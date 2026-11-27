const mongoose = require("mongoose");

/**
 * Rejects requests whose :id route params are not valid Mongo ObjectIds.
 * Usage: router.param("id", validateObjectId)
 */
function validateObjectId(req, res, next, value) {
    if (!mongoose.isValidObjectId(value)) {
        return res.status(400).json({ message: "Invalid id" });
    }
    next();
}

function notFound(req, res) {
    res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

/**
 * Central error handler — every thrown/rejected error ends up here as JSON.
 * Express 5 forwards async errors automatically.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
    // Multer (upload) errors
    if (err.name === "MulterError") {
        const message = err.code === "LIMIT_FILE_SIZE" ? "File must be 5 MB or smaller" : err.message;
        return res.status(400).json({ message });
    }
    if (err.isUploadError) {
        return res.status(400).json({ message: err.message });
    }

    // Bad ObjectId or bad type in a query
    if (err instanceof mongoose.Error.CastError) {
        return res.status(400).json({ message: `Invalid ${err.path}` });
    }

    // Schema validation
    if (err instanceof mongoose.Error.ValidationError) {
        const details = Object.values(err.errors).map((e) => e.message);
        return res.status(400).json({ message: details.join(", "), errors: details });
    }

    // Unique index violation
    if (err.code === 11000) {
        const fields = Object.keys(err.keyPattern || err.keyValue || {});
        const message = fields.length === 1
            ? `That ${fields[0]} is already in use`
            : "This record already exists";
        return res.status(409).json({ message });
    }

    // Malformed JSON body
    if (err.type === "entity.parse.failed") {
        return res.status(400).json({ message: "Malformed JSON body" });
    }

    const status = err.status || err.statusCode || 500;
    if (status >= 500) console.error(err);
    res.status(status).json({
        message: status >= 500 ? "Internal server error" : err.message,
    });
}

module.exports = { validateObjectId, notFound, errorHandler };

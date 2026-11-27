const { verifyAccessToken } = require("../services/token.service");

function authMiddleware(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({ message: "Unauthorized" });
    }

    try {
        // { id, role, type: "access", iat, exp }
        req.user = verifyAccessToken(authHeader.slice(7));
        next();
    } catch {
        return res.status(401).json({ message: "Access token expired or invalid" });
    }
}

module.exports = authMiddleware;

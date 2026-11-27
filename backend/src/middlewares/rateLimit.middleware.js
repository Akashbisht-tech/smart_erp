/**
 * Tiny in-memory fixed-window rate limiter (single process, no dependency).
 *   router.post("/login", rateLimit({ windowMs: 15 * 60e3, max: 10 }), handler)
 */
function rateLimit({ windowMs, max, message = "Too many requests, please try again later", key }) {
    const hits = new Map();

    setInterval(() => {
        const now = Date.now();
        for (const [k, v] of hits) if (v.reset <= now) hits.delete(k);
    }, windowMs).unref();

    return (req, res, next) => {
        const id = key ? key(req) : req.ip;
        const now = Date.now();
        let entry = hits.get(id);
        if (!entry || entry.reset <= now) {
            entry = { count: 0, reset: now + windowMs };
            hits.set(id, entry);
        }
        entry.count++;
        if (entry.count > max) {
            res.set("Retry-After", Math.ceil((entry.reset - now) / 1000));
            return res.status(429).json({ message });
        }
        next();
    };
}

module.exports = rateLimit;

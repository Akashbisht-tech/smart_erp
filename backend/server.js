require("dotenv").config();

const connectDB = require("./src/config/db");
const app = require("./src/app");
const { generateAssignmentAlerts } = require("./src/controllers/assignment.controller");

const REQUIRED_ENV = ["MONGO_URI", "JWT_SECRET"];
const missing = REQUIRED_ENV.filter((k) => !process.env[k]);
if (missing.length) {
    console.error(`Missing required environment variables: ${missing.join(", ")}`);
    process.exit(1);
}

const PORT = process.env.PORT || 5000;

async function start() {
    await connectDB();

    app.listen(PORT, () => {
        console.log(`server running on port ${PORT}`);
    });

    // Remind students about assignments due within 24h (deduplicated), hourly.
    generateAssignmentAlerts();
    setInterval(generateAssignmentAlerts, 60 * 60 * 1000).unref();
}

start();

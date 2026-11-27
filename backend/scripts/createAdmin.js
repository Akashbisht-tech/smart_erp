/**
 * Create an admin account, or reset an existing account's password and make it admin.
 *
 *   npm run create-admin                                   -> admin@demo.smarterp.in / Admin@123
 *   npm run create-admin -- you@college.edu NewPass123 "Your Name"
 */
require("dotenv").config({ quiet: true });
const mongoose = require("mongoose");
const User = require("../src/models/user.model");

const [email = "admin@demo.smarterp.in", password = "Admin@123", name = "Demo Admin"] = process.argv.slice(2);

async function main() {
    if (password.length < 6) throw new Error("Password must be at least 6 characters");
    await mongoose.connect(process.env.MONGO_URI, { dbName: "smart_erp" });

    let user = await User.findOne({ email: email.toLowerCase().trim() });
    if (user) {
        user.password = password; // re-hashed by the model's pre-save hook
        user.role = "admin";
        user.isActive = true;
        await user.save();
        console.log(`Updated existing account → admin, password reset.`);
    } else {
        user = await User.create({ name, email, password, role: "admin" });
        console.log(`Created new admin account.`);
    }
    console.log(`\n  Email:    ${user.email}\n  Password: ${password}\n  Role:     ${user.role}`);
}

main()
    .catch((err) => {
        console.error("Failed:", err.message);
        process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());

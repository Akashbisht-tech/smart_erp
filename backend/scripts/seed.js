/**
 * Demo data seeder — adds departments, subjects, faculty, students, timetable,
 * attendance, marks, assignments and notices.
 *
 *   npm run seed
 *
 * Safe to re-run: it only ADDS data and skips anything that already exists
 * (matched by email, code, studentId, etc.). It never deletes or overwrites.
 * All demo accounts use the @demo.smarterp.in email domain.
 */
require("dotenv").config({ quiet: true });
const mongoose = require("mongoose");

const User = require("../src/models/user.model");
const Department = require("../src/models/department.model");
const Subject = require("../src/models/subject.model");
const Faculty = require("../src/models/faculty.model");
const FacultySubject = require("../src/models/facultySubject.model");
const Student = require("../src/models/students.model");
const Timetable = require("../src/models/timetable.model");
const Attendance = require("../src/models/attendance.model");
const Marks = require("../src/models/marks.model");
const Assignment = require("../src/models/assignments.model");
const Notice = require("../src/models/notices.model");

const DOMAIN = "demo.smarterp.in";
const FACULTY_PASSWORD = "Faculty@123";
const STUDENT_PASSWORD = "Student@123";
const ADMIN_PASSWORD = "Admin@123";
const SEMESTER = 3;
const ADMISSION_YEAR = 2024;
const ATTENDANCE_WEEKS = 4;

// ---------- data ----------
const DEPARTMENTS = [
  { code: "CSE", name: "Computer Science & Engineering", establishedYear: 1998, description: "Software, systems and theory of computation." },
  { code: "ECE", name: "Electronics & Communication Engineering", establishedYear: 2001, description: "Circuits, signals and communication systems." },
  { code: "ME", name: "Mechanical Engineering", establishedYear: 1995, description: "Design, thermal and manufacturing engineering." },
];

const SUBJECTS = [
  { code: "CS301", name: "Data Structures", dept: "CSE", credits: 4, type: "theory" },
  { code: "CS302", name: "Database Management Systems", dept: "CSE", credits: 4, type: "both" },
  { code: "CS303", name: "Operating Systems", dept: "CSE", credits: 3, type: "theory" },
  { code: "EC301", name: "Digital Electronics", dept: "ECE", credits: 4, type: "both" },
  { code: "EC302", name: "Signals & Systems", dept: "ECE", credits: 3, type: "theory" },
  { code: "ME301", name: "Thermodynamics", dept: "ME", credits: 4, type: "theory" },
  { code: "ME302", name: "Strength of Materials", dept: "ME", credits: 3, type: "both" },
];

// subjects: which subject codes each faculty member teaches
const FACULTY = [
  { name: "Dr. Anil Kapoor", slug: "anil.kapoor", facultyId: "DEMOFAC01", employeeId: "DEMOEMP01", dept: "CSE", designation: "professor", qualification: "PhD", specialization: "Algorithms", subjects: ["CS301"] },
  { name: "Dr. Meera Nair", slug: "meera.nair", facultyId: "DEMOFAC02", employeeId: "DEMOEMP02", dept: "CSE", designation: "associate_professor", qualification: "PhD", specialization: "Databases", subjects: ["CS302"] },
  { name: "Prof. Sanjay Gupta", slug: "sanjay.gupta", facultyId: "DEMOFAC03", employeeId: "DEMOEMP03", dept: "CSE", designation: "assistant_professor", qualification: "M.Tech", specialization: "Operating Systems", subjects: ["CS303"] },
  { name: "Dr. Kavita Rao", slug: "kavita.rao", facultyId: "DEMOFAC04", employeeId: "DEMOEMP04", dept: "ECE", designation: "hod", qualification: "PhD", specialization: "VLSI Design", subjects: ["EC301", "EC302"] },
  { name: "Prof. Rajesh Iyer", slug: "rajesh.iyer", facultyId: "DEMOFAC05", employeeId: "DEMOEMP05", dept: "ME", designation: "associate_professor", qualification: "PhD", specialization: "Thermal Engineering", subjects: ["ME301"] },
  { name: "Ms. Pooja Desai", slug: "pooja.desai", facultyId: "DEMOFAC06", employeeId: "DEMOEMP06", dept: "ME", designation: "lecturer", qualification: "M.Tech", specialization: "Solid Mechanics", subjects: ["ME302"] },
];

const STUDENT_NAMES = {
  CSE: ["Aarav Sharma", "Ananya Verma", "Rohan Mehta", "Ishita Singh", "Kabir Malhotra", "Diya Patel", "Arjun Reddy", "Sneha Kulkarni", "Vivaan Joshi", "Riya Chatterjee", "Aditya Menon", "Tanvi Bhat"],
  ECE: ["Harsh Agarwal", "Neha Pillai", "Siddharth Jain", "Pooja Mishra", "Karan Thakur", "Aditi Ghosh", "Manav Saxena", "Shreya Das"],
  ME: ["Yash Chauhan", "Nikita Rane", "Pranav Hegde", "Simran Kaur", "Dev Bansal", "Kriti Arora"],
};
const GUARDIANS = ["Rakesh", "Sunita", "Mahesh", "Anjali", "Vijay", "Kiran", "Suresh", "Lata"];

// Weekly slots per subject: [day, start, end, room, type]
const SLOTS = {
  CS301: [["Monday", "09:00", "10:00", "LH-101", "lecture"], ["Wednesday", "09:00", "10:00", "LH-101", "lecture"], ["Friday", "11:00", "13:00", "CS-Lab-1", "lab"]],
  CS302: [["Monday", "10:00", "11:00", "LH-101", "lecture"], ["Thursday", "09:00", "10:00", "LH-101", "lecture"], ["Tuesday", "14:00", "16:00", "CS-Lab-2", "lab"]],
  CS303: [["Tuesday", "09:00", "10:00", "LH-101", "lecture"], ["Thursday", "10:00", "11:00", "LH-101", "lecture"], ["Saturday", "09:00", "10:00", "LH-101", "tutorial"]],
  EC301: [["Monday", "09:00", "10:00", "LH-201", "lecture"], ["Wednesday", "11:00", "13:00", "EC-Lab-1", "lab"]],
  EC302: [["Tuesday", "10:00", "11:00", "LH-201", "lecture"], ["Thursday", "09:00", "10:00", "LH-201", "lecture"]],
  ME301: [["Monday", "11:00", "12:00", "LH-301", "lecture"], ["Wednesday", "10:00", "11:00", "LH-301", "lecture"], ["Friday", "09:00", "10:00", "LH-301", "tutorial"]],
  ME302: [["Tuesday", "11:00", "12:00", "LH-301", "lecture"], ["Thursday", "14:00", "16:00", "ME-Workshop", "lab"]],
};

const ASSIGNMENTS = [
  { subject: "CS301", title: "Implement a doubly linked list", description: "Implement insert, delete and reverse for a doubly linked list. Submit your code and sample output as a PDF.", dueInDays: 3, maxMarks: 10 },
  { subject: "CS302", title: "ER diagram for a library system", description: "Design an ER diagram and convert it to a relational schema in 3NF.", dueInDays: 7, maxMarks: 20 },
  { subject: "CS303", title: "CPU scheduling comparison", description: "Compare FCFS, SJF and Round Robin on the given workload and report average waiting time.", dueInDays: -2, maxMarks: 15 },
  { subject: "EC301", title: "Design a 4-bit ripple carry adder", description: "Draw the circuit and verify with a truth table.", dueInDays: 5, maxMarks: 10 },
  { subject: "ME301", title: "Carnot cycle problem set", description: "Solve problems 1-8 from the unit 2 worksheet.", dueInDays: 1, maxMarks: 10 },
];

const NOTICES = [
  { title: "Mid-semester examinations from 10 December", content: "The mid-semester examination schedule is published. Exams run from 10 to 17 December. Carry your ID card to every exam.", targetRole: "all" },
  { title: "Faculty meeting on Friday at 4 PM", content: "All faculty members are requested to attend the academic council meeting in the conference hall.", targetRole: "faculty" },
  { title: "Workshop: Introduction to Machine Learning", content: "A two-day hands-on ML workshop is open for CSE students. Register with your class representative.", targetRole: "student", dept: "CSE" },
];

// ---------- helpers ----------
// Deterministic pseudo-random so re-runs produce the same data.
let seed = 42;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);

const counts = {};
const bump = (k) => (counts[k] = (counts[k] || 0) + 1);

async function findOrCreate(Model, query, data, label) {
  const existing = await Model.findOne(query);
  if (existing) return existing;
  bump(label);
  return Model.create(data);
}

function gradeFor(pct) {
  if (pct >= 90) return "O";
  if (pct >= 80) return "A+";
  if (pct >= 70) return "A";
  if (pct >= 60) return "B+";
  if (pct >= 50) return "B";
  if (pct >= 40) return "C";
  return "F";
}

function pastDatesFor(day, weeks) {
  const names = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const target = names.indexOf(day);
  const dates = [];
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - 1); // start from yesterday
  while (dates.length < weeks) {
    if (d.getDay() === target) dates.push(new Date(d));
    d.setDate(d.getDate() - 1);
  }
  return dates;
}

// ---------- main ----------
async function main() {
  if (!process.env.MONGO_URI) throw new Error("MONGO_URI is not set in .env");
  await mongoose.connect(process.env.MONGO_URI, { dbName: "smart_erp" });
  console.log(`Connected to ${mongoose.connection.name}. Seeding…`);

  // Admin (only if none exists — never touch an existing admin)
  let admin = await User.findOne({ role: "admin" });
  if (!admin) {
    admin = await User.create({ name: "Demo Admin", email: `admin@${DOMAIN}`, password: ADMIN_PASSWORD, role: "admin" });
    bump("admin");
  }

  // Departments (reuse existing ones with the same code)
  const dept = {};
  for (const d of DEPARTMENTS) {
    dept[d.code] = await findOrCreate(Department, { code: d.code }, d, "departments");
  }

  // Subjects
  const subj = {};
  for (const s of SUBJECTS) {
    subj[s.code] = await findOrCreate(
      Subject,
      { code: s.code },
      { name: s.name, code: s.code, departmentId: dept[s.dept]._id, semester: SEMESTER, credits: s.credits, type: s.type },
      "subjects"
    );
  }

  // Faculty (user + profile) and subject assignments
  const fac = {};
  for (const f of FACULTY) {
    const email = `${f.slug}@${DOMAIN}`;
    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({ name: f.name, email, password: FACULTY_PASSWORD, role: "faculty", phone: `98${String(10000000 + Math.floor(rand() * 89999999))}` });
      bump("faculty users");
    }
    const profile = await findOrCreate(
      Faculty,
      { userId: user._id },
      {
        userId: user._id, facultyId: f.facultyId, employeeId: f.employeeId, departmentId: dept[f.dept]._id,
        designation: f.designation, qualification: f.qualification, specialization: f.specialization,
        joiningDate: new Date(2015 + Math.floor(rand() * 8), Math.floor(rand() * 12), 1),
        officeRoom: `${f.dept}-${100 + Math.floor(rand() * 50)}`,
      },
      "faculty profiles"
    );
    for (const code of f.subjects) {
      fac[code] = profile;
      await findOrCreate(FacultySubject, { facultyId: profile._id, subjectId: subj[code]._id }, { facultyId: profile._id, subjectId: subj[code]._id }, "faculty-subject links");
    }
  }

  // Students (user + profile). Each gets an "attendance habit" so the data shows a realistic spread.
  const students = [];
  for (const [code, names] of Object.entries(STUDENT_NAMES)) {
    for (let i = 0; i < names.length; i++) {
      const name = names[i];
      const roll = String(i + 1).padStart(2, "0");
      const studentId = `24${code}${roll}D`;
      const email = `${name.toLowerCase().replace(/[^a-z]+/g, ".")}@${DOMAIN}`;
      const section = code === "CSE" ? (i < names.length / 2 ? "A" : "B") : "A";

      let user = await User.findOne({ email });
      if (!user) {
        user = await User.create({ name, email, password: STUDENT_PASSWORD, role: "student", phone: `97${String(10000000 + Math.floor(rand() * 89999999))}` });
        bump("student users");
      }
      let profile = await Student.findOne({ userId: user._id });
      if (!profile) {
        if (await Student.exists({ studentId })) {
          console.warn(`  skipped ${name}: studentId ${studentId} already used`);
          continue;
        }
        profile = await Student.create({
          userId: user._id, studentId, rollNumber: `${code}-${roll}`, departmentId: dept[code]._id,
          semester: SEMESTER, section, admissionYear: ADMISSION_YEAR,
          gender: i % 2 === 0 ? "male" : "female",
          dateOfBirth: new Date(2005, Math.floor(rand() * 12), 1 + Math.floor(rand() * 28)),
          guardianName: `${GUARDIANS[i % GUARDIANS.length]} ${name.split(" ")[1]}`,
          guardianPhone: `99${String(10000000 + Math.floor(rand() * 89999999))}`,
          address: `${10 + i}, Campus Road, Bhubaneswar`,
        });
        bump("student profiles");
      }
      // habit: most students ~85-95%, a few at risk (~55-70%)
      const habit = i % 5 === 3 ? 0.55 + rand() * 0.15 : 0.82 + rand() * 0.15;
      students.push({ profile, dept: code, section, habit, ability: 0.45 + rand() * 0.5 });
    }
  }

  // Timetable (CSE runs for both sections A and B)
  for (const [code, slots] of Object.entries(SLOTS)) {
    const s = SUBJECTS.find((x) => x.code === code);
    const sections = s.dept === "CSE" ? ["A", "B"] : ["A"];
    for (const section of sections) {
      for (const [day, startTime, endTime, room, type] of slots) {
        // Section B: morning slots move to the afternoon and afternoon slots to the morning,
        // so neither the section nor the teacher is double-booked.
        const startHour = Number(startTime.slice(0, 2));
        const shift = section === "B" ? (startHour < 13 ? 4 : -4) : 0;
        const st = `${String(Number(startTime.slice(0, 2)) + shift).padStart(2, "0")}:00`;
        const et = `${String(Number(endTime.slice(0, 2)) + shift).padStart(2, "0")}:00`;
        await findOrCreate(
          Timetable,
          { subjectId: subj[code]._id, section, day, startTime: st },
          { departmentId: dept[s.dept]._id, subjectId: subj[code]._id, facultyId: fac[code]._id, semester: SEMESTER, section, day, startTime: st, endTime: et, room, type },
          "timetable slots"
        );
      }
    }
  }

  // Attendance: every class day for the last few weeks
  const attendanceOps = [];
  for (const [code, slots] of Object.entries(SLOTS)) {
    const s = SUBJECTS.find((x) => x.code === code);
    const roster = students.filter((st) => st.dept === s.dept);
    for (const [day] of slots) {
      for (const date of pastDatesFor(day, ATTENDANCE_WEEKS)) {
        for (const st of roster) {
          const r = rand();
          const status = r < st.habit ? (r > st.habit - 0.05 ? "late" : "present") : r > 0.97 ? "excused" : "absent";
          attendanceOps.push({
            updateOne: {
              filter: { studentId: st.profile._id, subjectId: subj[code]._id, date, lectureNumber: 1 },
              update: { $setOnInsert: { facultyId: fac[code]._id, status } },
              upsert: true,
            },
          });
        }
      }
    }
  }
  if (attendanceOps.length) {
    const res = await Attendance.bulkWrite(attendanceOps, { ordered: false });
    if (res.upsertedCount) counts["attendance records"] = res.upsertedCount;
  }

  // Marks: one mid-semester score (out of 50) per student per subject
  const marksOps = [];
  for (const st of students) {
    for (const s of SUBJECTS.filter((x) => x.dept === st.dept)) {
      const obtained = Math.max(8, Math.min(50, Math.round(50 * (st.ability + (rand() - 0.5) * 0.2))));
      marksOps.push({
        updateOne: {
          filter: { studentId: st.profile._id, subjectId: subj[s.code]._id, examId: null },
          update: { $setOnInsert: { marksObtained: obtained, maxMarks: 50, grade: gradeFor((obtained / 50) * 100), remarks: obtained < 20 ? "Needs improvement" : undefined } },
          upsert: true,
        },
      });
    }
  }
  if (marksOps.length) {
    const res = await Marks.bulkWrite(marksOps, { ordered: false });
    if (res.upsertedCount) counts["marks records"] = res.upsertedCount;
  }

  // Assignments
  for (const a of ASSIGNMENTS) {
    const s = SUBJECTS.find((x) => x.code === a.subject);
    await findOrCreate(
      Assignment,
      { title: a.title, subjectId: subj[a.subject]._id },
      {
        title: a.title, description: a.description, subjectId: subj[a.subject]._id, facultyId: fac[a.subject]._id,
        assignedTo: dept[s.dept]._id, dueDate: new Date(Date.now() + a.dueInDays * 86400000), maxMarks: a.maxMarks, status: "published",
      },
      "assignments"
    );
  }

  // Notices
  for (const n of NOTICES) {
    await findOrCreate(
      Notice,
      { title: n.title },
      { title: n.title, content: n.content, targetRole: n.targetRole, departmentId: n.dept ? dept[n.dept]._id : undefined, createdBy: admin._id, isPublished: true, publishedAt: new Date() },
      "notices"
    );
  }

  console.log("\nAdded:");
  if (!Object.keys(counts).length) console.log("  nothing new — demo data already present");
  for (const [k, v] of Object.entries(counts)) console.log(`  ${String(v).padStart(4)}  ${k}`);

  console.log("\nDemo logins:");
  if (counts.admin) console.log(`  admin    admin@${DOMAIN} / ${ADMIN_PASSWORD}`);
  console.log(`  faculty  ${FACULTY[0].slug}@${DOMAIN} / ${FACULTY_PASSWORD}   (all ${FACULTY.length} faculty use this password)`);
  const first = STUDENT_NAMES.CSE[0].toLowerCase().replace(/[^a-z]+/g, ".");
  console.log(`  student  ${first}@${DOMAIN} / ${STUDENT_PASSWORD}   (all students use this password)`);
}

main()
  .catch((err) => {
    console.error("Seed failed:", err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());

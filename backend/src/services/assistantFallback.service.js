/**
 * Rule-based answers used when Gemini is unavailable (no key, bad key, outage).
 * Works only from the student's own computed data, so it never guesses.
 */

const has = (q, ...words) => words.some((w) => q.includes(w));
const pct = (n) => `${Number(n).toFixed(1)}%`;
const classes = (n) => `${n} class${n === 1 ? "" : "es"}`;

function findSubject(q, list, key = "subjectCode", nameKey = "subjectName") {
    return list.find(
        (s) => (s[key] && q.includes(String(s[key]).toLowerCase())) ||
               (s[nameKey] && q.includes(String(s[nameKey]).toLowerCase()))
    );
}

function attendanceAnswer(q, a) {
    if (!a.totalClasses) return "No attendance has been recorded for you yet.";

    const subject = findSubject(q, a.subjects);
    if (subject) {
        const status = subject.attendancePercentage >= 75 ? "above" : "below";
        return `Your attendance in ${subject.subjectCode} (${subject.subjectName}) is ${pct(subject.attendancePercentage)} — ` +
            `${subject.presentClasses + subject.lateClasses} of ${subject.totalClasses} classes attended. That is ${status} the 75% requirement.`;
    }

    if (has(q, "lowest", "worst", "least", "minimum")) {
        const s = a.lowestAttendanceSubject;
        return `Your lowest attendance is in ${s.subjectCode} (${s.subjectName}) at ${pct(s.attendancePercentage)}.`;
    }
    if (has(q, "highest", "best", "most", "maximum")) {
        const s = a.highestAttendanceSubject;
        return `Your highest attendance is in ${s.subjectCode} (${s.subjectName}) at ${pct(s.attendancePercentage)}.`;
    }
    if (has(q, "miss", "skip", "bunk", "leave", "absent")) {
        return a.classesCanMiss > 0
            ? `You can miss ${classes(a.classesCanMiss)} in a row and still stay at or above 75% overall (currently ${pct(a.attendancePercentage)}).`
            : a.isEligibleFor75Percent
                ? `You're right at the 75% line (${pct(a.attendancePercentage)}), so you shouldn't miss any more classes.`
                : `You're below 75% (${pct(a.attendancePercentage)}), so you shouldn't miss any classes. You need to attend the next ${classes(a.classesNeededFor75Percent)} in a row to get back to 75%.`;
    }
    if (has(q, "need", "reach", "recover", "improve", "how many")) {
        return a.isEligibleFor75Percent
            ? `You're already at ${pct(a.attendancePercentage)}, above the 75% requirement — no extra classes needed.`
            : `You need to attend the next ${classes(a.classesNeededFor75Percent)} in a row to reach 75% (currently ${pct(a.attendancePercentage)}).`;
    }
    if (has(q, "eligible", "eligibility", "75", "allowed", "debar", "detain")) {
        const low = a.subjects.filter((s) => s.attendancePercentage < 75).map((s) => s.subjectCode);
        return a.isEligibleFor75Percent
            ? `Yes — your overall attendance is ${pct(a.attendancePercentage)}, above 75%.` + (low.length ? ` But you're below 75% in ${low.join(", ")}.` : "")
            : `Not yet — your overall attendance is ${pct(a.attendancePercentage)}, below 75%.` + (low.length ? ` Subjects below 75%: ${low.join(", ")}.` : "");
    }

    const low = a.subjects.filter((s) => s.attendancePercentage < 75).map((s) => `${s.subjectCode} (${pct(s.attendancePercentage)})`);
    return `Your overall attendance is ${pct(a.attendancePercentage)} — ${a.presentClasses + a.lateClasses} of ${a.totalClasses} classes attended.` +
        (low.length ? ` Below 75% in: ${low.join(", ")}.` : " You're above 75% in every subject.");
}

function marksAnswer(q, m) {
    if (!m.subjects.length) return "No marks have been published for you yet.";
    const subject = findSubject(q, m.subjects);
    if (subject) {
        return `In ${subject.subjectCode} (${subject.subjectName}) you scored ${subject.marksObtained}/${subject.maxMarks} (${pct(subject.percentage)})` +
            (subject.grade ? `, grade ${subject.grade}.` : ".");
    }
    const sorted = [...m.subjects].sort((x, y) => x.percentage - y.percentage);
    if (has(q, "lowest", "worst", "weak", "improve")) {
        const s = sorted[0];
        return `Your weakest subject is ${s.subjectCode} (${s.subjectName}) at ${pct(s.percentage)} — ${s.marksObtained}/${s.maxMarks}.`;
    }
    if (has(q, "highest", "best", "strong", "top")) {
        const s = sorted[sorted.length - 1];
        return `Your best subject is ${s.subjectCode} (${s.subjectName}) at ${pct(s.percentage)} — ${s.marksObtained}/${s.maxMarks}.`;
    }
    return `Your overall marks are ${pct(m.overallPercentage)} (${m.totalObtained}/${m.totalMaximum}). ` +
        `By subject: ${m.subjects.map((s) => `${s.subjectCode} ${pct(s.percentage)}`).join(", ")}.`;
}

function assignmentsAnswer(as) {
    if (!as.pending.length) return "You have no pending assignments. 🎉";
    const list = as.pending
        .map((x) => `• ${x.title} (${x.subjectCode}) — ${x.overdue ? "overdue since" : "due"} ${x.due}`)
        .join("\n");
    return `You have ${as.pending.length} pending assignment${as.pending.length === 1 ? "" : "s"}:\n${list}`;
}

function scheduleAnswer(t) {
    if (!t.today.length) return `You have no classes scheduled today (${t.dayName}).`;
    return `Today (${t.dayName}) you have:\n` +
        t.today.map((c) => `• ${c.startTime}–${c.endTime} ${c.subjectCode} ${c.subjectName}${c.room ? ` in ${c.room}` : ""}`).join("\n");
}

function riskAnswer(r, a, m) {
    if (r.level === "Low") return `Your academic risk is Low — attendance ${pct(a.attendancePercentage)}, marks ${pct(m.overallPercentage)}. Keep it up!`;
    return `Your academic risk is ${r.level}. ${r.reasons.join(". ")}.` +
        (!a.isEligibleFor75Percent && a.totalClasses ? ` Attending the next ${classes(a.classesNeededFor75Percent)} in a row would bring attendance back to 75%.` : "");
}

function answerOffline(question, ctx) {
    const q = question.toLowerCase();

    // Order matters: the most specific intent wins.
    if (has(q, "assignment", "homework", "submit", "deadline")) return assignmentsAnswer(ctx.assignments);
    if (has(q, "attend", "present", "absent", "miss", "skip", "bunk", "75", "eligib", "debar", "detain")) {
        return attendanceAnswer(q, ctx.attendance);
    }
    if (has(q, "today", "timetable", "schedule", "next class", "lecture")) return scheduleAnswer(ctx.timetable);
    if (has(q, "risk", "danger", "safe", "on track", "status")) return riskAnswer(ctx.risk, ctx.attendance, ctx.marks);
    if (has(q, "mark", "score", "grade", "result", "exam", "cgpa", "gpa", "perform", "subject")) return marksAnswer(q, ctx.marks);
    if (has(q, "due")) return assignmentsAnswer(ctx.assignments);
    if (has(q, "class", "lowest", "highest")) return attendanceAnswer(q, ctx.attendance);

    return "I can help with your attendance, marks, assignments, today's classes and academic risk. " +
        "Try asking “How many classes can I miss?” or “What are my marks in CS301?”";
}

module.exports = { answerOffline };

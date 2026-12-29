const express = require("express");
const fs = require("fs");
const path = require("path");

const PORT = Number(process.env.PORT) || 3020;
const ROOT = __dirname;
const SEED_PATH = path.join(ROOT, "data", "seed.json");
const RUNTIME_PATH = path.join(ROOT, "data", "runtime.json");

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function writeRuntime(state) {
  fs.writeFileSync(RUNTIME_PATH, JSON.stringify(state, null, 2));
}

function loadState() {
  if (!fs.existsSync(RUNTIME_PATH)) {
    writeRuntime(readJson(SEED_PATH));
  }
  return readJson(RUNTIME_PATH);
}

function overlap(a, b) {
  return a.filter((value) => b.includes(value));
}

function styleScore(a, b) {
  if (a === b) return 3;
  const pair = [a, b].sort().join("+");
  if (pair === "discussion+problem-sets") return 2;
  if (pair === "problem-sets+quiet") return 2;
  return 1;
}

function pairScore(left, right, subject) {
  if (!left.subjects.includes(subject) || !right.subjects.includes(subject)) return null;
  const slots = overlap(left.slots, right.slots);
  if (!slots.length) return null;
  const style = styleScore(left.style, right.style);
  const zone = left.zone === right.zone ? 2 : 0;
  return {
    score: slots.length * 3 + style + zone,
    slots,
    style,
    zone,
  };
}

function takenIds(state, subject) {
  const ids = new Set();
  for (const group of state.groups) {
    if (group.subject === subject && group.status === "confirmed") {
      group.memberIds.forEach((id) => ids.add(id));
    }
  }
  return ids;
}

function suggestGroups(state, subject) {
  const taken = takenIds(state, subject);
  const pool = state.students.filter((student) => student.subjects.includes(subject) && !taken.has(student.id));
  const unused = new Set(pool.map((student) => student.id));
  const byId = Object.fromEntries(pool.map((student) => [student.id, student]));
  const suggestions = [];

  while (unused.size >= 2) {
    let best = null;
    const ids = [...unused];
    for (let i = 0; i < ids.length; i += 1) {
      for (let j = i + 1; j < ids.length; j += 1) {
        const scored = pairScore(byId[ids[i]], byId[ids[j]], subject);
        if (scored && (!best || scored.score > best.score)) {
          best = { left: ids[i], right: ids[j], ...scored };
        }
      }
    }
    if (!best) break;

    const members = [best.left, best.right];
    unused.delete(best.left);
    unused.delete(best.right);

    const ranked = [...unused]
      .map((id) => {
        const scores = members.map((memberId) => pairScore(byId[id], byId[memberId], subject)).filter(Boolean);
        if (scores.length !== members.length) return null;
        return {
          id,
          score: scores.reduce((sum, item) => sum + item.score, 0),
          slots: scores.reduce((shared, item) => overlap(shared, item.slots), scores[0].slots),
        };
      })
      .filter((item) => item && item.slots.length)
      .sort((a, b) => b.score - a.score);

    for (const candidate of ranked) {
      if (members.length >= 3) break;
      members.push(candidate.id);
      unused.delete(candidate.id);
    }

    const people = members.map((id) => byId[id]);
    const sharedSlots = people.reduce((slots, person) => overlap(slots, person.slots), people[0].slots);
    const styles = [...new Set(people.map((person) => person.style))];
    const zones = [...new Set(people.map((person) => person.zone))];
    suggestions.push({
      id: `suggest-${subject}-${suggestions.length + 1}`,
      subject,
      memberIds: members,
      members: people,
      sharedSlots,
      score: best.score + members.length,
      reason: `Shared slots: ${sharedSlots.join(", ") || "partial overlap"}. Styles: ${styles.join(", ")}. Zones: ${zones.join(", ")}.`,
    });
  }

  const unmatched = [...unused].map((id) => byId[id]);
  return { suggestions, unmatched };
}

function decorate(state, subject) {
  const chosen = subject || state.lastSubject || state.subjects[0];
  const match = suggestGroups(state, chosen);
  const groups = state.groups.map((group) => ({
    ...group,
    members: group.memberIds.map((id) => state.students.find((student) => student.id === id)).filter(Boolean),
  }));
  return {
    ...state,
    lastSubject: chosen,
    suggestions: match.suggestions,
    unmatched: match.unmatched,
    groups,
  };
}

const app = express();
app.use(express.json());
app.use(express.static(path.join(ROOT, "public")));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, app: "study-group-matcher", port: PORT });
});

app.get("/api/state", (req, res) => {
  const state = loadState();
  res.json(decorate(state, req.query.subject));
});

app.post("/api/match", (req, res) => {
  const state = loadState();
  const subject = String(req.body.subject || "");
  if (!state.subjects.includes(subject)) {
    res.status(400).json({ error: "Choose a seeded subject" });
    return;
  }
  state.lastSubject = subject;
  writeRuntime(state);
  res.json(decorate(state, subject));
});

app.post("/api/groups", (req, res) => {
  const state = loadState();
  const subject = String(req.body.subject || "");
  const memberIds = Array.isArray(req.body.memberIds) ? req.body.memberIds : [];
  if (!state.subjects.includes(subject) || memberIds.length < 2) {
    res.status(400).json({ error: "A subject and at least two members are required" });
    return;
  }
  const taken = takenIds(state, subject);
  if (memberIds.some((id) => taken.has(id))) {
    res.status(400).json({ error: "One or more students are already in a confirmed group for this subject" });
    return;
  }
  state.groups.unshift({
    id: `group-${Date.now()}`,
    subject,
    memberIds,
    status: "confirmed",
  });
  state.lastSubject = subject;
  writeRuntime(state);
  res.status(201).json(decorate(state, subject));
});

app.post("/api/groups/:id/join", (req, res) => {
  const state = loadState();
  const group = state.groups.find((entry) => entry.id === req.params.id);
  const studentId = String(req.body.studentId || "");
  if (!group) {
    res.status(404).json({ error: "Group not found" });
    return;
  }
  const student = state.students.find((entry) => entry.id === studentId);
  if (!student || !student.subjects.includes(group.subject)) {
    res.status(400).json({ error: "Student must study this subject" });
    return;
  }
  if (group.memberIds.includes(studentId)) {
    res.status(400).json({ error: "Student is already in this group" });
    return;
  }
  if (group.memberIds.length >= 4) {
    res.status(400).json({ error: "This group already has four members" });
    return;
  }
  if (takenIds(state, group.subject).has(studentId)) {
    res.status(400).json({ error: "Student is already in another confirmed group for this subject" });
    return;
  }
  group.memberIds.push(studentId);
  writeRuntime(state);
  res.json(decorate(state, group.subject));
});

app.post("/api/reset", (_req, res) => {
  const seed = readJson(SEED_PATH);
  writeRuntime(seed);
  res.json(decorate(seed));
});

app.listen(PORT, "127.0.0.1", () => {
  console.log(`Study Group Matcher running at http://127.0.0.1:${PORT}`);
});

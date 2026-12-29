const subjectSelect = document.getElementById("subjectSelect");
const matchBtn = document.getElementById("matchBtn");
const matchStatus = document.getElementById("matchStatus");
const suggestionList = document.getElementById("suggestionList");
const groupList = document.getElementById("groupList");
const groupSelect = document.getElementById("groupSelect");
const studentSelect = document.getElementById("studentSelect");
const joinForm = document.getElementById("joinForm");
const joinStatus = document.getElementById("joinStatus");
const studentList = document.getElementById("studentList");
const unmatched = document.getElementById("unmatched");
const resetBtn = document.getElementById("resetBtn");

let state = null;

async function api(path, options) {
  const response = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Request failed");
  return data;
}

function names(members) {
  return members.map((member) => member.name).join(", ");
}

function render() {
  const current = subjectSelect.value;
  subjectSelect.innerHTML = state.subjects.map((subject) => `<option value="${subject}">${subject}</option>`).join("");
  subjectSelect.value = state.subjects.includes(current) ? current : state.lastSubject;

  suggestionList.innerHTML = state.suggestions.length
    ? state.suggestions.map((group) => `
        <article class="card">
          <strong>${names(group.members)}</strong>
          <div class="muted">${group.reason}</div>
          <button type="button" data-confirm='${JSON.stringify(group.memberIds)}'>Confirm group</button>
        </article>
      `).join("")
    : `<p class="muted">No suggested groups for this subject yet. Click Find groups.</p>`;

  const subjectGroups = state.groups.filter((group) => group.subject === subjectSelect.value);
  groupList.innerHTML = subjectGroups.length
    ? subjectGroups.map((group) => `
        <article class="card">
          <strong>${group.subject}</strong>
          <div>${names(group.members)}</div>
          <div class="muted">${group.memberIds.length}/4 members</div>
        </article>
      `).join("")
    : `<p class="muted">No confirmed groups for this subject.</p>`;

  const openGroups = subjectGroups.filter((group) => group.memberIds.length < 4);
  groupSelect.innerHTML = openGroups.length
    ? openGroups.map((group) => `<option value="${group.id}">${names(group.members)}</option>`).join("")
    : `<option value="">No group with a free seat</option>`;

  const taken = new Set(subjectGroups.flatMap((group) => group.memberIds));
  const joinable = state.students.filter((student) => student.subjects.includes(subjectSelect.value) && !taken.has(student.id));
  studentSelect.innerHTML = joinable.length
    ? joinable.map((student) => `<option value="${student.id}">${student.name}</option>`).join("")
    : `<option value="">No eligible student</option>`;
  const canJoin = Boolean(openGroups.length && joinable.length);
  joinForm.querySelector("button").disabled = !canJoin;
  groupSelect.disabled = !canJoin;
  studentSelect.disabled = !canJoin;

  studentList.innerHTML = state.students.map((student) => `
    <article class="student">
      <strong>${student.name}</strong>
      <div class="muted">${student.year} · ${student.zone} · ${student.style}</div>
      <div>${student.subjects.join(", ")}</div>
      <div class="muted">${student.slots.join(" · ")}</div>
    </article>
  `).join("");

  unmatched.textContent = state.unmatched.length
    ? `Unmatched for ${subjectSelect.value}: ${state.unmatched.map((student) => student.name).join(", ")}`
    : "";
}

async function refresh(subject) {
  const query = subject ? `?subject=${encodeURIComponent(subject)}` : "";
  state = await api(`/api/state${query}`);
  render();
}

async function runMatch() {
  joinStatus.textContent = "";
  try {
    state = await api("/api/match", { method: "POST", body: JSON.stringify({ subject: subjectSelect.value }) });
    matchStatus.textContent = `Found ${state.suggestions.length} suggested group(s) for ${subjectSelect.value}.`;
    render();
  } catch (error) {
    matchStatus.textContent = error.message;
  }
}

matchBtn.addEventListener("click", runMatch);
subjectSelect.addEventListener("change", runMatch);

suggestionList.addEventListener("click", async (event) => {
  const raw = event.target.getAttribute("data-confirm");
  if (!raw) return;
  try {
    state = await api("/api/groups", {
      method: "POST",
      body: JSON.stringify({ subject: subjectSelect.value, memberIds: JSON.parse(raw) }),
    });
    matchStatus.textContent = "Group confirmed in this local demo.";
    render();
  } catch (error) {
    matchStatus.textContent = error.message;
  }
});

joinForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!groupSelect.value || !studentSelect.value) {
    joinStatus.textContent = "Confirm a group with a free seat first.";
    return;
  }
  try {
    state = await api(`/api/groups/${groupSelect.value}/join`, {
      method: "POST",
      body: JSON.stringify({ studentId: studentSelect.value }),
    });
    joinStatus.textContent = "Student joined the confirmed group.";
    render();
  } catch (error) {
    joinStatus.textContent = error.message;
  }
});

resetBtn.addEventListener("click", async () => {
  state = await api("/api/reset", { method: "POST", body: "{}" });
  matchStatus.textContent = "Demo data restored.";
  joinStatus.textContent = "";
  render();
});

refresh().catch((error) => {
  studentList.innerHTML = `<p>Could not load demo data: ${error.message}</p>`;
});

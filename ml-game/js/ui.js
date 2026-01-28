// js/ui.js
export const $ = (id) => document.getElementById(id);

export function logLine(msg = "") {
  const el = $("log");
  el.textContent += (el.textContent ? "\n" : "") + String(msg);
  el.scrollTop = el.scrollHeight;
}

export function renderPlayers(users, activeUserId) {
  const sel = $("activePlayerSelect");
  sel.innerHTML = "";
  for (const u of users) {
    const opt = document.createElement("option");
    opt.value = u.id;
    opt.textContent = u.username;
    sel.appendChild(opt);
  }
  sel.value = activeUserId ?? "";
}

export function renderPresetButtons(presetActions, onClickPreset) {
  const row = $("presetActionsRow");
  row.innerHTML = "";
  presetActions.forEach((a) => {
    const btn = document.createElement("button");
    btn.textContent = `${a.name} (cost=${a.cost}, diff=${a.difficulty}, time=${a.time})`;
    btn.onclick = () => onClickPreset(a);
    row.appendChild(btn);
  });
}

export function renderChallengeSelect(challenges) {
  const sel = $("challengeSelect");
  sel.innerHTML = "";
  challenges.forEach((c) => {
    const opt = document.createElement("option");
    opt.value = c.id;
    opt.textContent = c.name;
    sel.appendChild(opt);
  });
}

export function setChallengePrompt(text) {
  $("challengePrompt").textContent = text ?? "";
}

export function getChallengeInput() {
  return $("challengeInput").value ?? "";
}

export function clearChallengeInput() {
  $("challengeInput").value = "";
}

export function renderStatusPills({ bank, score, rank }) {
  $("bankBalancePill").textContent = String(bank ?? 0);
  $("scorePill").textContent = String(score ?? 0);
  $("rankPill").textContent = String(rank ?? "N/A");
}

export function renderLeaderboard(topRows, users, getBankBalanceByUserId) {
  const body = $("leaderboardBody");
  body.innerHTML = "";

  topRows.forEach((row) => {
    const tr = document.createElement("tr");
    const u = users.find((x) => x.id === row.userId);
    const bank = getBankBalanceByUserId(row.userId);
    tr.innerHTML = `<td>${row.rank}</td><td>${u ? u.username : row.userId}</td><td>${row.score}</td><td>${bank}</td>`;
    body.appendChild(tr);
  });
}

export function renderHistory(historyRowsNewestFirst) {
  const body = $("historyBody");
  body.innerHTML = "";

  historyRowsNewestFirst.forEach((h) => {
    const tr = document.createElement("tr");
    const time = (h.timestamp ?? "").replace("T", " ").replace("Z", "");
    tr.innerHTML = `
      <td class="mono">${time}</td>
      <td>${h.username ?? ""}</td>
      <td>${h.action?.name ?? ""}</td>
      <td>${h.actualOutcome ?? ""}</td>
      <td>${h.scoreDelta ?? 0}</td>
      <td>${h.bankBalance ?? ""}</td>
    `;
    body.appendChild(tr);
  });
}

export function renderMemStepsList(steps) {
  const host = $("memStepsList");
  host.innerHTML = "";
  if (!steps || steps.length === 0) return;

  const ul = document.createElement("ol");
  steps.forEach((s) => {
    const li = document.createElement("li");
    li.textContent = s;
    ul.appendChild(li);
  });
  host.appendChild(ul);
}

export function getActivePlayerId() {
  return $("activePlayerSelect").value;
}

export function getNewPlayerName() {
  return ($("newPlayerName").value ?? "").trim();
}

export function clearNewPlayerName() {
  $("newPlayerName").value = "";
}

export function getCustomActionForm() {
  const type = $("customType").value;
  const name = ($("customName").value ?? "").trim() || "Custom Action";
  const cost = Number($("customCost").value);
  const difficulty = Number($("customDifficulty").value);
  const time = Number($("customTime").value);

  return { type, name, cost, difficulty, time };
}

export function getSelectedChallengeId() {
  return $("challengeSelect").value;
}

export function getMemOrderInput() {
  return ($("memOrderInput").value ?? "").trim();
}

export function clearMemOrderInput() {
  $("memOrderInput").value = "";
}

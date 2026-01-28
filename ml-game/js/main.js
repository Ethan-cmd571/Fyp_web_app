// js/main.js
import {
  User,
  BankSystem,
  DataProcessor,
  AlgorithmSelector,
  PredictionModel,
  RewardSystem,
  PunishmentSystem,
  ScoreManager,
  Leaderboard,
  GameEngine,
  PRESET_ACTIONS,
  SUPERVISED_CHALLENGES,
  ML_STEPS_CORRECT,
  shuffleArray,
  arraysEqual,
  nowISO,
} from "./domain.js";

import { STORAGE_KEY, saveState, loadState, clearState, mapToObj } from "./storage.js";

import {
  $,
  logLine,
  renderPlayers,
  renderPresetButtons,
  renderChallengeSelect,
  setChallengePrompt,
  getChallengeInput,
  clearChallengeInput,
  renderStatusPills,
  renderLeaderboard,
  renderHistory,
  renderMemStepsList,
  getActivePlayerId,
  getNewPlayerName,
  clearNewPlayerName,
  getCustomActionForm,
  getSelectedChallengeId,
  getMemOrderInput,
  clearMemOrderInput,
} from "./ui.js";

// -----------------------------
// Engine setup
// -----------------------------
const modelA = new PredictionModel("EconomicModel-v1");
const modelB = new PredictionModel("BuildingModel-v1");
const modelC = new PredictionModel("GenericModel-v1");

const engine = new GameEngine({
  dataProcessor: new DataProcessor(),
  algorithmSelector: new AlgorithmSelector([modelA, modelB, modelC]),
  bankSystem: new BankSystem(50),
  rewardSystem: new RewardSystem(),
  punishmentSystem: new PunishmentSystem(),
  scoreManager: new ScoreManager(),
  leaderboard: new Leaderboard(),
});

let users = [];
let activeUserId = null;
let memStepsShuffled = [];

// -----------------------------
// Persistence
// -----------------------------
function snapshot() {
  const banks = {};
  for (const [uid, bank] of engine.bankByUserId.entries()) {
    banks[uid] = bank.getBalance();
  }

  return {
    users: users.map((u) => ({ id: u.id, username: u.username })),
    activeUserId,
    banks,
    scores: mapToObj(engine.leaderboard.scores),
    history: engine.history,
  };
}

function persist() {
  saveState(snapshot());
}

function restore(saved) {
  users = (saved.users ?? []).map((u) => new User(u.id, u.username));
  activeUserId = saved.activeUserId ?? (users[0]?.id ?? null);

  engine.bankByUserId = new Map();
  const banks = saved.banks ?? {};
  for (const [uid, bal] of Object.entries(banks)) {
    engine.bankByUserId.set(uid, new BankSystem(Number(bal) || 0));
  }

  engine.leaderboard.scores = new Map();
  const scores = saved.scores ?? {};
  for (const [uid, score] of Object.entries(scores)) {
    engine.leaderboard.scores.set(uid, Number(score) || 0);
  }

  engine.history = Array.isArray(saved.history) ? saved.history : [];
}

function getActiveUser() {
  return users.find((u) => u.id === activeUserId) ?? null;
}

function requireActiveUser() {
  const u = getActiveUser();
  if (!u) throw new Error("Add a player first, then select them.");
  return u;
}

// -----------------------------
// Rendering
// -----------------------------
function renderAll() {
  renderPlayers(users, activeUserId);

  renderPresetButtons(PRESET_ACTIONS, (action) => {
    try {
      const u = requireActiveUser();
      const result = engine.processAction(u, action);

      logLine(`\nAction: ${action.name}`);
      logLine(
        `Prediction: ${result.prediction.predictedOutcome} (p=${result.prediction.successProbability.toFixed(
          2
        )}, model=${result.prediction.model})`
      );
      logLine(`Outcome: ${result.wasSuccessful ? "SUCCESS ✅" : "FAIL ❌"}`);
      logLine(`Score Δ: ${result.scoreDelta} | New score: ${result.newScore} | Rank: ${result.rank ?? "N/A"}`);
      logLine(`Bank: ${result.bankBalance}`);

      persist();
      renderAll();
    } catch (e) {
      logLine(`\n⚠️ ${e?.message ?? e}`);
    }
  });

  renderChallengeSelect(SUPERVISED_CHALLENGES);
  loadChallengePrompt();

  // status pills
  const u = getActiveUser();
  if (!u) {
    renderStatusPills({ bank: 0, score: 0, rank: "N/A" });
  } else {
    const bank = engine.getUserBank(u.id).getBalance();
    const score = engine.leaderboard.scores.get(u.id) ?? 0;
    const rank = engine.leaderboard.getRank(u) ?? "N/A";
    renderStatusPills({ bank, score, rank });
  }

  // leaderboard + history
  const top = engine.leaderboard.top(10);
  renderLeaderboard(
    top,
    users,
    (userId) => engine.getUserBank(userId).getBalance()
  );

  const historyNewestFirst = engine.getHistory({ limit: 10 }).slice().reverse();
  renderHistory(historyNewestFirst);

  // memorisation list
  renderMemStepsList(memStepsShuffled);
}

// -----------------------------
// Features
// -----------------------------
function loadChallengePrompt() {
  const id = getSelectedChallengeId();
  const c = SUPERVISED_CHALLENGES.find((x) => x.id === id);
  setChallengePrompt(c ? c.prompt : "");
}

function submitCustomAction() {
  try {
    const u = requireActiveUser();
    const action = getCustomActionForm();

    // input validation (coursework-friendly robustness)
    if (!Number.isFinite(action.cost) || action.cost < 0) throw new Error("Cost must be a number ≥ 0.");
    if (!Number.isFinite(action.difficulty) || action.difficulty < 1 || action.difficulty > 10)
      throw new Error("Difficulty must be between 1 and 10.");
    if (!Number.isFinite(action.time) || action.time < 1 || action.time > 10)
      throw new Error("Time must be between 1 and 10.");

    const result = engine.processAction(u, action);

    logLine(`\nAction: ${action.name}`);
    logLine(
      `Prediction: ${result.prediction.predictedOutcome} (p=${result.prediction.successProbability.toFixed(
        2
      )}, model=${result.prediction.model})`
    );
    logLine(`Outcome: ${result.wasSuccessful ? "SUCCESS ✅" : "FAIL ❌"}`);
    logLine(`Score Δ: ${result.scoreDelta} | New score: ${result.newScore} | Rank: ${result.rank ?? "N/A"}`);
    logLine(`Bank: ${result.bankBalance}`);

    persist();
    renderAll();
  } catch (e) {
    logLine(`\n⚠️ ${e?.message ?? e}`);
  }
}

function submitChallenge() {
  try {
    const u = requireActiveUser();
    const id = getSelectedChallengeId();
    const c = SUPERVISED_CHALLENGES.find((x) => x.id === id);
    if (!c) throw new Error("Challenge not found.");

    const code = getChallengeInput();
    const isCorrect = c.validator(code);

    const rewardMoney = 25;
    const penaltyMoney = 15;

    const bank = engine.getUserBank(u.id);
    if (isCorrect) {
      bank.updateCurrency(rewardMoney);
      logLine(`\n✅ Challenge correct! +${rewardMoney} money.`);
    } else {
      bank.updateCurrency(-penaltyMoney);
      logLine(`\n❌ Challenge incorrect. -${penaltyMoney} money.`);
    }

    engine.addHistory({
      timestamp: nowISO(),
      userId: u.id,
      username: u.username,
      action: { type: "ml_challenge", name: `ML Challenge: ${c.name}` },
      actualOutcome: isCorrect ? "SUCCESS" : "FAIL",
      bankBalance: bank.getBalance(),
      scoreDelta: 0,
    });

    clearChallengeInput();
    persist();
    renderAll();
  } catch (e) {
    logLine(`\n⚠️ ${e?.message ?? e}`);
  }
}

function startMemGame() {
  memStepsShuffled = shuffleArray([...ML_STEPS_CORRECT]);
  clearMemOrderInput();
  renderAll();
  logLine("\n🧩 Memorisation game started — steps shuffled!");
}

function submitMemOrder() {
  try {
    const u = requireActiveUser();
    if (!memStepsShuffled.length) startMemGame();

    const raw = getMemOrderInput();
    const n = ML_STEPS_CORRECT.length;

    const parts = raw.split(/\s+/).filter(Boolean);
    if (parts.length !== n) throw new Error(`Enter exactly ${n} numbers.`);

    const nums = parts.map((p) => Number.parseInt(p, 10));
    if (nums.some((x) => !Number.isFinite(x))) throw new Error("Use whole numbers only.");
    if (nums.some((x) => x < 1 || x > n)) throw new Error(`Numbers must be between 1 and ${n}.`);
    if (new Set(nums).size !== n) throw new Error("Do not repeat numbers.");

    const chosenOrder = nums.map((i) => memStepsShuffled[i - 1]);
    const isCorrect = arraysEqual(chosenOrder, ML_STEPS_CORRECT);

    const rewardMoney = 30;
    const penaltyMoney = 10;

    const bank = engine.getUserBank(u.id);
    if (isCorrect) {
      bank.updateCurrency(rewardMoney);
      logLine(`\n✅ Correct ML step order! +${rewardMoney} money.`);
    } else {
      bank.updateCurrency(-penaltyMoney);
      logLine(`\n❌ Incorrect order. -${penaltyMoney} money.`);
      logLine("Correct order:\n" + ML_STEPS_CORRECT.map((s, i) => `${i + 1}. ${s}`).join("\n"));
    }

    engine.addHistory({
      timestamp: nowISO(),
      userId: u.id,
      username: u.username,
      action: { type: "ml_memorisation", name: "ML Steps Memorisation Game" },
      actualOutcome: isCorrect ? "SUCCESS" : "FAIL",
      bankBalance: bank.getBalance(),
      scoreDelta: 0,
    });

    clearMemOrderInput();
    persist();
    renderAll();
  } catch (e) {
    logLine(`\n⚠️ ${e?.message ?? e}`);
  }
}

// -----------------------------
// Player actions
// -----------------------------
function addPlayer() {
  const name = getNewPlayerName();
  if (!name) return;

  const id = `u${Date.now()}`;
  users.push(new User(id, name));
  activeUserId = id;

  // Ensure bank exists
  engine.getUserBank(id);

  clearNewPlayerName();
  logLine(`\n👤 Added player: ${name}`);
  persist();
  renderAll();
}

function resetAll() {
  if (!confirm("Reset all saved data?")) return;
  clearState();
  location.reload();
}

function onActivePlayerChange() {
  activeUserId = getActivePlayerId();
  persist();
  renderAll();
}

// -----------------------------
// Boot
// -----------------------------
(function init() {
  const saved = loadState();
  if (saved) {
    restore(saved);
    logLine("Loaded saved state.");
  } else {
    logLine("No saved state yet. Add a player to begin.");
  }

  $("addPlayerBtn").onclick = addPlayer;
  $("resetBtn").onclick = resetAll;
  $("activePlayerSelect").onchange = onActivePlayerChange;

  $("submitCustomBtn").onclick = submitCustomAction;

  $("loadChallengeBtn").onclick = loadChallengePrompt;
  $("submitChallengeBtn").onclick = submitChallenge;

  $("startMemGameBtn").onclick = startMemGame;
  $("submitMemOrderBtn").onclick = submitMemOrder;

  renderAll();
})();

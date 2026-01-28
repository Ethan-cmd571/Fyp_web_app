// js/domain.js
// Domain layer (no DOM, no storage)

export function nowISO() {
  return new Date().toISOString();
}

export function normalizeCode(s) {
  return String(s ?? "").replace(/\s+/g, "").trim();
}

export function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function arraysEqual(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

// “Interface-like” base classes
export class IMLModel {
  predict() {
    throw new Error("IMLModel.predict() must be implemented");
  }
  train() {}
}

export class IScoringStrategy {
  calculateScore() {
    throw new Error("IScoringStrategy.calculateScore() must be implemented");
  }
}

export class User {
  constructor(id, username) {
    this.id = id;
    this.username = username;
  }
}

export class BankSystem {
  constructor(startingBalance = 0) {
    this.balance = startingBalance;
  }
  updateCurrency(amount) {
    if (typeof amount !== "number" || Number.isNaN(amount)) {
      throw new Error("BankSystem.updateCurrency(amount) requires a number");
    }
    this.balance += amount;
    return this.balance;
  }
  getBalance() {
    return this.balance;
  }
}

export class DataProcessor {
  cleanData(rawData) {
    // ✅ FIX: spread rawData correctly
    return { ...rawData, cleaned: true };
  }

  extractFeatures(cleanedData) {
    const cost = cleanedData.cost ?? 0;
    const difficulty = cleanedData.difficulty ?? 1;
    const time = cleanedData.time ?? 1;

    return {
      cost,
      difficulty,
      time,
      efficiencyHint: difficulty > 0 ? cost / difficulty : cost,
    };
  }
}

export class AlgorithmSelector {
  constructor(models = []) {
    this.models = models;
    if (!Array.isArray(models) || models.length === 0) {
      throw new Error("AlgorithmSelector requires 1..* models");
    }
  }

  chooseAlgorithm(dataType) {
    if (dataType === "economic") return this.models[0];
    if (dataType === "building") return this.models[Math.min(1, this.models.length - 1)];
    return this.models[this.models.length - 1];
  }
}

export class PredictionModel extends IMLModel {
  constructor(name, rng = Math.random) {
    super();
    this.name = name;
    this.rng = rng;
  }

  predict(features) {
    const base = 0.75;
    const costPenalty = Math.min(0.5, (features.cost || 0) / 2000);
    const difficultyPenalty = Math.min(0.4, (features.difficulty || 1) / 10);

    const successProbability = Math.max(
      0.05,
      Math.min(0.95, base - costPenalty - difficultyPenalty + (this.rng() - 0.45) * 0.1)
    );

    return {
      model: this.name,
      successProbability,
      predictedOutcome: successProbability >= 0.45 ? "SUCCESS" : "FAIL",
    };
  }
}

export class RewardSystem {
  giveReward(points) {
    if (!Number.isInteger(points) || points < 0) {
      throw new Error("RewardSystem.giveReward(points) requires a non-negative integer");
    }
    return { type: "REWARD", points };
  }
}

export class PunishmentSystem {
  applyPenalty(points) {
    if (!Number.isInteger(points) || points < 0) {
      throw new Error("PunishmentSystem.applyPenalty(points) requires a non-negative integer");
    }
    return { type: "PENALTY", points };
  }
}

export class ScoreManager extends IScoringStrategy {
  calculateScore({ wasSuccessful, rewardPoints, penaltyPoints, bankBalance }) {
    let scoreDelta = 0;
    if (wasSuccessful) scoreDelta += 50;
    scoreDelta += rewardPoints;
    scoreDelta -= penaltyPoints;
    if (bankBalance > 0) scoreDelta += Math.floor(bankBalance / 100);
    return scoreDelta;
  }
}

export class Leaderboard {
  constructor() {
    this.scores = new Map();
  }

  updateScore(user, scoreDelta) {
    const current = this.scores.get(user.id) ?? 0;
    const next = current + scoreDelta;
    this.scores.set(user.id, next);
    return next;
  }

  getRank(user) {
    const entries = [...this.scores.entries()].sort((a, b) => b[1] - a[1]);
    const idx = entries.findIndex(([userId]) => userId === user.id);
    return idx === -1 ? null : idx + 1;
  }

  top(n = 10) {
    return [...this.scores.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, n)
      .map(([userId, score], i) => ({ rank: i + 1, userId, score }));
  }
}

export class GameEngine {
  constructor({
    dataProcessor,
    algorithmSelector,
    bankSystem,
    rewardSystem,
    punishmentSystem,
    scoreManager,
    leaderboard,
  }) {
    if (!(dataProcessor instanceof DataProcessor)) throw new Error("GameEngine needs 1 DataProcessor");
    if (!(algorithmSelector instanceof AlgorithmSelector)) throw new Error("GameEngine needs 1 AlgorithmSelector");
    if (!(bankSystem instanceof BankSystem)) throw new Error("GameEngine needs 1 BankSystem");
    if (!(rewardSystem instanceof RewardSystem)) throw new Error("GameEngine needs 1 RewardSystem");
    if (!(punishmentSystem instanceof PunishmentSystem)) throw new Error("GameEngine needs 1 PunishmentSystem");
    if (!(scoreManager instanceof IScoringStrategy)) throw new Error("GameEngine needs 1 ScoreManager(IScoringStrategy)");
    if (!(leaderboard instanceof Leaderboard)) throw new Error("GameEngine needs 1 Leaderboard");

    this.history = [];
    this.dataProcessor = dataProcessor;
    this.algorithmSelector = algorithmSelector;

    this.initialBankBalance = bankSystem.getBalance();
    this.bankByUserId = new Map();

    this.rewardSystem = rewardSystem;
    this.punishmentSystem = punishmentSystem;
    this.scoreManager = scoreManager;
    this.leaderboard = leaderboard;
  }

  addHistory(entry) {
    this.history.push(entry);
  }

  getHistory({ userId = null, limit = 10 } = {}) {
    const rows = userId ? this.history.filter((h) => h.userId === userId) : this.history;
    return rows.slice(-limit);
  }

  getUserBank(userId) {
    if (!this.bankByUserId.has(userId)) {
      this.bankByUserId.set(userId, new BankSystem(this.initialBankBalance));
    }
    return this.bankByUserId.get(userId);
  }

  processAction(user, action) {
    const bank = this.getUserBank(user.id);

    const cleaned = this.dataProcessor.cleanData(action);
    const features = this.dataProcessor.extractFeatures(cleaned);

    const model = this.algorithmSelector.chooseAlgorithm(action.type || "generic");
    const prediction = model.predict(features);

    const wasSuccessful = prediction.predictedOutcome === "SUCCESS";
    const rewardPoints = wasSuccessful ? 10 : 0;
    const penaltyPoints = wasSuccessful ? 0 : 10;

    if (wasSuccessful) {
      const reward = this.rewardSystem.giveReward(rewardPoints);
      bank.updateCurrency(reward.points);
    } else {
      const penalty = this.punishmentSystem.applyPenalty(penaltyPoints);
      bank.updateCurrency(-penalty.points);
    }

    const scoreDelta = this.scoreManager.calculateScore({
      wasSuccessful,
      rewardPoints,
      penaltyPoints,
      bankBalance: bank.getBalance(),
    });

    const newScore = this.leaderboard.updateScore(user, scoreDelta);
    const rank = this.leaderboard.getRank(user);

    // ✅ FIX: spread action correctly
    this.addHistory({
      timestamp: nowISO(),
      userId: user.id,
      username: user.username,
      action: { ...action },
      model: prediction.model,
      successProbability: prediction.successProbability,
      predictedOutcome: prediction.predictedOutcome,
      actualOutcome: wasSuccessful ? "SUCCESS" : "FAIL",
      bankBalance: bank.getBalance(),
      scoreDelta,
      newScore,
      rank,
    });

    return { prediction, wasSuccessful, bankBalance: bank.getBalance(), scoreDelta, newScore, rank };
  }
}

// Game content
export const PRESET_ACTIONS = [
  { type: "building", name: "Build House", cost: 200, difficulty: 2, time: 3 },
  { type: "economic", name: "Collect Taxes", cost: 50, difficulty: 1, time: 1 },
  { type: "building", name: "Build Stadium", cost: 1200, difficulty: 7, time: 8 },
  { type: "generic", name: "Upgrade Road", cost: 300, difficulty: 3, time: 2 },
];

export const SUPERVISED_CHALLENGES = [
  {
    id: "linreg",
    name: "Linear Regression (scikit-learn)",
    prompt:
`Fill in the correct Python snippet to train a Linear Regression model:

from sklearn.linear_model import LinearRegression
model = ________()
model.______(X_train, y_train)

Type your completed snippet (2 lines).`,
    validator: (input) =>
      normalizeCode(input) ===
      normalizeCode(`model = LinearRegression()
model.fit(X_train, y_train)`),
  },
  {
    id: "logreg",
    name: "Logistic Regression (scikit-learn)",
    prompt:
`Fill in the correct Python snippet to train Logistic Regression:

from sklearn.linear_model import LogisticRegression
model = _________()
model.fit(______, ______)

Type your completed snippet (2 lines).`,
    validator: (input) => {
      const n = normalizeCode(input);
      return (
        n === normalizeCode(`model=LogisticRegression()\nmodel.fit(X_train,y_train)`) ||
        n === normalizeCode(`model=LogisticRegression()\nmodel.fit(X,y)`)
      );
    },
  },
  {
    id: "dtree",
    name: "Decision Tree Classifier (scikit-learn)",
    prompt:
`Fill in the correct Python snippet to train a Decision Tree Classifier:

from sklearn.tree import DecisionTreeClassifier
clf = ____________________()
clf.____(X_train, y_train)

Type your completed snippet (2 lines).`,
    validator: (input) => {
      const n = normalizeCode(input);
      return (
        n === normalizeCode(`clf=DecisionTreeClassifier()\nclf.fit(X_train,y_train)`) ||
        n === normalizeCode(`clf=DecisionTreeClassifier()\nclf.fit(X,y)`)
      );
    },
  },
  {
    id: "knn",
    name: "K-Nearest Neighbors (k=3) (scikit-learn)",
    prompt:
`Fill in the correct Python snippet to train KNN (k=3):

from sklearn.neighbors import KNeighborsClassifier
knn = KNeighborsClassifier(n_neighbors=__)
knn.fit(X_train, y_train)

Type your completed snippet (2 lines).`,
    validator: (input) => {
      const n = normalizeCode(input);
      return (
        n === normalizeCode(`knn=KNeighborsClassifier(n_neighbors=3)\nknn.fit(X_train,y_train)`) ||
        n === normalizeCode(`knn=KNeighborsClassifier(n_neighbors=3)\nknn.fit(X,y)`)
      );
    },
  },
];

export const ML_STEPS_CORRECT = [
  "Collecting data",
  "Preparing the data",
  "Choosing a model",
  "Training the model",
  "Evaluating the model",
  "Parameter tuning",
  "Making predictions",
];

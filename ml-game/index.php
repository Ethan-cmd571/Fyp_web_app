<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>ML Learning Game</title>
  <style>
    body { font-family: system-ui, -apple-system, Segoe UI, Roboto, Arial; margin: 16px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .card { border: 1px solid #ddd; border-radius: 12px; padding: 12px; }
    .row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
    label { display:block; font-size: 12px; color: #555; margin-bottom: 4px; }
    input, select, textarea, button { padding: 8px; border-radius: 10px; border: 1px solid #ccc; }
    button { cursor: pointer; }
    textarea { width: 100%; min-height: 90px; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border-bottom: 1px solid #eee; padding: 6px; font-size: 13px; text-align: left; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
    .log { white-space: pre-wrap; background: #0b1020; color: #d7e2ff; border-radius: 12px; padding: 10px; min-height: 120px; }
    .pill { display:inline-block; padding: 2px 8px; border-radius: 999px; border: 1px solid #ddd; font-size: 12px; }
    .muted { color:#666; font-size: 12px; }
    @media (max-width: 900px) { .grid { grid-template-columns: 1fr; } }
  </style>
</head>
<body>
  <h1>ML Learning Game (XAMPP Web App)</h1>
  <p class="muted">Runs in the browser. State is saved in <span class="mono">localStorage</span>.</p>

  <div class="grid">
    <div class="card">
      <h2>Players</h2>
      <div class="row">
        <div>
          <label>New player name</label>
          <input id="newPlayerName" placeholder="e.g. Alex" />
        </div>
        <button id="addPlayerBtn">Add player</button>
        <button id="resetBtn">Reset all</button>
      </div>

      <div style="height:10px"></div>
      <div class="row">
        <div>
          <label>Active player</label>
          <select id="activePlayerSelect"></select>
        </div>
        <div>
          <label>Bank balance</label>
          <div class="pill" id="bankBalancePill">0</div>
        </div>
        <div>
          <label>Score</label>
          <div class="pill" id="scorePill">0</div>
        </div>
        <div>
          <label>Rank</label>
          <div class="pill" id="rankPill">N/A</div>
        </div>
      </div>
    </div>

    <div class="card">
      <h2>Console</h2>
      <div id="log" class="log"></div>
    </div>

    <div class="card">
      <h2>Actions</h2>
      <div class="row" id="presetActionsRow"></div>

      <hr />

      <h3>Custom action</h3>
      <div class="grid" style="grid-template-columns: 1fr 1fr; gap: 10px;">
        <div>
          <label>Type</label>
          <select id="customType">
            <option value="building">building</option>
            <option value="economic">economic</option>
            <option value="generic" selected>generic</option>
          </select>
        </div>
        <div>
          <label>Name</label>
          <input id="customName" placeholder="Custom Action" />
        </div>
        <div>
          <label>Cost</label>
          <input id="customCost" type="number" min="0" value="100" />
        </div>
        <div>
          <label>Difficulty (1-10)</label>
          <input id="customDifficulty" type="number" min="1" max="10" value="3" />
        </div>
        <div>
          <label>Time (1-10)</label>
          <input id="customTime" type="number" min="1" max="10" value="2" />
        </div>
      </div>
      <div style="height:8px"></div>
      <button id="submitCustomBtn">Submit custom action</button>
    </div>

    <div class="card">
      <h2>Supervised ML Coding Challenge</h2>
      <div class="row">
        <div style="flex:1; min-width: 220px;">
          <label>Algorithm</label>
          <select id="challengeSelect"></select>
        </div>
        <button id="loadChallengeBtn">Load prompt</button>
      </div>

      <div style="height:8px"></div>
      <div class="muted" id="challengePrompt"></div>
      <div style="height:8px"></div>
      <label>Your snippet</label>
      <textarea id="challengeInput" class="mono" placeholder="Paste your 2 lines here..."></textarea>
      <div class="row">
        <button id="submitChallengeBtn">Submit snippet</button>
      </div>
    </div>

    <div class="card">
      <h2>Memorisation Game: ML Steps Order</h2>
      <p class="muted">Steps are shuffled. Enter the correct order as numbers like: <span class="mono">2 1 3 4 5 6 7</span></p>
      <button id="startMemGameBtn">Start / Reshuffle</button>
      <div style="height:8px"></div>
      <div id="memStepsList"></div>
      <div style="height:8px"></div>
      <label>Your order</label>
      <input id="memOrderInput" class="mono" placeholder="e.g. 2 1 3 4 5 6 7" />
      <div style="height:8px"></div>
      <button id="submitMemOrderBtn">Check order</button>
    </div>

    <div class="card">
      <h2>Leaderboard</h2>
      <table>
        <thead><tr><th>Rank</th><th>Player</th><th>Score</th><th>Bank</th></tr></thead>
        <tbody id="leaderboardBody"></tbody>
      </table>
    </div>

    <div class="card">
      <h2>Recent History</h2>
      <table>
        <thead><tr><th>Time</th><th>Player</th><th>Action</th><th>Outcome</th><th>ΔScore</th><th>Bank</th></tr></thead>
        <tbody id="historyBody"></tbody>
      </table>
    </div>
  </div>

  <!-- ✅ This is the key fix: load module entrypoint -->
  <script type="module" src="js/main.js"></script>
</body>
</html>

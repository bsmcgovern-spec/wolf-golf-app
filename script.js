const setupForm = document.getElementById("setup-form");
const resetRoundButton = document.getElementById("reset-round");
const holeTitle = document.getElementById("hole-title");
const roundStatus = document.getElementById("round-status");
const currentWolf = document.getElementById("current-wolf");
const matchupLine = document.getElementById("matchup-line");
const pointsLine = document.getElementById("points-line");
const partnerSection = document.getElementById("partner-section");
const partnerGrid = document.getElementById("partner-grid");
const winnerGrid = document.getElementById("winner-grid");
const leaderboard = document.getElementById("leaderboard");
const historyList = document.getElementById("history-list");
const holesComplete = document.getElementById("holes-complete");
const setupNote = document.getElementById("setup-note");
const modeButtons = Array.from(document.querySelectorAll(".mode-button"));
const saveHoleButton = document.getElementById("save-hole");

const state = {
  players: [],
  scores: {},
  holes: [],
  currentHole: 1,
  mode: "partner",
  selectedPartner: null,
  selectedWinner: null,
  started: false,
};

function resetState() {
  state.players = [];
  state.scores = {};
  state.holes = [];
  state.currentHole = 1;
  state.mode = "partner";
  state.selectedPartner = null;
  state.selectedWinner = null;
  state.started = false;
}

function getWolfIndex(holeNumber) {
  return (holeNumber - 1) % state.players.length;
}

function getCurrentWolf() {
  return state.players[getWolfIndex(state.currentHole)];
}

function getOtherPlayers() {
  const wolf = getCurrentWolf();
  return state.players.filter((player) => player !== wolf);
}

function getCurrentMatchup() {
  if (!state.started || state.players.length !== 3) {
    return null;
  }

  const wolf = getCurrentWolf();
  const others = getOtherPlayers();

  if (state.mode === "solo") {
    return {
      wolf,
      teamPlayers: others,
      soloPlayer: wolf,
      winnerOptions: [
        {
          key: "solo",
          label: wolf,
          description: "Wolf wins alone for 3 points",
        },
        {
          key: "team",
          label: `${others[0]} + ${others[1]}`,
          description: "The other two players each get 1 point",
        },
      ],
      summary: `${wolf} vs ${others[0]} + ${others[1]}`,
      pointsText: `If ${wolf} wins, ${wolf} gets 3. If the pair wins, ${others[0]} and ${others[1]} get 1 each.`,
    };
  }

  const partner = state.selectedPartner || others[0];
  const soloPlayer = others.find((player) => player !== partner);

  return {
    wolf,
    partner,
    soloPlayer,
    teamPlayers: [wolf, partner],
    winnerOptions: [
      {
        key: "team",
        label: `${wolf} + ${partner}`,
        description: "Each player on the team gets 1 point",
      },
      {
        key: "solo",
        label: soloPlayer,
        description: `${soloPlayer} wins alone for 3 points`,
      },
    ],
    summary: `${wolf} + ${partner} vs ${soloPlayer}`,
    pointsText: `If the team wins, ${wolf} and ${partner} get 1 each. If ${soloPlayer} wins alone, ${soloPlayer} gets 3.`,
  };
}

function sortedPlayers() {
  return [...state.players].sort((a, b) => {
    const pointDiff = state.scores[b] - state.scores[a];
    if (pointDiff !== 0) {
      return pointDiff;
    }
    return a.localeCompare(b);
  });
}

function renderPartnerButtons(matchup) {
  partnerGrid.innerHTML = "";

  if (state.mode === "solo") {
    partnerSection.hidden = true;
    return;
  }

  partnerSection.hidden = false;
  getOtherPlayers().forEach((player) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `partner-option${state.selectedPartner === player ? " active" : ""}`;
    button.innerHTML = `<strong>${player}</strong><small>Make ${player} the Wolf's partner</small>`;
    button.addEventListener("click", () => {
      state.selectedPartner = player;
      state.selectedWinner = null;
      render();
    });
    partnerGrid.append(button);
  });
}

function renderWinnerButtons(matchup) {
  winnerGrid.innerHTML = "";

  matchup.winnerOptions.forEach((option) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `winner-button${state.selectedWinner === option.key ? " active" : ""}`;
    button.innerHTML = `<strong>${option.label}</strong><small>${option.description}</small>`;
    button.addEventListener("click", () => {
      state.selectedWinner = option.key;
      render();
    });
    winnerGrid.append(button);
  });
}

function renderLeaderboard() {
  leaderboard.innerHTML = "";

  if (!state.started) {
    leaderboard.innerHTML =
      '<p class="empty-state">Start a round to see the leaderboard build live.</p>';
    return;
  }

  sortedPlayers().forEach((player, index) => {
    const row = document.createElement("article");
    row.className = "leader-row";
    row.innerHTML = `
      <div class="leader-rank">${index + 1}</div>
      <div>
        <p class="leader-name">${player}</p>
        <p class="leader-meta">${countWins(player)} winning hole${countWins(player) === 1 ? "" : "s"}</p>
      </div>
      <div class="leader-points">${state.scores[player]}</div>
    `;
    leaderboard.append(row);
  });
}

function countWins(player) {
  return state.holes.reduce((total, hole) => {
    if (hole.pointsAwarded[player] > 0) {
      return total + 1;
    }
    return total;
  }, 0);
}

function renderHistory() {
  historyList.innerHTML = "";

  if (!state.holes.length) {
    historyList.innerHTML =
      '<p class="empty-state">No holes saved yet. Start the round and record Hole 1.</p>';
    return;
  }

  state.holes
    .slice()
    .reverse()
    .forEach((hole) => {
      const item = document.createElement("article");
      item.className = "history-item";
      item.innerHTML = `
        <div class="history-item-top">
          <h3>Hole ${hole.holeNumber}</h3>
          <span class="status-chip">${hole.wolf} was Wolf</span>
        </div>
        <p>${hole.summary}</p>
        <p>${hole.resultText}</p>
      `;
      historyList.append(item);
    });
}

function renderLivePanel() {
  if (!state.started) {
    holeTitle.textContent = "Waiting to start";
    roundStatus.textContent = "Round not started";
    currentWolf.textContent = "Add players to begin";
    matchupLine.textContent = "Start a round to build the first hole.";
    pointsLine.textContent = "Solo winners get 3 points. Team winners get 1 each.";
    partnerSection.hidden = true;
    winnerGrid.innerHTML = "";
    saveHoleButton.disabled = true;
    saveHoleButton.textContent = "Save hole result";
    modeButtons.forEach((button) => {
      button.classList.toggle("active", button.dataset.mode === state.mode);
      button.disabled = true;
    });
    return;
  }

  if (state.currentHole > 18) {
    holeTitle.textContent = "Round complete";
    roundStatus.textContent = "18 holes recorded";
    currentWolf.textContent = "Finished";
    matchupLine.textContent = "All holes are saved. Reset the round to start again.";
    pointsLine.textContent = "Final leaderboard is locked in above.";
    partnerSection.hidden = true;
    winnerGrid.innerHTML = "";
    saveHoleButton.disabled = true;
    saveHoleButton.textContent = "Round complete";
    modeButtons.forEach((button) => {
      button.classList.toggle("active", button.dataset.mode === state.mode);
      button.disabled = true;
    });
    return;
  }

  const matchup = getCurrentMatchup();
  const wolf = getCurrentWolf();

  holeTitle.textContent = `Hole ${state.currentHole}`;
  roundStatus.textContent = `${state.holes.length} saved`;
  currentWolf.textContent = wolf;
  matchupLine.textContent = matchup.summary;
  pointsLine.textContent = matchup.pointsText;

  modeButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.mode === state.mode);
    button.disabled = false;
  });

  renderPartnerButtons(matchup);
  renderWinnerButtons(matchup);

  saveHoleButton.disabled = !state.selectedWinner;
  saveHoleButton.textContent = state.selectedWinner ? "Save hole result" : "Choose winner first";
}

function render() {
  holesComplete.textContent = `${state.holes.length} of 18 holes complete`;
  renderLivePanel();
  renderLeaderboard();
  renderHistory();
}

function initializeRound(players) {
  resetState();
  state.players = players;
  state.started = true;
  state.players.forEach((player) => {
    state.scores[player] = 0;
  });
  state.mode = "partner";
  state.selectedPartner = getOtherPlayers()[0];
  render();
}

function hasDuplicateNames(players) {
  return new Set(players.map((player) => player.toLowerCase())).size !== players.length;
}

function awardPoints(matchup, winnerKey) {
  const pointsAwarded = {};
  state.players.forEach((player) => {
    pointsAwarded[player] = 0;
  });

  let resultText = "";

  if (state.mode === "solo") {
    if (winnerKey === "solo") {
      pointsAwarded[matchup.wolf] = 3;
      state.scores[matchup.wolf] += 3;
      resultText = `${matchup.wolf} won alone and earned 3 points.`;
    } else {
      matchup.teamPlayers.forEach((player) => {
        pointsAwarded[player] = 1;
        state.scores[player] += 1;
      });
      resultText = `${matchup.teamPlayers.join(" and ")} won as the team and each earned 1 point.`;
    }
  } else if (winnerKey === "team") {
    matchup.teamPlayers.forEach((player) => {
      pointsAwarded[player] = 1;
      state.scores[player] += 1;
    });
    resultText = `${matchup.teamPlayers.join(" and ")} won as the team and each earned 1 point.`;
  } else {
    pointsAwarded[matchup.soloPlayer] = 3;
    state.scores[matchup.soloPlayer] += 3;
    resultText = `${matchup.soloPlayer} won alone and earned 3 points.`;
  }

  state.holes.push({
    holeNumber: state.currentHole,
    wolf: matchup.wolf,
    mode: state.mode,
    summary: matchup.summary,
    resultText,
    pointsAwarded,
  });

  state.currentHole += 1;
  state.mode = "partner";
  state.selectedWinner = null;

  if (state.currentHole <= 18) {
    state.selectedPartner = getOtherPlayers()[0];
  }
}

setupForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const inputs = Array.from(setupForm.querySelectorAll("input"));
  const players = inputs.map((input, index) => {
    const value = input.value.trim();
    return value || `Player ${index + 1}`;
  });

  if (hasDuplicateNames(players)) {
    setupNote.textContent = "Use three different player names so scoring stays clear.";
    return;
  }

  setupNote.textContent = "";
  initializeRound(players);
});

modeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    if (!state.started || state.currentHole > 18) {
      return;
    }

    state.mode = button.dataset.mode;
    state.selectedWinner = null;

    if (state.mode === "partner") {
      state.selectedPartner = getOtherPlayers()[0];
    } else {
      state.selectedPartner = null;
    }

    render();
  });
});

saveHoleButton.addEventListener("click", () => {
  if (!state.started || !state.selectedWinner || state.currentHole > 18) {
    return;
  }

  const matchup = getCurrentMatchup();
  awardPoints(matchup, state.selectedWinner);
  render();
});

resetRoundButton.addEventListener("click", () => {
  resetState();
  setupForm.reset();
  setupNote.textContent = "";
  render();
});

resetState();
render();

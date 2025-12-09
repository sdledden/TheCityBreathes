console.log("SCRIPT LOADED");

/* ============================================================
   GLOBAL GAME STATE
============================================================ */

let board = [];
let players = [];
let currentPlayer = 0;
let turnNumber = 1;

let selectedTile = null;
let randomTile = null;

let gameMode = null;

let undoStack = [];
let turnLog = [];

/* ============================================================
   TILE DEFINITIONS
============================================================ */
const TILE_DATA = {
    Park: {
        icon: "🌳",
        class: "tile-Park",
        base: { eco: 0, hap: 1, pol: -2 }
    },
    Industry: {
        icon: "🏭",
        class: "tile-Industry",
        base: { eco: 2, hap: 0, pol: 2 }
    },
    Residential: {
        icon: "🏘",
        class: "tile-Residential",
        base: { eco: 0, hap: 1, pol: 0 }
    },
    Commerce: {
        icon: "🛒",
        class: "tile-Commerce",
        base: { eco: 2, hap: 1, pol: 1 }
    },
    PublicService: {
        icon: "🏥",
        class: "tile-PublicService",
        base: { eco: 1, hap: 2, pol: 0 }
    },
    Road: {
        icon: "🚗",
        class: "tile-Road",
        base: { eco: 1, hap: 0, pol: 0 }
    }
};

const ALL_TILE_TYPES = Object.keys(TILE_DATA);

/* ============================================================
   EVENT SYSTEM
============================================================ */

const EVENT_CARDS = [
    { name: "Community Cleanup", desc: "Reduce pollution by 1.", eco: 0, hap: 0, pol: -1 },
    { name: "Local Festival", desc: "Increase happiness by 2.", eco: 0, hap: 2, pol: 0 },
    { name: "Energy Rebate", desc: "Economy +1.", eco: 1, hap: 0, pol: 0 },
    { name: "Heatwave", desc: "Happiness -2, Pollution +1.", eco: 0, hap: -2, pol: 1 },
    { name: "Worker Strike", desc: "Economy -2.", eco: -2, hap: 0, pol: 0 },
    { name: "Power Shortage", desc: "Pollution +2.", eco: 0, hap: 0, pol: 2 }
];

let eventDeck = [];

/* ============================================================
   DOM HELPERS
============================================================ */

function showModal(id) {
    document.getElementById(id).classList.remove("hidden");
}

function hideModal(id) {
    document.getElementById(id).classList.add("hidden");
}

function hideAllScreens() {
    document.querySelectorAll(".screen, .modal").forEach(el => {
        el.classList.add("hidden");
    });
}

/* ============================================================
   START FLOW
============================================================ */

document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("start-screen").classList.remove("hidden");
});

document.getElementById("start-button").onclick = () => {
    hideAllScreens();
    showModal("player-count-modal");
};

/* ============================================================
   PLAYER COUNT
============================================================ */

document.getElementById("confirm-player-count").onclick = () => {
    const count = getCheckedRadioValue("player-count");
    if (!count) {
        alert("Please select 2–4 players.");
        return;
    }

    buildPlayerNameInputs(count);
    hideModal("player-count-modal");
    showModal("player-name-modal");
};

document.getElementById("back-player-count").onclick = () => {
    hideModal("player-count-modal");
    showModal("start-screen");
};

/* ============================================================
   PLAYER NAMES
============================================================ */

document.getElementById("confirm-player-names").onclick = () => {
    players = collectPlayerNames();
    if (!players) return;

    hideModal("player-name-modal");
    showModal("mode-modal");
};

document.getElementById("back-player-names").onclick = () => {
    hideModal("player-name-modal");
    showModal("player-count-modal");
};

/* ============================================================
   MODE SELECTION
============================================================ */

document.querySelectorAll(".mode-select").forEach(card => {
    card.onclick = () => {
        gameMode = card.dataset.mode;
        hideModal("mode-modal");
        startGame();
    };
});

document.getElementById("back-mode").onclick = () => {
    hideModal("mode-modal");
    showModal("player-name-modal");
};

/* ============================================================
   GAME INITIALIZATION
============================================================ */

function startGame() {
    initializeBoard();
    buildTileButtons();
    buildEventDeck();

    document.getElementById("game-container").classList.remove("hidden");

    startTurn();
    renderBoard();
    updateSidebar();
}

function initializeBoard() {
    board = Array.from({ length: 5 }, () => Array(5).fill(null));
}

function buildEventDeck() {
    eventDeck = [...EVENT_CARDS].sort(() => Math.random() - 0.5);
}

/* ============================================================
   TURN SYSTEM
============================================================ */

function startTurn() {
    const p = players[currentPlayer];

    if (gameMode === "Random") {
        randomTile = ALL_TILE_TYPES[Math.floor(Math.random() * ALL_TILE_TYPES.length)];
        selectedTile = randomTile;
        updateRandomIndicator(true);
        disableTileButtons(true);
    } else {
        randomTile = null;
        selectedTile = null;
        updateRandomIndicator(false);
        disableTileButtons(false);
    }

    updateSidebar();
}

function nextTurn() {
    currentPlayer = (currentPlayer + 1) % players.length;
    turnNumber++;
    startTurn();
}

/* ============================================================
   RENDER BOARD
============================================================ */

function renderBoard() {
    const boardDiv = document.getElementById("board");
    boardDiv.innerHTML = "";

    for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 5; c++) {
            const cell = document.createElement("div");
            cell.className = "tile-cell";

            const tile = board[r][c];
            if (tile) {
                cell.classList.add(tile.class);
                cell.textContent = tile.icon;
            }

            cell.onclick = () => handleTilePlacement(r, c);

            boardDiv.appendChild(cell);
        }
    }
}

/* ============================================================
   TILE BUTTONS
============================================================ */

function buildTileButtons() {
    const container = document.getElementById("tile-buttons");
    container.innerHTML = "";

    ALL_TILE_TYPES.forEach(type => {
        const div = document.createElement("div");
        div.className = "tile-option";
        div.dataset.tile = type;
        div.innerHTML = `${TILE_DATA[type].icon}<br>${type}`;

        div.onclick = () => {
            if (gameMode === "Random") return;
            document.querySelectorAll(".tile-option").forEach(btn => btn.classList.remove("selected"));
            div.classList.add("selected");
            selectedTile = type;
        };

        container.appendChild(div);
    });
}

function disableTileButtons(state) {
    document.querySelectorAll(".tile-option").forEach(btn => {
        btn.classList.toggle("disabled", state);
    });
}

function updateRandomIndicator(show) {
    const box = document.getElementById("random-indicator");
    if (show) {
        document.getElementById("random-tile-label").textContent =
            `${TILE_DATA[randomTile].icon} ${randomTile}`;
        box.classList.remove("hidden");
    } else {
        box.classList.add("hidden");
    }
}

/* ============================================================
   TILE PLACEMENT
============================================================ */

function handleTilePlacement(r, c) {
    if (!selectedTile) {
        alert("Select a tile first.");
        return;
    }

    if (board[r][c]) {
        alert("Tile already placed here.");
        return;
    }

    pushUndoState();

    const tileInfo = TILE_DATA[selectedTile];
    board[r][c] = {
        type: selectedTile,
        icon: tileInfo.icon,
        class: tileInfo.class
    };

    applyTileEffects(tileInfo, r, c);

    renderBoard();
    updateSidebar();

    if (isBoardFull()) {
        finalizeScore();
        return;
    }

    nextTurn();
}

/* ============================================================
   TILE EFFECTS + ADJACENCY
============================================================ */

function applyTileEffects(tile, r, c) {
    const p = players[currentPlayer];

    // Base stats
    p.eco += tile.base.eco;
    p.hap += tile.base.hap;
    p.pol += tile.base.pol;

    // Adjacency bonuses
    getAdjacent(r, c).forEach(([rr, cc]) => {
        const adj = board[rr][cc];
        if (!adj) return;

        // Park <-> Residential happiness bonus
        if (tile.type === "Park" && adj.type === "Residential") p.hap += 1;
        if (tile.type === "Residential" && adj.type === "Park") p.hap += 1;

        // Industry hurts Residential
        if (tile.type === "Industry" && adj.type === "Residential") p.hap -= 1;
        if (tile.type === "Residential" && adj.type === "Industry") p.hap -= 1;

        // Commerce next to Public Service
        if (tile.type === "Commerce" && adj.type === "PublicService") p.hap += 1;
    });

    // Road network bonus
    if (tile.type === "Road") {
        const connected = countConnectedRoads(r, c);
        p.eco += connected - 1;
    }

    // Event triggers
    if (p.pol >= p.nextEvent) {
        triggerEvent(p);
        p.nextEvent += 5;
    }

    turnLog.push({
        player: p.name,
        tile: tile.type,
        turn: turnNumber
    });
}

function getAdjacent(r, c) {
    return [
        [r - 1, c],
        [r + 1, c],
        [r, c - 1],
        [r, c + 1]
    ].filter(([rr, cc]) => rr >= 0 && rr < 5 && cc >= 0 && cc < 5);
}

function countConnectedRoads(r, c, visited = new Set()) {
    const key = `${r},${c}`;
    if (visited.has(key)) return 0;
    visited.add(key);

    if (!board[r][c] || board[r][c].type !== "Road") return 0;

    let count = 1;
    getAdjacent(r, c).forEach(([rr, cc]) => {
        count += countConnectedRoads(rr, cc, visited);
    });

    return count;
}

/* ============================================================
   EVENTS
============================================================ */

function triggerEvent(player) {
    const card = eventDeck.pop();
    if (!card) return;

    player.eco += card.eco;
    player.hap += card.hap;
    player.pol += card.pol;

    showInfo(`Event: ${card.name}`, `
        <p>${card.desc}</p>
        <p><strong>${player.name}</strong> updated stats:</p>
        <p>ECO: ${player.eco}</p>
        <p>HAP: ${player.hap}</p>
        <p>POL: ${player.pol}</p>
    `);
}

/* ============================================================
   ENDGAME
============================================================ */

function isBoardFull() {
    return board.flat().filter(x => x !== null).length === 25;
}

function finalizeScore() {
    let summary = "";

    players.forEach(p => {
        const score = p.eco * 2 + p.hap * 2 - p.pol * 2;
        summary += `
            <div class="score-block">
                <h3>${p.name}</h3>
                <p>ECO: ${p.eco}</p>
                <p>HAP: ${p.hap}</p>
                <p>POL: ${p.pol}</p>
                <p><strong>Final Score: ${score}</strong></p>
            </div>
            <hr>
        `;
    });

    document.getElementById("endgame-summary").innerHTML = summary;

    showModal("endgame-modal");
}

/* ============================================================
   SIDEBAR / INFO
============================================================ */

function updateSidebar() {
    const p = players[currentPlayer];

    document.getElementById("turn-label").textContent = `Turn ${turnNumber}`;
    document.getElementById("player-label").textContent = p.name;

    document.getElementById("eco-score").textContent = p.eco;
    document.getElementById("hap-score").textContent = p.hap;
    document.getElementById("pol-score").textContent = p.pol;

    if (gameMode === "Random") {
        document.getElementById("tile-header").textContent = "Random Tile";
    } else {
        document.getElementById("tile-header").textContent = "Select Tile";
    }
}

document.getElementById("btn-rules").onclick = () => {
    showInfo("Rules", `
        <p><strong>Starting Stats:</strong><br>
        Every player begins with: ECO 5, HAP 5, POL 3.</p>

        <p><strong>How to Play:</strong><br>
        On your turn, place one tile on the board. The tile immediately affects your Economy, Happiness, and Pollution.</p>

        <p><strong>Tile Effects:</strong><br>
        Each tile has base effects. Some tiles also create adjacency bonuses or penalties when placed next to certain types.</p>

        <p><strong>Adjacency:</strong><br>
        Bonuses and penalties from adjacency apply to the <em>current player</em> who placed the tile.</p>

        <p><strong>Turns:</strong><br>
        After placing a tile, update your stats, check for event triggers, and end your turn. Play continues clockwise.</p>

        <p><strong>Events:</strong><br>
        When a player’s Pollution reaches 5, 10, or 15, they must draw a random Event card. Events may help or harm your stats.</p>

        <p><strong>End of Game:</strong><br>
        The game ends when the board is full (25 tiles). Each player’s score is calculated from their final stats and any bonuses.</p>
    `);
};

document.getElementById("btn-tiles").onclick = () => {
    showInfo("Tile Reference", `
        🌳 <strong>Park</strong>: -2 POL, +1 HAP<br>
        🏭 <strong>Industry</strong>: +2 ECO, +2 POL<br>
        🏘 <strong>Residential</strong>: +1 HAP<br>
        🛒 <strong>Commerce</strong>: +2 ECO, +1 POL<br>
        🏥 <strong>Public Service</strong>: +2 HAP<br>
        🚗 <strong>Road</strong>: +1 ECO when placed, plus +1 ECO for every directly connected Road segment in the same continuous chain<br><br>

        <strong>Adjacency Rules (bonuses go to the current player):</strong><br>
        • Park next to Residential: +1 HAP<br>
        • Industry next to Residential: -1 HAP<br>
        • Commerce next to Public Service: +1 HAP<br>
        • Road networks grow by adjacency: each orthogonally adjacent Road increases the network size and boosts the ECO bonus
    `);
};


document.getElementById("btn-turnlog").onclick = () => {
    let html = "";
    turnLog.forEach(t => {
        html += `<p>Turn ${t.turn}: ${t.player} placed ${t.tile}</p>`;
    });
    showInfo("Turn Log", html);
};

document.getElementById("btn-reset").onclick = () => location.reload();

/* ============================================================
   UNDO SYSTEM
============================================================ */

function pushUndoState() {
    undoStack.push(JSON.stringify({
        board,
        players,
        currentPlayer,
        turnNumber,
        turnLog
    }));
}

document.getElementById("btn-undo").onclick = () => {
    if (!undoStack.length) {
        alert("Nothing to undo.");
        return;
    }

    const prev = JSON.parse(undoStack.pop());
    board = prev.board;
    players = prev.players;
    currentPlayer = prev.currentPlayer;
    turnNumber = prev.turnNumber;
    turnLog = prev.turnLog;

    renderBoard();
    updateSidebar();
};

/* ============================================================
   INFO MODAL
============================================================ */

function showInfo(title, body) {
    document.getElementById("info-title").textContent = title;
    document.getElementById("info-body").innerHTML = body;

    showModal("info-modal");
}

document.getElementById("info-close").onclick = () => {
    hideModal("info-modal");
};

/* ============================================================
   PLAYER NAME HELPERS
============================================================ */

function getCheckedRadioValue(name) {
    const el = document.querySelector(`input[name='${name}']:checked`);
    return el ? parseInt(el.value) : null;
}

function buildPlayerNameInputs(count) {
    const container = document.getElementById("player-name-fields");
    container.innerHTML = "";

    for (let i = 1; i <= count; i++) {
        container.innerHTML += `
            <div class="player-input-row">
                <label>Player ${i}</label>
                <input id="player-name-${i}" placeholder="Enter name">
            </div>
        `;
    }
}

function collectPlayerNames() {
    const result = [];
    const inputs = document.querySelectorAll("#player-name-fields input");

    for (let input of inputs) {
        const name = input.value.trim();
        if (!name) {
            alert("Please enter all player names.");
            return null;
        }
        result.push({
            name,
            eco: 5,
            hap: 5,
            pol: 3,
            nextEvent: 5
        });
    }
    return result;
}

/* ============================================================
   RESTART
============================================================ */

document.getElementById("restart-btn").onclick = () => {
    location.reload();
};


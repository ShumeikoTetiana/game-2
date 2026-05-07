// ============================================================
// STATE
// ============================================================
const EMOJIS = [
    '🐶','🐱','🦊','🐻','🐼','🐸','🦁','🐯',
    '🐺','🦄','🐮','🐷','🐙','🦋','🐢','🦀',
    '🦜','🐬','🦞','🦕','🦖','🦗','🐝','🦔'
];

const DIFFICULTY_TIMES = { easy: 180, normal: 120, hard: 60 };

let settings = defaultSettings();
let gameState = null;
let timerInterval = null;

function defaultSettings() {
    return {
        players: 1,
        playerNames: ['Гравець 1', 'Гравець 2'],
        totalCards: 16,
        difficulty: 'easy',
        rounds: 1
    };
}

// ============================================================
// SETTINGS UI
// ============================================================
function selectPlayers(n) {
    settings = { ...settings, players: n };
    document.querySelectorAll('[data-players]').forEach(b => {
        b.classList.toggle('active', +b.dataset.players === n);
    });
    document.getElementById('player2-name-field').classList.toggle('hidden', n === 1);
}

function selectGrid(n) {
    settings = { ...settings, totalCards: n };
    document.querySelectorAll('[data-grid]').forEach(b => {
        b.classList.toggle('active', +b.dataset.grid === n);
    });
}

function selectDiff(d) {
    settings = { ...settings, difficulty: d };
    document.querySelectorAll('[data-diff]').forEach(b => {
        b.classList.toggle('active', b.dataset.diff === d);
    });
}

function changeRounds(delta) {
    const next = Math.max(1, Math.min(10, settings.rounds + delta));
    settings = { ...settings, rounds: next };
    document.getElementById('rounds-display').textContent = next;
}

function resetSettings() {
    settings = defaultSettings();
    document.getElementById('player1-name').value = '';
    document.getElementById('player2-name').value = '';
    document.getElementById('rounds-display').textContent = 1;

    document.querySelectorAll('[data-players]').forEach(b => {
        b.classList.toggle('active', +b.dataset.players === 1);
    });
    document.querySelectorAll('[data-grid]').forEach(b => {
        b.classList.toggle('active', +b.dataset.grid === 16);
    });
    document.querySelectorAll('[data-diff]').forEach(b => {
        b.classList.toggle('active', b.dataset.diff === 'easy');
    });
    document.getElementById('player2-name-field').classList.add('hidden');
}

function showSettings() {
    clearInterval(timerInterval);
    showScreen('settings-screen');
}

// ============================================================
// GAME START
// ============================================================
function startGame() {
    const p1 = document.getElementById('player1-name').value.trim() || 'Гравець 1';
    const p2 = document.getElementById('player2-name').value.trim() || 'Гравець 2';
    settings = { ...settings, playerNames: [p1, p2] };

    gameState = createGameState(settings);
    renderGame();
    showScreen('game-screen');
}

function createGameState(cfg) {
    return {
        cfg,
        round: 1,
        currentPlayer: 0,
        moves: Array(cfg.players).fill(0),
        scores: Array(cfg.players).fill(0),
        roundStats: [],         // [{player, moves, time}] per round
        timeLeft: DIFFICULTY_TIMES[cfg.difficulty],
        board: createBoard(cfg.totalCards),
        flipped: [],
        matched: [],
        locked: false
    };
}

function createBoard(total) {
    const pairs = total / 2;
    const emojis = shuffleArray([...EMOJIS].slice(0, pairs));
    const cards = shuffleArray([...emojis, ...emojis]);
    return cards.map((emoji, i) => ({ id: i, emoji, flipped: false, matched: false }));
}

function shuffleArray(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

// ============================================================
// RENDER
// ============================================================
function renderGame() {
    renderHeader();
    renderScores();
    renderBoard();
    startTimer();
}

function renderHeader() {
    const { cfg, round, currentPlayer } = gameState;
    const name = cfg.playerNames[currentPlayer] || 'Гравець 1';
    document.getElementById('current-player-label').textContent =
        cfg.players > 1 ? `Хід: ${name}` : name;
    document.getElementById('round-label').textContent = `Раунд ${round} / ${cfg.rounds}`;
    updateMovesDisplay();
    updateTimerDisplay();
}

function renderScores() {
    const bar = document.getElementById('scores-bar');
    bar.innerHTML = '';
    if (gameState.cfg.players === 1) return;
    gameState.cfg.playerNames.slice(0, gameState.cfg.players).forEach((name, i) => {
        const div = document.createElement('div');
        div.className = 'score-card' + (i === gameState.currentPlayer ? ' active-player' : '');
        div.id = `score-card-${i}`;
        div.textContent = `${name}: ${gameState.scores[i]} пар`;
        bar.appendChild(div);
    });
}

function renderBoard() {
    const board = document.getElementById('board');
    board.innerHTML = '';

    // Determine columns
    const total = gameState.cfg.totalCards;
    const cols = 4;
    board.style.gridTemplateColumns = `repeat(${cols}, 100px)`;

    gameState.board.forEach(card => {
        const el = document.createElement('div');
        el.className = 'card' +
            (card.flipped || card.matched ? ' flipped' : '') +
            (card.matched ? ' matched' : '');
        el.dataset.id = card.id;
        el.innerHTML = `
      <div class="card-inner">
        <div class="card-back"></div>
        <div class="card-front">${card.emoji}</div>
      </div>`;
        if (!card.matched) el.addEventListener('click', () => onCardClick(card.id));
        board.appendChild(el);
    });
}

function updateMovesDisplay() {
    const m = gameState.moves[gameState.currentPlayer];
    document.getElementById('moves-display').textContent = `Ходи: ${m}`;
}

function updateTimerDisplay() {
    const el = document.getElementById('timer-display');
    const t = gameState.timeLeft;
    const min = Math.floor(t / 60).toString().padStart(2, '0');
    const sec = (t % 60).toString().padStart(2, '0');
    el.textContent = ` ${min}:${sec}`;
    el.className = t <= 15 ? 'timer-danger' : '';
}

function updateScoreCards() {
    if (gameState.cfg.players < 2) return;
    gameState.cfg.playerNames.slice(0, gameState.cfg.players).forEach((name, i) => {
        const card = document.getElementById(`score-card-${i}`);
        if (!card) return;
        card.className = 'score-card' + (i === gameState.currentPlayer ? ' active-player' : '');
        card.textContent = `${name}: ${gameState.scores[i]} пар`;
    });
}

// ============================================================
// GAME LOGIC
// ============================================================
function onCardClick(id) {
    if (gameState.locked) return;
    const card = gameState.board[id];
    if (card.flipped || card.matched) return;
    if (gameState.flipped.length >= 2) return;

    flipCard(id, true);
    gameState = { ...gameState, flipped: [...gameState.flipped, id] };

    if (gameState.flipped.length === 2) {
        gameState = { ...gameState, locked: true };
        incrementMoves();
        checkPair();
    }
}

function flipCard(id, state) {
    const el = document.querySelector(`.card[data-id="${id}"]`);
    if (!el) return;
    gameState.board[id].flipped = state;
    el.classList.toggle('flipped', state);
}

function incrementMoves() {
    const moves = [...gameState.moves];
    moves[gameState.currentPlayer]++;
    gameState = { ...gameState, moves };
    updateMovesDisplay();
}

function checkPair() {
    const [id1, id2] = gameState.flipped;
    const c1 = gameState.board[id1];
    const c2 = gameState.board[id2];

    if (c1.emoji === c2.emoji) {
        // Match!
        setTimeout(() => {
            gameState.board[id1].matched = true;
            gameState.board[id2].matched = true;
            gameState.board[id1].flipped = true;
            gameState.board[id2].flipped = true;

            document.querySelector(`.card[data-id="${id1}"]`).classList.add('matched');
            document.querySelector(`.card[data-id="${id2}"]`).classList.add('matched');

            const scores = [...gameState.scores];
            scores[gameState.currentPlayer]++;
            const matched = [...gameState.matched, id1, id2];
            gameState = { ...gameState, scores, matched, flipped: [], locked: false };

            updateScoreCards();

            if (matched.length === gameState.board.length) {
                onRoundEnd();
            }
        }, 500);
    } else {
        // No match — flip back, switch player
        setTimeout(() => {
            flipCard(id1, false);
            flipCard(id2, false);

            let next = gameState.currentPlayer;
            if (gameState.cfg.players > 1) {
                next = (gameState.currentPlayer + 1) % gameState.cfg.players;
            }
            gameState = { ...gameState, flipped: [], locked: false, currentPlayer: next };
            updateHeader();
        }, 900);
    }
}

function updateHeader() {
    const { cfg, currentPlayer } = gameState;
    const name = cfg.playerNames[currentPlayer];
    document.getElementById('current-player-label').textContent =
        cfg.players > 1 ? `Хід: ${name}` : name;
    updateMovesDisplay();
    updateScoreCards();
}

// ============================================================
// TIMER
// ============================================================
function startTimer() {
    clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        gameState = { ...gameState, timeLeft: gameState.timeLeft - 1 };
        updateTimerDisplay();
        if (gameState.timeLeft <= 0) {
            clearInterval(timerInterval);
            onTimeUp();
        }
    }, 1000);
}

function onTimeUp() {
    alert('⏰ Час вийшов!');
    onRoundEnd();
}

// ============================================================
// ROUND / GAME END
// ============================================================
function onRoundEnd() {
    clearInterval(timerInterval);

    const elapsed = DIFFICULTY_TIMES[gameState.cfg.difficulty] - gameState.timeLeft;
    const totalMoves = gameState.moves.reduce((a, b) => a + b, 0);

    const stat = {
        round: gameState.round,
        scores: [...gameState.scores],
        moves: [...gameState.moves],
        time: elapsed
    };

    const roundStats = [...gameState.roundStats, stat];

    if (gameState.round >= gameState.cfg.rounds) {
        gameState = { ...gameState, roundStats };
        showResults();
    } else {
        gameState = {
            ...gameState,
            round: gameState.round + 1,
            roundStats,
            moves: Array(gameState.cfg.players).fill(0),
            scores: Array(gameState.cfg.players).fill(0),
            timeLeft: DIFFICULTY_TIMES[gameState.cfg.difficulty],
            board: createBoard(gameState.cfg.totalCards),
            flipped: [],
            matched: [],
            locked: false,
            currentPlayer: 0
        };
        renderGame();
    }
}

function restartRound() {
    clearInterval(timerInterval);
    gameState = {
        ...gameState,
        moves: Array(gameState.cfg.players).fill(0),
        scores: Array(gameState.cfg.players).fill(0),
        timeLeft: DIFFICULTY_TIMES[gameState.cfg.difficulty],
        board: createBoard(gameState.cfg.totalCards),
        flipped: [],
        matched: [],
        locked: false,
        currentPlayer: 0
    };
    renderGame();
}

// ============================================================
// RESULTS
// ============================================================
function showResults() {
    const { cfg, roundStats } = gameState;

    // Compute total scores per player
    const totals = Array(cfg.players).fill(0);
    roundStats.forEach(r => {
        r.scores.forEach((s, i) => { totals[i] += s; });
    });

    let winnerText = '';
    if (cfg.players === 1) {
        const totalMoves = roundStats.reduce((s, r) => s + r.moves[0], 0);
        const totalTime = roundStats.reduce((s, r) => s + r.time, 0);
        winnerText = `${cfg.playerNames[0]} — ${totalMoves} ходів, ${formatTime(totalTime)}`;
    } else {
        const maxScore = Math.max(...totals);
        const winners = totals.map((s, i) => s === maxScore ? cfg.playerNames[i] : null).filter(Boolean);
        winnerText = winners.length > 1
            ? `🤝 Нічия! ${winners.join(' та ')}`
            : `🏆 ${winners[0]} перемагає!`;
    }

    document.getElementById('winner-title').textContent = winnerText;

    // Build stats table
    const container = document.getElementById('stats-table');
    let html = '<div class="stats-table"><table><thead><tr><th>Раунд</th>';
    cfg.playerNames.slice(0, cfg.players).forEach(n => {
        html += `<th>${n} (пари)</th><th>Ходи</th>`;
    });
    html += '<th>Час</th></tr></thead><tbody>';

    roundStats.forEach(r => {
        html += `<tr><td>Раунд ${r.round}</td>`;
        for (let i = 0; i < cfg.players; i++) {
            html += `<td>${r.scores[i]}</td><td>${r.moves[i]}</td>`;
        }
        html += `<td>${formatTime(r.time)}</td></tr>`;
    });

    html += '</tbody></table></div>';
    container.innerHTML = html;

    showScreen('results-screen');
}

function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
}

// ============================================================
// UTILS
// ============================================================
function showScreen(id) {
    ['settings-screen', 'game-screen', 'results-screen'].forEach(s => {
        document.getElementById(s).classList.toggle('hidden', s !== id);
    });
}
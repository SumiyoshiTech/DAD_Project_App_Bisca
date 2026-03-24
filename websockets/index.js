import { Server } from "socket.io";

const io = new Server(3000, {
  cors: {
    origin: "*",
  },
});

const API_BASE_URL = "http://127.0.0.1:8000/api";

// gameId -> {
//   mode: 'match' | 'solo',
//   type,
//   players: Map<socketId, { userId }>,
//   spectators: Set<socketId>,
//   state: { ... },
//   turnTimeout?: Timeout,
//   match?: {
//     marks: { [socketId]: number },
//     target: number,
//     finished: boolean,
//     winnerSocketId: string | null,
//   },
//   dbGameId?: number | null,
//   beganAt?: string | null,
//   dbMatchId?: number | null,
//   matchBeganAt?: string | null,
// }
const games = new Map();

// -------------------- BISCA HELPERS --------------------

// Ordem de força das cartas na Bisca (A mais forte, 2 mais fraca)
const BISCA_RANK_ORDER = ["A", "7", "K", "J", "Q", "6", "5", "4", "3", "2"];

// Pontos oficiais por carta (total 120 pontos no baralho)
const BISCA_POINTS = {
  A: 11,
  "7": 10,
  K: 4,
  J: 3,
  Q: 2,
  "6": 0,
  "5": 0,
  "4": 0,
  "3": 0,
  "2": 0,
};

// Baralho oficial: 40 cartas (sem 8,9,10)
function createOfficialDeck() {
  const suits = ["♠", "♥", "♦", "♣"];
  const ranks = ["A", "7", "K", "J", "Q", "6", "5", "4", "3", "2"];
  const deck = [];
  let idCounter = 1;

  for (const suit of suits) {
    for (const rank of ranks) {
      deck.push({
        id: `${idCounter++}`,
        suit,
        rank,
      });
    }
  }
  return deck;
}

function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
}

function cardPoints(card) {
  return BISCA_POINTS[card.rank] ?? 0;
}

// 1 → cardA ganha, -1 → cardB ganha
function compareCardsForTrick({ cardA, cardB, leadSuit, trumpSuit }) {
  const sameSuit = cardA.suit === cardB.suit;
  const aIsTrump = cardA.suit === trumpSuit;
  const bIsTrump = cardB.suit === trumpSuit;

  if (sameSuit) {
    const idxA = BISCA_RANK_ORDER.indexOf(cardA.rank);
    const idxB = BISCA_RANK_ORDER.indexOf(cardB.rank);
    // menor índice = carta mais forte
    return idxA < idxB ? 1 : -1;
  }

  if (aIsTrump && !bIsTrump) return 1;
  if (!aIsTrump && bIsTrump) return -1;

  // Naipes diferentes e nenhum é trunfo → ganha quem jogou primeiro (A)
  return 1;
}

// -------------------- TURN TIMEOUT HELPERS --------------------

// limpar timeout deste jogo
function clearTurnTimeout(game) {
  if (game.turnTimeout) {
    clearTimeout(game.turnTimeout);
    game.turnTimeout = null;
  }
}

// agenda um timeout de 20s para o jogador cujo turno está ativo
function scheduleTurnTimeout(gameId) {
  const id = String(gameId);
  const game = games.get(id);
  if (!game) return;

  clearTurnTimeout(game);

  const state = game.state;
  if (!state || state.finished || !state.turnSocketId) return;

  game.turnTimeout = setTimeout(() => {
    const g = games.get(id);
    if (!g || !g.state || g.state.finished || !g.state.turnSocketId) return;

    const loserSocketId = g.state.turnSocketId;
    console.log(
      `Game ${id}: jogador ${loserSocketId} excedeu os 20s. Forfeit automático.`
    );
    endGameByForfeit(id, loserSocketId);
  }, 20000); // 20 segundos
}

// -------------------- MATCH HELPERS (MARKS EM MEMÓRIA) --------------------

// quantas marks ganha num game, dado os pontos do vencedor
function marksFromPoints(points) {
  if (points >= 120) return 4; // bandeira
  if (points >= 91) return 2; // capote
  if (points >= 61) return 1; // risca
  return 0;
}

// garante que o objeto match existe e tem marks para todos os jogadores
function ensureMatch(game) {
  // SOLO não tem match
  if (game.mode === "solo") return;

  if (!game.match) {
    game.match = {
      marks: {},
      target: 4,
      finished: false,
      winnerSocketId: null,
    };
  }

  for (const sid of game.players.keys()) {
    if (game.match.marks[sid] == null) {
      game.match.marks[sid] = 0;
    }
  }
}

// copia info do match para o state que é enviado ao front
function syncStateMatch(game) {
  const state = game.state;
  if (!state) return;

  if (game.mode === "solo") return;

  ensureMatch(game);

  state.matchMarks = game.match.marks;
  state.matchFinished = game.match.finished;
  state.matchWinnerSocketId = game.match.winnerSocketId;
  state.matchTarget = game.match.target ?? 4;
}

// -------------------- API LARAVEL: MATCHES --------------------

async function createMatchRecord(gameId) {
  const id = String(gameId);
  const game = games.get(id);
  if (!game) return;

  if (game.mode === "solo") return;
  if (game.dbMatchId) return;

  const playersArray = Array.from(game.players.entries());
  if (playersArray.length < 2) {
    console.log(
      `Match ${id}: ainda não há 2 jogadores para criar o match na BD.`
    );
    return;
  }

  const [p1, p2] = playersArray;
  const player1UserId = p1[1]?.userId ?? null;
  const player2UserId = p2[1]?.userId ?? null;

  if (!player1UserId || !player2UserId) {
    console.log(
      `Match ${id}: falta player1_user_id ou player2_user_id para criar o match na BD.`
    );
    return;
  }

  ensureMatch(game);

  const marks = game.match.marks || {};
  const player1SocketId = p1[0];
  const player2SocketId = p2[0];
  const player1Marks = marks[player1SocketId] ?? 0;
  const player2Marks = marks[player2SocketId] ?? 0;

  const beganAt = new Date().toISOString();
  game.matchBeganAt = beganAt;

  const payload = {
    type: game.type,
    player1_user_id: player1UserId,
    player2_user_id: player2UserId,
    status: "Playing",
    stake: null,
    began_at: beganAt,
    player1_marks: player1Marks,
    player2_marks: player2Marks,
    player1_points: null,
    player2_points: null,
  };

  try {
    const res = await fetch(`${API_BASE_URL}/matches`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (!res.ok) {
      console.error(`Match ${id}: erro ao criar match na BD:`, data);
      return;
    }

    game.dbMatchId = data.id;
    console.log(`Match ${id}: criado na BD com id ${game.dbMatchId}`);
  } catch (err) {
    console.error(`Match ${id}: erro ao criar match na BD:`, err);
  }
}

async function updateMatchRecordOnFinish(gameId) {
  const id = String(gameId);
  const game = games.get(id);
  if (!game || game.mode === "solo" || !game.match || !game.dbMatchId) {
    console.log(`Match ${id}: sem match, modo solo ou dbMatchId, não atualiza BD.`);
    return;
  }

  const match = game.match;
  const playersArray = Array.from(game.players.entries());
  if (playersArray.length < 2) {
    console.log(
      `Match ${id}: menos de 2 jogadores ao terminar, atualização limitada.`
    );
  }

  const [p1, p2] = playersArray;
  const player1SocketId = p1?.[0] ?? null;
  const player2SocketId = p2?.[0] ?? null;

  const player1UserId = p1?.[1]?.userId ?? null;
  const player2UserId = p2?.[1]?.userId ?? null;

  const marks = match.marks || {};
  const player1Marks = player1SocketId ? marks[player1SocketId] ?? 0 : 0;
  const player2Marks = player2SocketId ? marks[player2SocketId] ?? 0 : 0;

  let winnerUserId = null;
  let loserUserId = null;

  if (match.winnerSocketId) {
    winnerUserId = game.players.get(match.winnerSocketId)?.userId ?? null;

    const loserSocketId =
      match.winnerSocketId === player1SocketId
        ? player2SocketId
        : player1SocketId;

    if (loserSocketId) {
      loserUserId = game.players.get(loserSocketId)?.userId ?? null;
    }
  }

  const endedAt = new Date().toISOString();

  const payload = {
    type: game.type,
    status: match.finished ? "Ended" : "Interrupted",
    player1_user_id: player1UserId,
    player2_user_id: player2UserId,
    winner_user_id: winnerUserId,
    loser_user_id: loserUserId,
    player1_marks: player1Marks,
    player2_marks: player2Marks,
    ended_at: endedAt,
  };

  if (game.state && game.state.playerPoints) {
    const s = game.state;
    payload.player1_points = player1SocketId
      ? s.playerPoints?.[player1SocketId] ?? null
      : null;
    payload.player2_points = player2SocketId
      ? s.playerPoints?.[player2SocketId] ?? null
      : null;
  }

  if (game.matchBeganAt) {
    const began = new Date(game.matchBeganAt);
    const ended = new Date(endedAt);
    const diffSeconds = Math.max(
      0,
      Math.round((ended.getTime() - began.getTime()) / 1000)
    );
    payload.total_time = diffSeconds;
  }

  try {
    const res = await fetch(`${API_BASE_URL}/matches/${game.dbMatchId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (!res.ok) {
      console.error(`Match ${id}: erro ao atualizar match na BD:`, data);
      return;
    }

    console.log(`Match ${id}: atualizado na BD (status ${payload.status}).`);
  } catch (err) {
    console.error(`Match ${id}: erro ao atualizar match na BD:`, err);
  }
}

// chamado quando um GAME termina para atualizar marks do MATCH
function updateMatchAfterGame(gameId, game) {
  const state = game.state;
  if (!state) return;

  if (game.mode === "solo") return;

  ensureMatch(game);
  const match = game.match;

  if (state.winnerSocketId) {
    const w = state.winnerSocketId;
    const ids = Object.keys(state.playerPoints || {});
    const loser = ids.find((sid) => sid !== w);

    const winnerPoints = state.playerPoints[w] ?? 0;
    const marksWon = marksFromPoints(winnerPoints);

    if (marksWon > 0) {
      match.marks[w] = (match.marks[w] ?? 0) + marksWon;
      if (loser && match.marks[loser] == null) match.marks[loser] = 0;

      if (match.marks[w] >= match.target) {
        match.finished = true;
        match.winnerSocketId = w;
      }
    }
  }

  syncStateMatch(game);

  console.log(`Match do game ${gameId}:`, match.marks, {
    finished: match.finished,
    winnerSocketId: match.winnerSocketId,
  });

  if (match.finished && game.dbMatchId) {
    updateMatchRecordOnFinish(gameId);
  }
}

// Cria estado inicial do jogo
function createInitialGameState(gameId, game, type = "3") {
  console.log("A criar estado inicial para game", gameId, "tipo", type);

  const playerSocketIds = Array.from(game.players.keys());

  const deck = createOfficialDeck();
  shuffle(deck);

  const trumpCard = deck[deck.length - 1];
  const trumpSuit = trumpCard.suit;

  const handSize = type === "9" ? 9 : 3;

  const hands = {};
  for (const socketId of playerSocketIds) {
    hands[socketId] = deck.splice(0, handSize);
  }

  const stock = deck;

  const state = {
    type,
    trumpSuit,
    trumpCard,
    stock,
    hands,
    table: [],
    leadSuit: null,
    phase: "draw",
    tricks: [],
    wonCards: {},
    turnSocketId: playerSocketIds[0] ?? null,
    finished: false,
    winnerSocketId: null,
    loserSocketId: null,
    isDraw: false,
    playerPoints: {},
    resolvingTrick: false,
    matchMarks: {},
    matchFinished: false,
    matchWinnerSocketId: null,
    matchTarget: 4,
  };

  for (const sid of playerSocketIds) {
    state.wonCards[sid] = [];
    state.playerPoints[sid] = 0;
  }

  game.state = state;
  syncStateMatch(game);

  return state;
}

// ----------- PONTOS / FIM DE JOGO ------------

function recomputePoints(game) {
  const state = game.state;
  if (!state) return;

  const points = {};

  for (const [socketId, cards] of Object.entries(state.wonCards || {})) {
    points[socketId] = (cards || []).reduce(
      (sum, card) => sum + cardPoints(card),
      0
    );
  }

  state.playerPoints = points;

  console.log("[recomputePoints]", points);
}

function maybeFinishGame(gameId, game) {
  const state = game.state;
  if (!state || state.finished) return;

  const noCardsInHands = Object.values(state.hands).every(
    (hand) => hand.length === 0
  );
  const noStock = state.stock.length === 0;

  if (!noCardsInHands || !noStock) return;

  recomputePoints(game);

  const ids = Object.keys(state.playerPoints || {});
  if (ids.length < 2) {
    state.finished = true;
    state.resolvingTrick = false;
    clearTurnTimeout(game);
    updateMatchAfterGame(gameId, game);
    updateGameRecordOnFinish(gameId);
    return;
  }

  const [p1, p2] = ids;
  const p1Points = state.playerPoints[p1] ?? 0;
  const p2Points = state.playerPoints[p2] ?? 0;

  state.finished = true;
  state.resolvingTrick = false;
  clearTurnTimeout(game);

  if (p1Points === p2Points) {
    state.isDraw = true;
    state.winnerSocketId = null;
    state.loserSocketId = null;
  } else if (p1Points > p2Points && p1Points >= 61) {
    state.winnerSocketId = p1;
    state.loserSocketId = p2;
  } else if (p2Points > p1Points && p2Points >= 61) {
    state.winnerSocketId = p2;
    state.loserSocketId = p1;
  } else {
    state.isDraw = true;
    state.winnerSocketId = null;
    state.loserSocketId = null;
  }

  console.log(`Game ${gameId} terminou:`, {
    p1Points,
    p2Points,
    winnerSocketId: state.winnerSocketId,
    isDraw: state.isDraw,
  });

  updateMatchAfterGame(gameId, game);
  updateGameRecordOnFinish(gameId);
}

// -------------------- FORFEIT (RESIGN/TIMEOUT) --------------------

function endGameByForfeit(gameId, loserSocketId) {
  const id = String(gameId);
  const game = games.get(id);
  if (!game || !game.state) return;

  const state = game.state;

  const playerSocketIds = Array.from(game.players.keys());
  const winnerSocketId = playerSocketIds.find((sid) => sid !== loserSocketId);

  if (!winnerSocketId) {
    console.log(`Game ${id}: não há adversário para forfeit.`);
    return;
  }

  clearTurnTimeout(game);

  if (!state.wonCards[winnerSocketId]) {
    state.wonCards[winnerSocketId] = [];
  }

  for (const [sid, hand] of Object.entries(state.hands || {})) {
    if (Array.isArray(hand) && hand.length > 0) {
      state.wonCards[winnerSocketId].push(...hand);
      state.hands[sid] = [];
    }
  }

  if (Array.isArray(state.stock) && state.stock.length > 0) {
    state.wonCards[winnerSocketId].push(...state.stock);
    state.stock = [];
  }

  if (Array.isArray(state.table) && state.table.length > 0) {
    for (const entry of state.table) {
      if (entry && entry.card) {
        state.wonCards[winnerSocketId].push(entry.card);
      }
    }
    state.table = [];
  }

  recomputePoints(game);

  state.finished = true;
  state.winnerSocketId = winnerSocketId;
  state.loserSocketId = loserSocketId;
  state.isDraw = false;
  state.turnSocketId = null;
  state.leadSuit = null;
  state.resolvingTrick = false;

  console.log(
    `Game ${id} terminou por desistência/timeout. Winner: ${winnerSocketId}, Loser: ${loserSocketId}`
  );

  if (game.mode === "match") {
    ensureMatch(game);
    const match = game.match;
    if (match && !match.finished) {
      for (const sid of game.players.keys()) {
        if (match.marks[sid] == null) match.marks[sid] = 0;
      }
      match.winnerSocketId = winnerSocketId;
      match.finished = true;
      match.marks[winnerSocketId] = match.target;

      console.log(`Match ${id} terminado por forfeit:`, match.marks, {
        finished: match.finished,
        winnerSocketId: match.winnerSocketId,
      });

      if (game.dbMatchId) {
        updateMatchRecordOnFinish(id);
      }
    }

    syncStateMatch(game);
  }

  io.to(id).emit("game:state", {
    gameId: id,
    state,
  });

  updateGameRecordOnFinish(id);
}

// Resolve uma vaza
function resolveTrick(gameId) {
  const game = games.get(String(gameId));
  if (!game) return;

  const state = game.state;
  if (!state || state.table.length !== 2) return;

  const [entryA, entryB] = state.table;
  const cardA = entryA.card;
  const cardB = entryB.card;

  const comp = compareCardsForTrick({
    cardA,
    cardB,
    leadSuit: state.leadSuit,
    trumpSuit: state.trumpSuit,
  });

  let winnerSocketId, loserSocketId;
  if (comp === 1) {
    winnerSocketId = entryA.socketId;
    loserSocketId = entryB.socketId;
  } else {
    winnerSocketId = entryB.socketId;
    loserSocketId = entryA.socketId;
  }

  if (!state.wonCards[winnerSocketId]) {
    state.wonCards[winnerSocketId] = [];
  }
  state.wonCards[winnerSocketId].push(entryA.card, entryB.card);

  state.tricks.push({
    winnerSocketId,
    cards: [entryA, entryB],
  });

  state.table = [];
  state.leadSuit = null;

  if (state.stock.length > 0) {
    const winnerDraw = state.stock.shift();
    if (winnerDraw) {
      state.hands[winnerSocketId].push(winnerDraw);
    }

    const loserDraw = state.stock.shift();
    if (loserDraw) {
      state.hands[loserSocketId].push(loserDraw);
    }

    if (state.stock.length === 0) {
      state.phase = "final";
    }
  }

  state.turnSocketId = winnerSocketId;

  recomputePoints(game);
  maybeFinishGame(gameId, game);

  state.resolvingTrick = false;

  if (!state.finished) {
    scheduleTurnTimeout(gameId);
  }

  syncStateMatch(game);

  io.to(String(gameId)).emit("game:state", {
    gameId: String(gameId),
    state,
  });
}

// -------------------- LOBBY HELPERS --------------------

function buildLobbySnapshot() {
  const snapshot = {};
  // aqui podes pôr 1..12 se quiseres contar também as salas SOLO
  for (let i = 1; i <= 6; i++) {
    const game = games.get(String(i));
    snapshot[String(i)] = game ? game.players.size : 0;
  }
  return snapshot;
}

function emitLobbyPlayers(gameId) {
  const game = games.get(String(gameId));
  const count = game ? game.players.size : 0;
  io.emit("lobby:players", { gameId: String(gameId), count });
}

function emitGamePlayers(gameId) {
  const game = games.get(String(gameId));
  if (!game) return;

  const playersPayload = {
    gameId: String(gameId),
    players: Array.from(game.players.entries()).map(([socketId, data]) => ({
      socketId,
      userId: data.userId,
    })),
  };

  io.to(String(gameId)).emit("game:players", playersPayload);
}

// -------------------- API LARAVEL: GAMES --------------------

async function createGameRecord(gameId) {
  const id = String(gameId);
  const game = games.get(id);
  if (!game) return;

  if (game.dbGameId) return;

  const playersArray = Array.from(game.players.entries());
  if (playersArray.length < 2) {
    console.log(
      `Game ${id}: ainda não há 2 jogadores para criar o registo na BD.`
    );
    return;
  }

  const [p1, p2] = playersArray;
  const player1UserId = p1[1]?.userId ?? null;
  const player2UserId = p2[1]?.userId ?? null;

  if (!player2UserId) {
    console.log(`Game ${id}: falta player2_user_id para criar o jogo na BD.`);
    return;
  }

  const beganAt = new Date().toISOString();
  game.beganAt = beganAt;

  const payload = {
    type: game.type,
    player1_user_id: player1UserId,
    player2_user_id: player2UserId,
    status: "Playing",
    is_draw: false,
    winner_user_id: null,
    loser_user_id: null,
    match_id: game.mode === "match" ? game.dbMatchId ?? null : null,
    began_at: beganAt,
  };

  try {
    const res = await fetch(`${API_BASE_URL}/games`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (!res.ok) {
      console.error(`Game ${id}: erro ao criar jogo na BD:`, data);
      return;
    }

    game.dbGameId = data.id;
    console.log(`Game ${id}: criado na BD com id ${game.dbGameId}`);
  } catch (err) {
    console.error(`Game ${id}: erro ao criar jogo na BD:`, err);
  }
}

async function updateGameRecordOnFinish(gameId) {
  const id = String(gameId);
  const game = games.get(id);
  if (!game || !game.state || !game.dbGameId) {
    console.log(`Game ${id}: sem state ou dbGameId, não atualiza BD.`);
    return;
  }

  const state = game.state;

  const playersArray = Array.from(game.players.entries());
  const [p1, p2] = playersArray;

  const player1SocketId = p1?.[0] ?? null;
  const player2SocketId = p2?.[0] ?? null;

  const player1UserId = p1?.[1]?.userId ?? null;
  const player2UserId = p2?.[1]?.userId ?? null;

  const player1Points =
    (player1SocketId && state.playerPoints?.[player1SocketId]) ?? 0;
  const player2Points =
    (player2SocketId && state.playerPoints?.[player2SocketId]) ?? 0;

  const winnerUserId = state.winnerSocketId
    ? game.players.get(state.winnerSocketId)?.userId ?? null
    : null;

  const loserUserId = state.loserSocketId
    ? game.players.get(state.loserSocketId)?.userId ?? null
    : null;

  const endedAt = new Date().toISOString();

  const payload = {
    type: game.type,
    status: "Ended",
    player2_user_id: player2UserId,
    is_draw: !!state.isDraw,
    player1_user_id: player1UserId,
    winner_user_id: winnerUserId,
    loser_user_id: loserUserId,
    player1_points: player1Points,
    player2_points: player2Points,
    ended_at: endedAt,
  };

  if (game.beganAt) {
    const began = new Date(game.beganAt);
    const ended = new Date(endedAt);
    const diffSeconds = Math.max(
      0,
      Math.round((ended.getTime() - began.getTime()) / 1000)
    );
    payload.total_time = diffSeconds;
  }

  try {
    const res = await fetch(`${API_BASE_URL}/games/${game.dbGameId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (!res.ok) {
      console.error(`Game ${id}: erro ao atualizar jogo na BD:`, data);
      return;
    }

    console.log(`Game ${id}: atualizado na BD (Ended).`);
  } catch (err) {
    console.error(`Game ${id}: erro ao atualizar jogo na BD:`, err);
  }
}

// -------------------- SOCKET.IO --------------------

io.on("connection", (socket) => {
  console.log("Client connected:", socket.id);

  // snapshot inicial do lobby
  socket.emit("lobby:snapshot", buildLobbySnapshot());

  // JOIN GAME (player)
  socket.on("joinGame", ({ gameId, userId, type, mode }) => {
    const id = String(gameId);
    const normalizedType = type === "9" ? "9" : "3";
    const normalizedMode = mode === "solo" ? "solo" : "match";

    console.log(
      `Socket ${socket.id} entrou no jogo ${id} como user ${userId}, tipo ${normalizedType}, modo ${normalizedMode}`
    );

    let game = games.get(id);
    if (!game) {
      game = {
        mode: normalizedMode,
        type: normalizedType,
        players: new Map(),
        state: null,
        turnTimeout: null,
        match: null,
        dbGameId: null,
        beganAt: null,
        dbMatchId: null,
        matchBeganAt: null,
        spectators: new Set(),
      };
      games.set(id, game);
    } else {
      if (!game.mode) game.mode = normalizedMode;
      if (!game.type) game.type = normalizedType;
      if (!game.spectators) game.spectators = new Set();
    }

    if (game.players.size >= 2) {
      console.log("Game", id, "já está cheio.");
      socket.emit("game:full");
      return;
    }

    game.players.set(socket.id, { userId });
    socket.join(id);

    if (game.mode === "match") {
      ensureMatch(game);
    }

    if (game.players.size === 2) {
      if (game.mode === "match") {
        createMatchRecord(id);
      }

      createInitialGameState(id, game, game.type);

      io.to(id).emit("game:state", {
        gameId: id,
        state: game.state,
      });

      createGameRecord(id);

      scheduleTurnTimeout(id);
    } else if (game.state) {
      syncStateMatch(game);
      socket.emit("game:state", {
        gameId: id,
        state: game.state,
      });
    }

    emitLobbyPlayers(id);
    emitGamePlayers(id);
  });

  // JOIN SPECTATOR
  socket.on("joinSpectator", ({ gameId }) => {
    const id = String(gameId);
    console.log(`Socket ${socket.id} entrou como ESPECTADOR no jogo ${id}`);

    let game = games.get(id);
    if (!game) {
      game = {
        mode: "match",
        type: "3",
        players: new Map(),
        state: null,
        turnTimeout: null,
        match: null,
        dbGameId: null,
        beganAt: null,
        dbMatchId: null,
        matchBeganAt: null,
        spectators: new Set(),
      };
      games.set(id, game);
    } else if (!game.spectators) {
      game.spectators = new Set();
    }

    game.spectators.add(socket.id);
    socket.join(id);

    if (game.state) {
      syncStateMatch(game);
      socket.emit("game:state", {
        gameId: id,
        state: game.state,
      });
    }

    emitGamePlayers(id);
  });

  // LEAVE GAME (players e espectadores)
  socket.on("leaveGame", ({ gameId }) => {
  const id = String(gameId);
  const game = games.get(id);
  if (!game) return;

  let wasPlayer = false;
  let wasSpectator = false;

  if (game.players.has(socket.id)) {
    wasPlayer = true;
    console.log(`Socket ${socket.id} era JOGADOR no jogo ${id}, removendo...`);
    game.players.delete(socket.id);
  }

  if (game.spectators && game.spectators.has(socket.id)) {
    wasSpectator = true;
    console.log(`Socket ${socket.id} era ESPECTADOR no jogo ${id}, removendo...`);
    game.spectators.delete(socket.id);
  }

  if (!wasPlayer && !wasSpectator) {
    // não estava neste jogo → não faz mais nada
    return;
  }

  socket.leave(id);

  if (game.players.size === 0 && (!game.spectators || game.spectators.size === 0)) {
    clearTurnTimeout(game);
    games.delete(id);
    emitLobbyPlayers(id);
    return;
  }

  emitGamePlayers(id);
  emitLobbyPlayers(id);
});



  // Ficar na mesma sala à espera de novo jogador
  socket.on("waitNewOpponent", ({ gameId }) => {
    const id = String(gameId);
    const game = games.get(id);
    if (!game) return;

    if (!game.players.has(socket.id)) {
      console.log(`Socket ${socket.id} tentou waitNewOpponent no game ${id}, mas não é jogador.`);
      return;
    }

    console.log(`Socket ${socket.id} quer esperar novo jogador no game ${id}`);

    game.state = null;
    clearTurnTimeout(game);
    game.dbGameId = null;
    game.beganAt = null;

    io.to(id).emit("game:state", {
      gameId: id,
      state: null,
    });
  });

  // NEXT GAME DO MATCH
  socket.on("nextGame", ({ gameId }) => {
    const id = String(gameId);
    const game = games.get(id);
    if (!game) return;

    if (!game.players.has(socket.id)) {
      console.log(`Socket ${socket.id} tentou nextGame no game ${id}, mas não é jogador.`);
      return;
    }

    if (game.mode !== "match") {
      console.log(`Game ${id}: nextGame ignorado (modo SOLO).`);
      return;
    }

    ensureMatch(game);

    if (!game.match || game.match.finished) {
      console.log(
        `Game ${id}: não é possível nextGame, match terminado ou inexistente.`
      );
      return;
    }

    if (!game.state || !game.state.finished) {
      console.log(
        `Game ${id}: ainda não acabou o jogo atual para fazer nextGame.`
      );
      return;
    }

    createInitialGameState(id, game, game.type);

    io.to(id).emit("game:state", {
      gameId: id,
      state: game.state,
    });

    game.dbGameId = null;
    game.beganAt = null;
    createGameRecord(id);

    scheduleTurnTimeout(id);
  });

  // PLAY CARD
  socket.on("playCard", ({ gameId, cardId }) => {
    const id = String(gameId);
    const game = games.get(id);
    if (!game) return;

    const state = game.state;
    if (!state || state.finished) return;

    if (!game.players.has(socket.id)) {
      console.log(`Socket ${socket.id} tentou jogar no game ${id}, mas não é jogador.`);
      return;
    }

    if (state.resolvingTrick) {
      console.log(
        `Game ${id}: vaza a ser resolvida, jogada ignorada de ${socket.id}`
      );
      return;
    }

    if (state.table.length >= 2) {
      console.log(
        `Game ${id}: já existem 2 cartas na mesa, jogada ignorada de ${socket.id}`
      );
      return;
    }

    if (state.turnSocketId !== socket.id) {
      console.log("Não é o turno do socket", socket.id, "no game", id);
      return;
    }

    const hand = state.hands[socket.id] || [];
    const idx = hand.findIndex((c) => c.id === cardId);
    if (idx === -1) return;

    const chosenCard = hand[idx];

    if (
      state.phase === "final" &&
      state.table.length === 1 &&
      state.leadSuit
    ) {
      const hasLeadSuit = hand.some((c) => c.suit === state.leadSuit);

      if (hasLeadSuit && chosenCard.suit !== state.leadSuit) {
        console.log(
          `Game ${id}: jogador ${socket.id} tentou não assistir ao naipe na fase final; jogada inválida.`
        );
        return;
      }
    }

    const [card] = hand.splice(idx, 1);

    if (state.table.length === 0) {
      state.leadSuit = card.suit;
    }

    state.table.push({
      card,
      socketId: socket.id,
    });

    if (state.table.length === 2) {
      clearTurnTimeout(game);
      state.resolvingTrick = true;

      io.to(id).emit("game:state", {
        gameId: id,
        state,
      });

      setTimeout(() => {
        resolveTrick(id);
      }, 3000);
    } else {
      const playerSocketIds = Array.from(game.players.keys());
      const otherId = playerSocketIds.find((sid) => sid !== socket.id);
      state.turnSocketId = otherId || socket.id;

      io.to(id).emit("game:state", {
        gameId: id,
        state,
      });

      scheduleTurnTimeout(id);
    }
  });

  // RESIGN GAME
  socket.on("resignGame", ({ gameId }) => {
    const id = String(gameId);
    const game = games.get(id);
    if (!game) return;

    if (!game.players.has(socket.id)) {
      console.log(`Socket ${socket.id} tentou resign no game ${id}, mas não é jogador.`);
      return;
    }

    console.log(`Socket ${socket.id} resign no game ${id}`);
    endGameByForfeit(id, socket.id);
  });

  // DISCONNECT
  socket.on("disconnect", () => {
    console.log("Client disconnected:", socket.id);

    for (const [gameId, game] of games.entries()) {
      let touched = false;

      if (game.players.has(socket.id)) {
        console.log(`Socket ${socket.id} era JOGADOR no jogo ${gameId}, removendo...`);
        game.players.delete(socket.id);
        socket.leave(String(gameId));
        touched = true;
      }

      if (game.spectators && game.spectators.has(socket.id)) {
        console.log(`Socket ${socket.id} era ESPECTADOR no jogo ${gameId}, removendo...`);
        game.spectators.delete(socket.id);
        socket.leave(String(gameId));
        touched = true;
      }

      if (!touched) continue;

      if (game.players.size === 0 && (!game.spectators || game.spectators.size === 0)) {
        clearTurnTimeout(game);
        games.delete(gameId);
        emitLobbyPlayers(gameId);
        continue;
      }

      emitGamePlayers(gameId);
      emitLobbyPlayers(gameId);
    }
  });
});

console.log("WebSocket server a correr na porta 3000...");

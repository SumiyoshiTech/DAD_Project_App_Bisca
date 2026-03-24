// src/stores/biscaSinglePlayer.js
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

const BISCA_RANK_ORDER = ['A', '7', 'K', 'J', 'Q', '6', '5', '4', '3', '2']

const BISCA_POINTS = {
    A: 11,
    7: 10,
    K: 4,
    J: 3,
    Q: 2,
    6: 0,
    5: 0,
    4: 0,
    3: 0,
    2: 0,
}

const MATCH_TARGET = 4

function createOfficialDeck() {
    const suits = ['♠', '♥', '♦', '♣']
    const ranks = BISCA_RANK_ORDER
    const deck = []
    let id = 1
    for (const s of suits) {
        for (const r of ranks) {
            deck.push({ id: `${id++}`, suit: s, rank: r })
        }
    }
    return deck
}

function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[a[i], a[j]] = [a[j], a[i]]
    }
}

function cardPoints(c) {
    return BISCA_POINTS[c.rank] ?? 0
}

function compareCards({ cardA, cardB, leadSuit, trumpSuit }) {
    const sameSuit = cardA.suit === cardB.suit
    const aTrump = cardA.suit === trumpSuit
    const bTrump = cardB.suit === trumpSuit

    if (sameSuit) {
        return BISCA_RANK_ORDER.indexOf(cardA.rank) < BISCA_RANK_ORDER.indexOf(cardB.rank) ? 1 : -1
    }

    if (aTrump && !bTrump) return 1
    if (!aTrump && bTrump) return -1

    return 1
}

function marksFromPoints(points) {
    if (points >= 120) return 4
    if (points >= 91) return 2
    if (points >= 61) return 1
    return 0
}

export const useBiscaSingleplayerStore = defineStore('biscaSingleplayer', () => {
    const gameType = ref('3')
    const mode = ref('single') // 'single' | 'match'

    const state = ref(null)

    // MATCH STATE
    const match = ref({
        playerMarks: 0,
        botMarks: 0,
        target: MATCH_TARGET,
        finished: false,
        winner: null,
    })
    const illegalMoveMessage = ref(null)

    const resetMatch = () => {
        match.value = {
            playerMarks: 0,
            botMarks: 0,
            target: MATCH_TARGET,
            finished: false,
            winner: null,
        }
    }

    let turnTimer = null
    const turnSecondsLeft = ref(null)

    const clearTurnTimer = () => {
        if (turnTimer) clearInterval(turnTimer)
        turnTimer = null
        turnSecondsLeft.value = null
    }

    const setMode = (newMode) => {
        mode.value = newMode === 'match' ? 'match' : 'single'
        resetMatch()
    }

    const setGameType = (t) => {
        gameType.value = t === '9' ? '9' : '3'
    }

    function createNewGameState() {
        clearTurnTimer()

        const deck = createOfficialDeck()
        shuffle(deck)
        const trumpCard = deck[deck.length - 1]
        const handSize = gameType.value === '9' ? 9 : 3

        state.value = {
            type: gameType.value,
            trumpCard,
            trumpSuit: trumpCard.suit,
            stock: deck,

            hands: {
                player: deck.splice(0, handSize),
                bot: deck.splice(0, handSize),
            },

            table: [],
            leadSuit: null,
            phase: 'draw',

            wonCards: {
                player: [],
                bot: [],
            },

            playerPoints: { player: 0, bot: 0 },

            turn: 'player',
            finished: false,
            winner: null,
            isDraw: false,
        }

        startTurnTimer()
    }

    const startGame = () => createNewGameState()
    const restartGame = () => createNewGameState()

    const nextGameInMatch = () => {
        if (mode.value !== 'match') return
        if (!state.value.finished) return
        if (match.value.finished) return
        createNewGameState()
    }

    const isPlayerTurn = computed(() => state.value?.turn === 'player')
    const isFinished = computed(() => state.value?.finished)

    const playerHand = computed(() => state.value?.hands.player ?? [])
    const botHand = computed(() => state.value?.hands.bot ?? [])
    const tableCards = computed(() => state.value?.table ?? [])
    const trumpCard = computed(() => state.value?.trumpCard)

    const playerPoints = computed(() => state.value?.playerPoints.player ?? 0)
    const botPoints = computed(() => state.value?.playerPoints.bot ?? 0)

    const isPlayerWinner = computed(() => state.value?.winner === 'player')
    const isDraw = computed(() => state.value?.isDraw)

    const stockLength = computed(() => state.value?.stock.length ?? 0)

    const playerMarks = computed(() => match.value.playerMarks)
    const botMarks = computed(() => match.value.botMarks)
    const matchTarget = computed(() => match.value.target)
    const isMatchFinished = computed(() => match.value.finished)
    const isMatchPlayerWinner = computed(
        () => match.value.finished && match.value.winner === 'player',
    )
    const canRequestNextGame = computed(
        () => mode.value === 'match' && isFinished.value && !match.value.finished,
    )

    function recomputePoints() {
        const s = state.value
        s.playerPoints.player = s.wonCards.player.reduce((a, c) => a + cardPoints(c), 0)
        s.playerPoints.bot = s.wonCards.bot.reduce((a, c) => a + cardPoints(c), 0)
    }

    function updateMatchAfterGame() {
        if (mode.value !== 'match') return
        const s = state.value

        if (s.isDraw) return
        if (!s.winner) return

        const gained =
            s.winner === 'player'
                ? marksFromPoints(s.playerPoints.player)
                : marksFromPoints(s.playerPoints.bot)

        if (gained > 0) {
            if (s.winner === 'player') match.value.playerMarks += gained
            else match.value.botMarks += gained
        }

        if (
            match.value.playerMarks >= match.value.target ||
            match.value.botMarks >= match.value.target
        ) {
            match.value.finished = true
            match.value.winner = match.value.playerMarks > match.value.botMarks ? 'player' : 'bot'
        }
    }

    function maybeFinishGame() {
        const s = state.value
        const noCards = s.hands.player.length === 0 && s.hands.bot.length === 0
        const noStock = s.stock.length === 0

        if (!noCards || !noStock) return

        recomputePoints()
        const p = s.playerPoints.player
        const b = s.playerPoints.bot

        s.finished = true
        clearTurnTimer()

        if (p === b) s.isDraw = true
        else if (p > b && p >= 61) s.winner = 'player'
        else if (b > p && b >= 61) s.winner = 'bot'
        else s.isDraw = true

        updateMatchAfterGame()
    }

    function forfeitPlayer() {
        const s = state.value
        if (s.finished) return

        s.wonCards.bot.push(
            ...s.hands.player,
            ...s.hands.bot,
            ...s.stock,
            ...s.table.map((t) => t.card),
        )

        s.hands.player = []
        s.hands.bot = []
        s.stock = []
        s.table = []

        recomputePoints()

        s.finished = true
        s.winner = 'bot'
        s.isDraw = false

        clearTurnTimer()
        updateMatchAfterGame()
    }

    function startTurnTimer() {
        clearTurnTimer()

        const s = state.value
        if (s.finished || s.turn !== 'player') return

        let remaining = 20
        turnSecondsLeft.value = remaining

        turnTimer = setInterval(() => {
            remaining--
            turnSecondsLeft.value = remaining
            if (remaining <= 0) {
                clearTurnTimer()
                forfeitPlayer()
            }
        }, 1000)
    }

    function resolveTrick() {
        const s = state.value
        if (s.table.length !== 2) return

        const [a, b] = s.table
        const winner =
            compareCards({
                cardA: a.card,
                cardB: b.card,
                leadSuit: s.leadSuit,
                trumpSuit: s.trumpSuit,
            }) === 1
                ? a.owner
                : b.owner

        s.wonCards[winner].push(a.card, b.card)
        s.table = []
        s.leadSuit = null

        if (s.stock.length > 0) {
            const w = s.stock.shift()
            if (w) s.hands[winner].push(w)

            const loser = winner === 'player' ? 'bot' : 'player'
            const l = s.stock.shift()
            if (l) s.hands[loser].push(l)

            if (s.stock.length === 0) s.phase = 'final'
        }

        recomputePoints()
        maybeFinishGame()

        if (!s.finished) {
            clearTurnTimer()

            s.turn = winner

            if (winner === 'player') {
                startTurnTimer()
            } else {
                // Bot começa a próxima vaza
                setTimeout(() => {
                    botLeadPlay()
                }, 1200)
            }
        }
    }

    function botLeadPlay() {
        const s = state.value

        if (!s || s.finished) return
        if (s.turn !== 'bot') return
        if (s.table.length !== 0) return

        clearTurnTimer()

        const c = botChooseCard()
        if (!c) return

        const idx = s.hands.bot.findIndex((x) => x.id === c.id)
        if (idx === -1) return

        s.hands.bot.splice(idx, 1)

        s.leadSuit = c.suit
        s.table.push({ card: c, owner: 'bot' })

        s.turn = 'player'
        startTurnTimer()
    }

    function botChooseCard() {
        const s = state.value
        if (!s) return null

        const hand = s.hands.bot
        if (!hand || hand.length === 0) return null

        const table = s.table || []
        const trumpSuit = s.trumpCard?.suit ?? s.trumpSuit

        // Função auxiliar: ordenar cartas do "pior" para o "melhor"
        const byWeakness = (a, b) => {
            const pa = BISCA_POINTS[a.rank] ?? 0
            const pb = BISCA_POINTS[b.rank] ?? 0
            // menos pontos primeiro
            if (pa !== pb) return pa - pb

            // se mesma pontuação, carta "mais fraca" primeiro
            const ia = BISCA_RANK_ORDER.indexOf(a.rank)
            const ib = BISCA_RANK_ORDER.indexOf(b.rank)
            // índice maior = mais fraca
            return ib - ia
        }

        if (table.length === 0) {
            const sorted = [...hand].sort(byWeakness)
            return sorted[0]
        }

        const playerCard = table[0].card
        const leadSuit = s.leadSuit || playerCard.suit

        let legalCards

        if (s.phase === 'final') {
            // FASE FINAL → OBRIGADO A ASSISTIR AO NAIPE SE TIVER
            const sameSuit = hand.filter((c) => c.suit === leadSuit)
            legalCards = sameSuit.length > 0 ? sameSuit : hand
        } else {
            // FASE DE COMPRA (DRAW) → PODE JOGAR QUALQUER CARTA
            legalCards = hand
        }

        // Cartas legais que GANHAM à carta do jogador
        const winningCards = legalCards.filter((c) => {
            return (
                compareCards({
                    cardA: c, // carta do bot
                    cardB: playerCard, // carta do jogador
                    leadSuit,
                    trumpSuit,
                }) === 1 // 1 → cardA ganha
            )
        })

        if (winningCards.length > 0) {
            // Tem pelo menos uma carta que ganha → escolhe a MAIS FRACA que ainda ganha
            const sortedWinners = [...winningCards].sort(byWeakness)
            return sortedWinners[0]
        }

        // Não consegue ganhar → joga a carta de menor valor entre as legais
        const sortedLegal = [...legalCards].sort(byWeakness)
        return sortedLegal[0]
    }

    function botPlay() {
        const s = state.value
        if (s.table.length !== 1) return

        const c = botChooseCard()
        const idx = s.hands.bot.findIndex((x) => x.id === c.id)
        s.hands.bot.splice(idx, 1)
        s.table.push({ card: c, owner: 'bot' })

        setTimeout(resolveTrick, 1500)
    }

    function playPlayerCard(id) {
        const s = state.value
        illegalMoveMessage.value = null
        if (s.finished || s.turn !== 'player') return
        if (s.table.length > 1) return

        const idx = s.hands.player.findIndex((c) => c.id === id)
        if (idx === -1) return

        const chosenCard = s.hands.player[idx]

        // regra do jogador assistir
        if (s.phase === 'final' && s.leadSuit && chosenCard.suit !== s.leadSuit) {
            const hasLeadSuit = s.hands.player.some((c) => c.suit === s.leadSuit)

            if (hasLeadSuit) {
                // jogada ilegal → não faz nada
                illegalMoveMessage.value = 'Tens de seguir o naipe.'
                return
            }
        }

        const c = s.hands.player.splice(idx, 1)[0]
        if (s.table.length === 0) {
            s.leadSuit = c.suit
        }
        s.table.push({ card: c, owner: 'player' })

        clearTurnTimer()

        if (s.table.length === 2) {
            setTimeout(resolveTrick, 1500)
        } else {
            // player começou → bot responde
            s.turn = 'bot'
            setTimeout(botPlay, 2000)
        }
    }

    return {
        // STATE
        gameType,
        mode,
        state,

        // MATCH API
        resetMatch,
        playerMarks,
        botMarks,
        matchTarget,
        isMatchFinished,
        isMatchPlayerWinner,
        canRequestNextGame,

        // ACTIONS
        setGameType,
        setMode,
        startGame,
        restartGame,
        playPlayerCard,
        nextGameInMatch,

        // UI
        isPlayerTurn,
        isFinished,
        playerHand,
        botHand,
        tableCards,
        trumpCard,
        playerPoints,
        botPoints,
        isPlayerWinner,
        isDraw,
        turnSecondsLeft,

        botLeadPlay,
        illegalMoveMessage,
        stockLength,
    }
})

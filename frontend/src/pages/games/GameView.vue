<script setup>
import { inject, onMounted, onBeforeUnmount, onUnmounted, ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useAPIStore } from '@/stores/api'

const route = useRoute()
const router = useRouter()
const socket = inject('socket')
const SERVER_BASE_URL = inject('serverBaseURL')

const gameId = route.params.id
const players = ref([])
const gameState = ref(null)
const mySocketId = ref(null)

const authStore = useAuthStore()
const apiStore = useAPIStore()
const userId = computed(() => authStore.currentUser?.id)

const usersById = ref({})
// mensagens e flags
const infoMessage = ref('')
const hadTwoPlayers = ref(false)

// ==========================
//  CARD → IMAGE
// ==========================

function cardImage(card) {
    if (!card) return ''

    const suitToLetter = {
        '♥': 'c',
        '♠': 'e',
        '♦': 'o',
        '♣': 'p',
    }

    const rankToNumber = {
        A: '1',
        J: '11',
        Q: '12',
        K: '13',
    }

    const suitLetter = suitToLetter[card.suit]
    const number = rankToNumber[card.rank] || card.rank

    return `${SERVER_BASE_URL}/storage/cards/${suitLetter}${number}.png`
}

// ==========================
//  DEDUZIR TIPO SALA
// ==========================

const gameType = computed(() => {
    const id = Number(gameId)
    if (id >= 1 && id <= 3) return '3'
    if (id >= 4 && id <= 6) return '9'
    return '3'
})

// ==========================
//  HANDLERS
// ==========================

const handleGamePlayers = (payload) => {
    if (String(payload.gameId) !== String(gameId)) return

    const prev = players.value.length
    players.value = payload.players
    const now = players.value.length

    if (now >= 2) hadTwoPlayers.value = true

    if (hadTwoPlayers.value && prev >= 2 && now === 1 && !gameState.value?.finished) {
        infoMessage.value = 'O outro jogador desconectou. Ganhaste!'
    }
}

const handleGameState = (payload) => {
    if (String(payload.gameId) !== String(gameId)) return
    gameState.value = payload.state
}

function playerNameBySocketId(socketId) {
    if (socketId === mySocketId.value) return 'Tu'

    const player = players.value.find((p) => p.socketId === socketId)
    if (!player) return 'Jogador'

    const user = usersById.value[player.userId]
    return user?.name || user?.username || `Jogador ${player.userId}`
}

// voltar ao lobby multiplayer
const goBackToLobby = () => router.push('/games/multiplayer')

// ==========================
//  SOCKET SETUP
// ==========================

onMounted(() => {
    if (socket.connected) mySocketId.value = socket.id
    socket.on('connect', () => (mySocketId.value = socket.id))

    socket.emit('joinGame', { gameId, userId: userId.value, type: gameType.value })

    socket.on('game:players', handleGamePlayers)
    socket.on('game:state', handleGameState)
    socket.on('game:full', () => {
        infoMessage.value = 'Esta sala já está cheia.'
    })
})

onBeforeUnmount(() => {
    socket.emit('leaveGame', { gameId })
    socket.off('game:players', handleGamePlayers)
    socket.off('game:state', handleGameState)
    socket.off('game:full')
})

async function loadUser(userId) {
    if (!userId) return
    if (usersById.value[userId]) return // já em cache

    try {
        const res = await apiStore.getUser(userId)
        usersById.value[userId] = res.data
    } catch (err) {
        console.error('Erro a carregar user', userId)
    }
}

// ==========================
//  COMPUTED – GAME
// ==========================

const myHand = computed(() => {
    if (!gameState.value || !mySocketId.value) return []
    return gameState.value.hands?.[mySocketId.value] || []
})

const tableCards = computed(() => gameState.value?.table || [])
const isMyTurn = computed(() => gameState.value?.turnSocketId === mySocketId.value)
const isFinished = computed(() => gameState.value?.finished)

const myPoints = computed(() => gameState.value?.playerPoints?.[mySocketId.value] ?? 0)

const opponentPoints = computed(() => {
    if (!gameState.value) return 0
    const ids = Object.keys(gameState.value.playerPoints || {})
    const opp = ids.find((id) => id !== mySocketId.value)
    return gameState.value.playerPoints?.[opp] ?? 0
})

const isWinner = computed(() => gameState.value?.winnerSocketId === mySocketId.value)
const isDraw = computed(() => gameState.value?.isDraw)

const stockLength = computed(() => gameState.value?.stock.length ?? 0)


// ==========================
//  COMPUTED – MATCH
// ==========================

const matchMarks = computed(() => gameState.value?.matchMarks || {})
const matchTarget = computed(() => gameState.value?.matchTarget ?? 4)
const matchFinished = computed(() => gameState.value?.matchFinished ?? false)

const myMarks = computed(() => {
    if (!mySocketId.value) return 0
    return matchMarks.value[mySocketId.value] ?? 0
})

const opponentMarks = computed(() => {
    if (!gameState.value) return 0
    const ids = Object.keys(matchMarks.value || {})
    const opp = ids.find((id) => id !== mySocketId.value)
    if (!opp) return 0
    return matchMarks.value[opp] ?? 0
})

const amMatchWinner = computed(
    () => matchFinished.value && gameState.value?.matchWinnerSocketId === mySocketId.value,
)

const canRequestNextGame = computed(() => {
    if (!gameState.value) return false
    if (!isFinished.value) return false
    if (matchFinished.value) return false
    if (!players.value || players.value.length < 2) return false
    return true
})

// ==========================
//  CONTADOR LOCAL (20s)
// ==========================

const turnSecondsLeft = ref(null)
let turnInterval = null

function clearLocalTurnTimer() {
    if (turnInterval) {
        clearInterval(turnInterval)
        turnInterval = null
    }
}

// arranca/para o contador quando muda o turno ou acaba o jogo
function startLocalTurnTimer() {
    clearLocalTurnTimer()

    if (!isMyTurn.value || isFinished.value) {
        turnSecondsLeft.value = null
        return
    }

    const TURN_DURATION = 20 // segundos
    const startTime = Date.now()
    turnSecondsLeft.value = TURN_DURATION

    turnInterval = setInterval(() => {
        const elapsed = (Date.now() - startTime) / 1000
        const remaining = Math.max(0, Math.ceil(TURN_DURATION - elapsed))
        turnSecondsLeft.value = remaining

        if (remaining <= 0) {
            clearLocalTurnTimer()
        }
    }, 250)
}
// sempre que o turno muda, recalculamos o contador
watch(
    () => gameState.value?.turnSocketId,
    () => {
        startLocalTurnTimer()
    },
)

// se o jogo acabar, limpamos
watch(
    () => isFinished.value,
    (finished) => {
        if (finished) {
            clearLocalTurnTimer()
            turnSecondsLeft.value = null
        }
    },
)

//mudança de users
watch(
    players,
    (list) => {
        list.forEach((p) => {
            if (p.userId) {
                loadUser(p.userId)
            }
        })
    },
    { immediate: true },
)

onUnmounted(() => {
    clearLocalTurnTimer()
})

// ==========================
//  ACTIONS
// ==========================

const playCard = (card) => {
    if (!isMyTurn.value || infoMessage.value || isFinished.value) return

    if (
        gameState.value.phase === 'final' &&
        gameState.value.table.length === 1 &&
        gameState.value.leadSuit
    ) {
        const hasLeadSuit = myHand.value.some((c) => c.suit === gameState.value.leadSuit)

        if (hasLeadSuit && card.suit !== gameState.value.leadSuit) {
            
            return
        }
    }

    socket.emit('playCard', { gameId, cardId: card.id })
}

// DESISTIR — resign correto (no match, forfeit da partida)
const surrender = () => {
    socket.emit('resignGame', { gameId }) // diz ao servidor que desististe
    socket.emit('leaveGame', { gameId }) // sai da sala
    goBackToLobby()
}

const stayInRoomAndWait = () => {
    infoMessage.value = ''
    socket.emit('waitNewOpponent', { gameId })
}

const startNextGame = () => {
    if (!canRequestNextGame.value) return
    infoMessage.value = ''
    socket.emit('nextGame', { gameId })
}
</script>

<template>
    <div class="p-6 space-y-6">
        <div class="flex items-center justify-between">
            <h1 class="text-2xl font-bold">Game {{ gameId }} ({{ gameType }} cartas)</h1>

            <button
                class="px-3 py-2 bg-red-600 text-white rounded hover:bg-red-700 text-sm"
                @click="surrender"
            >
                Desistir e voltar ao lobby
            </button>
        </div>

        <!-- Jogadores ligados -->
        <section>
            <h2 class="text-xl font-semibold mb-2">Jogadores ligados:</h2>
            <ul class="list-disc list-inside">
                <li v-if="players.length === 0">Sem jogadores ainda.</li>
                <li v-for="(p, i) in players" :key="i">UserID: {{ p.userId ?? 'desconhecido' }}</li>
            </ul>
        </section>

        <!-- Mensagem por disconnect/desistência -->
        <section v-if="infoMessage" class="space-y-3">
            <div class="p-4 bg-yellow-100 border border-yellow-300 rounded">
                <p class="font-semibold mb-2">{{ infoMessage }}</p>
                <p class="text-sm">
                    Podes ficar nesta sala à espera de outro jogador ou voltar ao lobby.
                </p>
            </div>

            <div class="flex gap-3">
                <button
                    @click="stayInRoomAndWait"
                    class="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                >
                    Continuar nesta sala e aguardar jogador
                </button>

                <button
                    @click="goBackToLobby"
                    class="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                >
                    Sair para o lobby
                </button>
            </div>
        </section>

        <!-- ESTADO DO JOGO / MATCH -->
        <section v-else-if="gameState">
            <!-- Resultado Final do GAME -->
            <div
                v-if="isFinished"
                class="p-4 border rounded mb-4"
                :class="
                    isDraw
                        ? 'bg-gray-50 border-gray-400'
                        : isWinner
                          ? 'bg-green-50 border-green-400'
                          : 'bg-red-50 border-red-400'
                "
            >
                <p class="font-semibold mb-1">
                    <span v-if="isDraw">Empate!</span>
                    <span v-else-if="isWinner">Ganhaste este jogo!</span>
                    <span v-else>Perdeste este jogo.</span>
                </p>

                <p class="text-sm">
                    Os teus pontos: {{ myPoints }}<br />
                    Pontos do adversário: {{ opponentPoints }}
                </p>

                <!-- Info de MATCH aqui -->
                <div class="mt-3 text-sm">
                    <p>
                        <strong>Marks do match:</strong>
                        {{ myMarks }} - {{ opponentMarks }} (até {{ matchTarget }})
                    </p>

                    <div v-if="matchFinished" class="mt-2 font-semibold">
                        <span v-if="amMatchWinner">Ganhaste o match!</span>
                        <span v-else>Perdeste o match.</span>
                    </div>

                    <div v-else class="mt-2">
                        <button
                            v-if="canRequestNextGame"
                            @click="startNextGame"
                            class="px-3 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                        >
                            Jogar próximo jogo do match
                        </button>
                    </div>
                </div>

                <button
                    @click="goBackToLobby"
                    class="mt-3 px-3 py-2 bg-blue-600 text-white rounded"
                >
                    Voltar ao Lobby
                </button>
            </div>

            <!-- Info geral durante o jogo -->
            <div class="mb-3 p-4 border rounded bg-gray-50 space-y-2">
                <div>
                    <strong>Trunfo:</strong>
                    <span v-if="gameState.trumpCard">
                        <img :src="cardImage(gameState.trumpCard)" class="h-16 inline-block" />
                    </span>
                </div>

                <div>
                    <strong>Fase:</strong>
                    {{ gameState.phase === 'draw' ? 'Compra (com stock)' : 'Final (sem stock) Tem de assistir se possivel' }}
                    <div><strong>Cartas no baralho:</strong>{{ stockLength }}</div>
                </div>

                <div>
                    <strong>É o teu turno?</strong>
                    <span :class="isMyTurn ? 'text-green-600' : 'text-red-600'">
                        {{ isMyTurn ? 'Sim' : 'Não' }}
                    </span>

                    <!-- contador -->
                    <span v-if="turnSecondsLeft !== null" class="ml-4 text-sm font-semibold">
                        Tempo: {{ turnSecondsLeft }}s
                    </span>
                </div>

                <!-- pontos -->
                <div class="text-sm mt-2">
                    <strong>Os teus pontos:</strong> {{ myPoints }}<br />
                    <strong>Pontos do adversário:</strong> {{ opponentPoints }}
                </div>

                <!-- marks do match -->
                <div class="text-sm mt-2">
                    <strong>Marks do match:</strong>
                    {{ myMarks }} - {{ opponentMarks }}
                    <span v-if="matchFinished"> (match terminado) </span>
                </div>
            </div>

            <!-- Mesa -->
            <div class="mb-4">
                <h3 class="font-semibold mb-1">Mesa:</h3>
                <div class="flex gap-4">
                    <div
                        v-for="(entry, index) in tableCards"
                        :key="index"
                        class="p-2 bg-gray-100 border rounded flex flex-col items-center"
                    >
                        <img :src="cardImage(entry.card)" class="h-24" />
                        <small class="text-xs mt-1"
                            >De: {{ playerNameBySocketId(entry.socketId) }}</small
                        >
                    </div>

                    <div v-if="tableCards.length === 0" class="text-gray-500">
                        (sem cartas na mesa)
                    </div>
                </div>
            </div>

            <!-- Mão -->
            <div>
                <h3 class="font-semibold mb-1">A tua mão:</h3>
                <div class="flex flex-wrap gap-2">
                    <button
                        v-for="card in myHand"
                        :key="card.id"
                        @click="playCard(card)"
                        :disabled="!isMyTurn || isFinished"
                        class="p-1 border rounded bg-white shadow hover:bg-gray-100 disabled:opacity-50"
                    >
                        <img :src="cardImage(card)" class="h-24 object-contain" />
                    </button>

                    <div v-if="myHand.length === 0" class="text-gray-500">(sem cartas)</div>
                </div>
            </div>
        </section>

        <section v-else>
            <p>A aguardar jogador...</p>
        </section>
    </div>
</template>

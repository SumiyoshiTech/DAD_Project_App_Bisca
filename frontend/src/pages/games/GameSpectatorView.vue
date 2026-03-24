<template>
    <div class="p-6 space-y-6">
        <div class="flex items-center justify-between">
            <h1 class="text-2xl font-bold">Espectador – Game {{ gameId }}</h1>

            <button
                class="px-3 py-2 bg-gray-200 rounded hover:bg-gray-300 text-sm"
                @click="goBackToLobby"
            >
                Voltar ao Lobby
            </button>
        </div>

        <!-- Jogadores -->
        <section>
            <h2 class="text-xl font-semibold mb-2">Jogadores:</h2>
            <ul class="list-disc list-inside">
                <li v-if="players.length === 0">Sem jogadores ainda.</li>

                <li v-for="p in playersWithInfo" :key="p.socketId">
                    UserID: {{ p.userId }} · Pontos: {{ p.points }}

                    <!-- Marks só para salas 1..6 (match) -->
                    <span v-if="showMarks && p.marks !== null">
                        · Marks: {{ p.marks }} / {{ matchTarget }}
                    </span>

                    <!-- vencedor do jogo atual -->
                    <span v-if="p.isGameWinner" class="text-green-600 font-semibold">
                        (Vencedor do jogo)
                    </span>

                    <!-- vencedor do match (apenas quando matchFinished = true) -->
                    <span
                        v-if="showMarks && matchFinished && p.isMatchWinner"
                        class="text-blue-600 font-semibold"
                    >
                        (Vencedor do match)
                    </span>
                </li>
            </ul>
        </section>

        <!-- Estado do jogo -->
        <section v-if="gameState">
            <!-- Resultado final -->
            <div
                v-if="isFinished"
                class="p-4 border rounded mb-4"
                :class="isDraw ? 'bg-gray-50 border-gray-400' : 'bg-green-50 border-green-400'"
            >
                <p class="font-semibold mb-1">
                    <span v-if="isDraw">Empate!</span>
                    <span v-else>Jogo terminado.</span>
                </p>

                <p class="text-sm">
                    Vencedor do jogo:
                    <span v-if="winnerSocketId">
                        {{ winnerSocketId }}
                    </span>
                    <span v-else> (sem vencedor) </span>
                </p>

                <!-- Info de MATCH só para salas 1..6 -->
                <p v-if="showMarks && matchFinished" class="mt-2 text-sm">
                    Match terminado. Vencedor do match:
                    <span v-if="matchWinnerSocketId">
                        {{ matchWinnerSocketId }}
                    </span>
                    <span v-else> (sem vencedor definido) </span>
                </p>
            </div>

            <!-- Info geral -->
            <div class="mb-3 p-4 border rounded bg-gray-50 space-y-2">
                <div>
                    <strong>Trunfo:</strong>
                    <span v-if="trumpCard">
                        <img :src="cardImage(trumpCard)" class="h-16 inline-block ml-2" />
                    </span>
                </div>

                <div><strong>Fase:</strong> {{ phaseLabel }}</div>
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
                        <small class="text-xs mt-1">
                            De: {{ entry.owner || entry.socketId }}
                        </small>
                    </div>

                    <div v-if="tableCards.length === 0" class="text-gray-500">
                        (sem cartas na mesa)
                    </div>
                </div>
            </div>
        </section>

        <section v-else>
            <p>A aguardar jogo / estado...</p>
        </section>
    </div>
</template>

<script setup>
import { inject, onMounted, onBeforeUnmount, ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()
const socket = inject('socket')

const gameId = route.params.id
const players = ref([])
const gameState = ref(null)

const SERVER_BASE_URL = inject('serverBaseURL')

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

const isMatchRoom = computed(() => {
    const id = Number(gameId)
    return id >= 1 && id <= 6
})

const tableCards = computed(() => gameState.value?.table || [])
const trumpCard = computed(() => gameState.value?.trumpCard)
const phaseLabel = computed(() => {
    const phase = gameState.value?.phase
    return phase === 'draw' ? 'Compra (com stock)' : 'Final (sem stock)'
})

const playerPoints = computed(() => gameState.value?.playerPoints || {})

const matchMarks = computed(() => gameState.value?.matchMarks || {})
const matchTarget = computed(() => gameState.value?.matchTarget ?? 4)
const matchFinished = computed(() => gameState.value?.matchFinished ?? false)
const matchWinnerSocketId = computed(() => gameState.value?.matchWinnerSocketId ?? null)

// só mostra marks se for sala 1..6
const showMarks = computed(() => isMatchRoom.value)

const isFinished = computed(() => gameState.value?.finished)
const winnerSocketId = computed(() => gameState.value?.winnerSocketId ?? null)
const isDraw = computed(() => gameState.value?.isDraw)

const playersWithInfo = computed(() => {
    if (!players.value || players.value.length === 0) return []

    return players.value.map((p) => {
        const sid = p.socketId
        return {
            socketId: sid,
            userId: p.userId ?? 'desconhecido',
            points: playerPoints.value[sid] ?? 0,
            marks: showMarks.value ? (matchMarks.value[sid] ?? 0) : null,
            isGameWinner: winnerSocketId.value === sid,
            isMatchWinner: showMarks.value && matchWinnerSocketId.value === sid,
        }
    })
})

function goBackToLobby() {
    router.push('/games/multiplayer')
}

const handleGamePlayers = (payload) => {
    if (String(payload.gameId) !== String(gameId)) return
    players.value = payload.players
}

const handleGameState = (payload) => {
    if (String(payload.gameId) !== String(gameId)) return
    gameState.value = payload.state
}

onMounted(() => {
    if (!socket) return

    // entrar como espectador nesta sala
    socket.emit('joinSpectator', { gameId })

    socket.on('game:players', handleGamePlayers)
    socket.on('game:state', handleGameState)
})

onBeforeUnmount(() => {
    if (!socket) return
    socket.emit('leaveGame', { gameId })
    socket.off('game:players', handleGamePlayers)
    socket.off('game:state', handleGameState)
})
</script>

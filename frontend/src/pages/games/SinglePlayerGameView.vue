<!-- src/pages/games/SinglePlayerGameView.vue -->
<script setup>
import { computed, onMounted, inject, watch } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useBiscaSingleplayerStore } from '@/stores/biscaSinglePlayer'

const router = useRouter()
const gameStore = useBiscaSingleplayerStore()

const {
    state,
    playerHand,
    botHand,
    tableCards,
    trumpCard,
    isPlayerTurn,
    isFinished,
    playerPoints,
    botPoints,
    isPlayerWinner,
    isDraw,
    gameType,
    turnSecondsLeft,

    // MATCH
    mode,
    playerMarks,
    botMarks,
    matchTarget,
    isMatchFinished,
    isMatchPlayerWinner,
    canRequestNextGame,

    illegalMoveMessage,
    stockLength,
} = storeToRefs(gameStore)

const { startGame, restartGame, playPlayerCard, nextGameInMatch } = gameStore

const SERVER_BASE_URL = inject('serverBaseURL')

// garante que existe jogo iniciado
onMounted(() => {
    if (!state.value) {
        startGame()
    }
})

// mapear carta -> imagem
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

const phaseLabel = computed(() => {
    const phase = state.value?.phase
    return phase === 'draw' ? 'Compra (com stock)' : 'Final (sem stock)'
})

const gameTypeLabel = computed(() => (gameType.value === '9' ? '9 cartas' : '3 cartas'))

const botHandCount = computed(() => botHand.value.length)

// a store valida se é o teu turno
const handlePlayCard = (card) => {
    if (isFinished.value) return
    playPlayerCard(card.id)
}

const goBackToLobby = () => {
    router.push({ name: 'singleplayer' })
}

// Recomeçar = novo jogo (mesmo tipo)
const restartSameType = () => {
    restartGame()
}

watch(
    () => state.value?.turn,
    (turn) => {
        if (!state.value) return
        if (state.value.finished) return

        // Se for o turno do bot e a mesa estiver vazia,
        // ele está a começar a vaza
        if (turn === 'bot' && state.value.table.length === 0) {
            gameStore.botLeadPlay?.()
        }
    },
    { immediate: true },
)
</script>

<template>
    <div class="p-6 space-y-6">
        <div class="flex items-center justify-between">
            <h1 class="text-2xl font-bold">
                Bisca – Singleplayer ({{ gameTypeLabel
                }}<span v-if="mode === 'match'"> · Match</span>)
            </h1>

            <div class="space-x-2">
                <button
                    class="px-3 py-2 bg-gray-200 rounded hover:bg-gray-300 text-sm"
                    @click="goBackToLobby"
                >
                    Voltar ao Lobby
                </button>
                <button
                    class="px-3 py-2 bg-green-600 text-white rounded hover:bg-green-700 text-sm"
                    @click="restartSameType"
                >
                    Recomeçar jogo
                </button>
            </div>
        </div>

        <section v-if="state" class="space-y-4">
            <!-- Resultado final do JOGO -->
            <div
                v-if="isFinished"
                class="p-4 border rounded mb-4"
                :class="
                    isDraw
                        ? 'bg-gray-50 border-gray-400'
                        : isPlayerWinner
                          ? 'bg-green-50 border-green-400'
                          : 'bg-red-50 border-red-400'
                "
            >
                <p class="font-semibold mb-1">
                    <span v-if="isDraw">Empate!</span>
                    <span v-else-if="isPlayerWinner">Ganhaste este jogo!</span>
                    <span v-else>Perdeste este jogo.</span>
                </p>

                <p class="text-sm">
                    Os teus pontos: {{ playerPoints }}<br />
                    Pontos do bot: {{ botPoints }}
                </p>

                <!-- MARKS DO MATCH (aparece no fim do jogo) -->
                <p v-if="mode === 'match'" class="text-sm mt-2">
                    <strong>Marks do match:</strong>
                    {{ playerMarks }} - {{ botMarks }} (até {{ matchTarget }})
                    <span v-if="isMatchFinished">
                        ·
                        <span v-if="isMatchPlayerWinner">Ganhaste o match!</span>
                        <span v-else>Perdeste o match.</span>
                    </span>
                </p>

                <button
                    v-if="mode === 'match' && canRequestNextGame"
                    @click="nextGameInMatch"
                    class="mt-3 px-3 py-2 bg-green-600 text-white rounded hover:bg-green-700 text-sm"
                >
                    Próximo jogo do match
                </button>
            </div>

            <!-- Info topo durante o jogo -->
            <div class="p-4 border rounded bg-gray-50 space-y-2">
                <div>
                    <strong>Trunfo:</strong>
                    <span v-if="trumpCard">
                        <img :src="cardImage(trumpCard)" class="h-16 inline-block ml-2" />
                    </span>
                </div>

                <div><strong>Fase:</strong> {{ phaseLabel }}</div>

                <div><strong>Cartas no baralho:</strong>{{ stockLength }}</div>

                <div>
                    <strong>É o teu turno?</strong>
                    <span :class="isPlayerTurn ? 'text-green-600' : 'text-red-600'">
                        {{ isPlayerTurn ? 'Sim' : 'Não' }}
                    </span>

                    <!-- TIMER -->
                    <span
                        v-if="isPlayerTurn && turnSecondsLeft !== null"
                        class="ml-4 text-sm font-semibold text-blue-700"
                    >
                        Tempo: {{ turnSecondsLeft }}s
                    </span>
                </div>

                <div class="text-sm text-gray-700 mt-2">
                    <strong>Os teus pontos:</strong> {{ playerPoints }}<br />
                    <strong>Pontos do bot:</strong> {{ botPoints }}
                </div>

                <!-- MARKS DO MATCH (também durante o jogo) -->
                <div v-if="mode === 'match'" class="text-sm text-gray-700 mt-1">
                    <strong>Marks do match:</strong>
                    {{ playerMarks }} - {{ botMarks }} (até {{ matchTarget }})
                </div>
            </div>

            <!-- Mão do bot (só número) -->
            <div class="p-3 border rounded bg-slate-50">
                <h2 class="font-semibold mb-1">Bot</h2>
                <p class="text-sm text-gray-700">Cartas na mão: {{ botHandCount }}</p>
            </div>

            <!-- Mesa -->
            <div>
                <h3 class="font-semibold mb-1">Mesa:</h3>
                <div class="flex gap-4">
                    <div
                        v-for="(entry, index) in tableCards"
                        :key="index"
                        class="p-2 bg-gray-100 border rounded flex flex-col items-center"
                    >
                        <img :src="cardImage(entry.card)" class="h-24" />
                        <small class="text-xs mt-1">
                            {{ entry.owner === 'player' ? 'Tu' : 'Bot' }}
                        </small>
                    </div>

                    <div v-if="tableCards.length === 0" class="text-gray-500">
                        (sem cartas na mesa)
                    </div>
                </div>
            </div>

            <!-- A tua mão -->
            <div
                v-if="illegalMoveMessage"
                class="p-2 mb-2 border border-red-400 bg-red-50 text-red-800 rounded text-sm"
            >
                {{ illegalMoveMessage }}
            </div>
            <div>
                <h3 class="font-semibold mb-1">A tua mão:</h3>
                <div class="flex flex-wrap gap-2">
                    <button
                        v-for="card in playerHand"
                        :key="card.id"
                        @click="handlePlayCard(card)"
                        :disabled="isFinished"
                        class="p-1 border rounded bg-white shadow hover:bg-gray-100 disabled:opacity-50"
                    >
                        <img :src="cardImage(card)" class="h-24 object-contain" />
                    </button>

                    <div v-if="playerHand.length === 0" class="text-gray-500">(sem cartas)</div>
                </div>
            </div>
        </section>

        <section v-else>
            <p>A iniciar o jogo...</p>
        </section>
    </div>
</template>

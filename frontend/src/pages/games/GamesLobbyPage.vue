<script setup>
import { inject, onMounted, onBeforeUnmount, ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import axios from 'axios'

const socket = inject('socket')
const router = useRouter()
const authStore = useAuthStore()

const API_BASE_URL = inject('apiBaseURL')

// Salas MATCH – ids 1..6
const ROOMS_MATCH = [
    { id: 1, name: 'Sala 1', description: 'Bisca – 3 cartas', type: '3' },
    { id: 2, name: 'Sala 2', description: 'Bisca – 3 cartas', type: '3' },
    { id: 3, name: 'Sala 3', description: 'Bisca – 3 cartas', type: '3' },
    { id: 4, name: 'Sala 4', description: 'Bisca – 9 cartas', type: '9' },
    { id: 5, name: 'Sala 5', description: 'Bisca – 9 cartas', type: '9' },
    { id: 6, name: 'Sala 6', description: 'Bisca – 9 cartas', type: '9' },
]

// Salas SOLO – ids 7..12
const ROOMS_SOLO = [
    { id: 7, name: 'Sala 7', description: 'Bisca – 3 cartas', type: '3' },
    { id: 8, name: 'Sala 8', description: 'Bisca – 3 cartas', type: '3' },
    { id: 9, name: 'Sala 9', description: 'Bisca – 3 cartas', type: '3' },
    { id: 10, name: 'Sala 10', description: 'Bisca – 9 cartas', type: '9' },
    { id: 11, name: 'Sala 11', description: 'Bisca – 9 cartas', type: '9' },
    { id: 12, name: 'Sala 12', description: 'Bisca – 9 cartas', type: '9' },
]

// gameId (sala) -> nº de jogadores ligados via WebSocket
const playersCountByRoom = ref({})

// estatísticas do utilizador
const totalMatchesPlayed = ref(0)
const totalGamesWon = ref(0)

// Rooms MATCH com contador
const lobbyMatchRooms = computed(() =>
    ROOMS_MATCH.map((room) => {
        const key = String(room.id)
        const count = playersCountByRoom.value[key] ?? 0
        return {
            ...room,
            count,
            isFull: count >= 2,
        }
    }),
)

// Rooms SOLO com contador
const lobbySoloRooms = computed(() =>
    ROOMS_SOLO.map((room) => {
        const key = String(room.id)
        const count = playersCountByRoom.value[key] ?? 0
        return {
            ...room,
            count,
            isFull: count >= 2,
        }
    }),
)

// Entrar numa sala para jogar MATCH (com marks, vários jogos)
const joinRoomMatch = (room) => {
    if (room.isFull) return
    router.push({ name: 'game', params: { id: room.id } })
}

// Entrar numa sala para jogar apenas um JOGO SOLO (sem match)
const joinRoomSolo = (room) => {
    if (room.isFull) return
    router.push({ name: 'game-solo', params: { id: room.id } })
}

// 👉 Entrar como ESPECTADOR (MATCH ou SOLO)
const spectateRoom = (room) => {
    router.push({ name: 'game-spectate', params: { id: room.id } })
}

// --------- carregar estatísticas da BD ---------
const loadStats = async () => {
    const userId = authStore.currentUser?.id
    if (!userId) return

    try {
        /*
        const [gamesRes, matchesRes] = await Promise.all([
            fetch(`${API_BASE_URL}/games`),
            fetch(`${API_BASE_URL}/matches`),
        ])
			*/

        const data = await axios.get(`${API_BASE_URL}/gamesRes`)

        totalGamesWon.value = data.data.totalOfGamesWon ?? 0
        totalMatchesPlayed.value = data.data.totalOfMatches ?? 0

        /*
        const games = await gamesRes.json()
        const matches = await matchesRes.json()

        // total matches onde o user participou
        totalMatchesPlayed.value = matches.filter(
            (m) => m.player1_user_id === userId || m.player2_user_id === userId,
        ).length

        // total partidas/jogos ganhos
        totalGamesWon.value = games.filter((g) => g.winner_user_id === userId).length
	*/
    } catch (err) {
        console.error('Erro a carregar estatísticas:', err)
    }
}

onMounted(async () => {
    // carrega estatísticas da BD
    await loadStats()

    if (socket) {
        // Snapshot inicial com os contadores de todas as salas
        socket.on('lobby:snapshot', (snapshot) => {
            const normalized = {}
            for (const [gameId, count] of Object.entries(snapshot)) {
                normalized[String(gameId)] = count
            }
            playersCountByRoom.value = normalized
            // console.log('[Lobby] snapshot recebida:', normalized)
        })

        // Atualizações ao vivo (join/leave)
        socket.on('lobby:players', ({ gameId, count }) => {
            const key = String(gameId)
            playersCountByRoom.value = {
                ...playersCountByRoom.value,
                [key]: count,
            }
            // console.log('[Lobby] sala', key, 'tem', count, 'jogadores')
        })
    }
})

onBeforeUnmount(() => {
    if (socket) {
        socket.off('lobby:snapshot')
        socket.off('lobby:players')
    }
})
</script>

<template>
    <div class="p-6 space-y-8">
        <!-- Header + stats -->
        <header class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
                <h1 class="text-2xl font-bold">Lobby de Jogos</h1>
                <p class="text-gray-700 mt-1">
                    Olá,
                    <span class="font-semibold">
                        {{ authStore.currentUser?.name ?? 'Jogador' }}
                    </span>
                    !
                </p>
            </div>

            <!-- Pequeno painel de estatísticas -->
            <div class="grid grid-cols-2 gap-3 md:min-w-[260px]">
                <div class="rounded-lg border bg-white px-4 py-2 text-center shadow-sm">
                    <p class="text-xs text-gray-500 uppercase tracking-wide">Total Matches</p>
                    <p class="text-xl font-bold">
                        {{ totalMatchesPlayed }}
                    </p>
                </div>
                <div class="rounded-lg border bg-white px-4 py-2 text-center shadow-sm">
                    <p class="text-xs text-gray-500 uppercase tracking-wide">Partidas Ganhas</p>
                    <p class="text-xl font-bold">
                        {{ totalGamesWon }}
                    </p>
                </div>
            </div>
        </header>

        <!-- Conteúdo: MATCHES + SOLO lado a lado -->
        <div class="grid gap-8 lg:grid-cols-2">
            <!-- SECÇÃO: SALAS JOGO MATCHES -->
            <section class="space-y-3">
                <div class="flex items-center justify-between gap-2">
                    <div>
                        <h2 class="text-xl font-semibold">Salas Jogo Matches</h2>
                        <p class="text-sm text-gray-600">
                            Entra numa sala para jogar um match (série de jogos) com marks até 4.
                        </p>
                    </div>
                </div>

                <ul class="space-y-2">
                    <li
                        v-for="room in lobbyMatchRooms"
                        :key="room.id"
                        class="flex items-center justify-between rounded-lg border bg-gray-50 p-3 shadow-sm"
                    >
                        <div>
                            <div class="font-semibold">
                                {{ room.name }} — Tipo: {{ room.type }} cartas
                            </div>
                            <div class="text-xs text-gray-600">
                                {{ room.description }} · Modo MATCH
                            </div>
                            <div class="mt-1 text-xs">
                                Jogadores na sala:
                                <span
                                    :class="
                                        room.isFull ? 'text-red-600 font-semibold' : 'text-gray-800'
                                    "
                                >
                                    {{ room.count }}/2
                                    <span v-if="room.isFull"> (Cheia)</span>
                                </span>
                            </div>
                        </div>

                        <div class="flex flex-col items-end gap-2">
                            <!-- Botão para jogar -->
                            <button
                                class="px-3 py-1 rounded text-white text-sm font-medium disabled:opacity-50"
                                :class="
                                    room.isFull
                                        ? 'bg-gray-400 cursor-not-allowed'
                                        : 'bg-green-600 hover:bg-green-700'
                                "
                                :disabled="room.isFull"
                                @click="joinRoomMatch(room)"
                            >
                                <span v-if="room.isFull">Cheia</span>
                                <span v-else>Entrar (Match)</span>
                            </button>

                            <!-- Botão de ESPECTADOR -->
                            <button
                                class="w-7 h-7 flex items-center justify-center rounded-full border border-blue-400 text-blue-500 text-xs hover:bg-blue-50"
                                @click="spectateRoom(room)"
                            >
                                Espectador
                            </button>
                        </div>
                    </li>
                </ul>
            </section>

            <!-- SECÇÃO: SALAS JOGO SOLO (sem match) -->
            <section class="space-y-3">
                <div>
                    <h2 class="text-xl font-semibold">Salas Jogos Solo</h2>
                    <p class="text-sm text-gray-600">
                        Joga apenas um jogo isolado (sem match, sem marks) contra outro jogador
                        real.
                    </p>
                </div>

                <ul class="space-y-2">
                    <li
                        v-for="room in lobbySoloRooms"
                        :key="'solo-' + room.id"
                        class="flex items-center justify-between rounded-lg border bg-gray-50 p-3 shadow-sm"
                    >
                        <div>
                            <div class="font-semibold">
                                {{ room.name }} — Tipo: {{ room.type }} cartas
                            </div>
                            <div class="text-xs text-gray-600">
                                {{ room.description }} · Jogo único (sem match)
                            </div>
                            <div class="mt-1 text-xs">
                                Jogadores na sala:
                                <span
                                    :class="
                                        room.isFull ? 'text-red-600 font-semibold' : 'text-gray-800'
                                    "
                                >
                                    {{ room.count }}/2
                                    <span v-if="room.isFull"> (Cheia)</span>
                                </span>
                            </div>
                        </div>

                        <div class="flex flex-col items-end gap-2">
                            <!-- Botão para jogar SOLO -->
                            <button
                                class="px-3 py-1 rounded text-white text-sm font-medium disabled:opacity-50"
                                :class="
                                    room.isFull
                                        ? 'bg-gray-400 cursor-not-allowed'
                                        : 'bg-blue-600 hover:bg-blue-700'
                                "
                                :disabled="room.isFull"
                                @click="joinRoomSolo(room)"
                            >
                                <span v-if="room.isFull">Cheia</span>
                                <span v-else>Entrar (Solo)</span>
                            </button>

                            <!-- Botão de ESPECTADOR (também pode ver solo) -->
                            <button
                                class="w-7 h-7 flex items-center justify-center rounded-full border border-blue-400 text-blue-500 text-xs hover:bg-blue-50"
                                @click="spectateRoom(room)"
                            >
                                Espectador
                            </button>
                        </div>
                    </li>
                </ul>
            </section>
        </div>
    </div>
</template>

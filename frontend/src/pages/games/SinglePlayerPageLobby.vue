<!-- src/pages/games/SinglePlayerPageLobby.vue -->
<script setup>
import { useRouter } from 'vue-router'
import { useBiscaSingleplayerStore } from '@/stores/biscaSinglePlayer'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const authStore = useAuthStore()
const gameStore = useBiscaSingleplayerStore()

const startSingleGame = (type) => {
    gameStore.setGameType(type) // '3' ou '9'
    gameStore.setMode('game') // jogo único
    gameStore.resetMatch() // garante que não há marks pendentes
    gameStore.startGame()
    router.push({ name: 'singleplayer-game' })
}

const startMatch = (type) => {
    gameStore.setGameType(type) // '3' ou '9'
    gameStore.setMode('match') // modo match
    gameStore.resetMatch() // começa match novo
    gameStore.startGame()
    router.push({ name: 'singleplayer-game' })
}
</script>

<template>
    <div class="p-6 space-y-6">
        <h1 class="text-2xl font-bold">Bisca – Modo Singleplayer</h1>

        <p class="text-gray-700">
            Olá,
            <span class="font-semibold">
                {{ authStore.currentUser?.name ?? 'Jogador' }}
            </span>
            !
        </p>

        <section class="grid gap-4 md:grid-cols-2">
            <!-- Bisca 3 cartas -->
            <div class="border rounded-lg p-4 bg-gray-50 flex flex-col justify-between">
                <div class="space-y-1">
                    <h2 class="text-xl font-semibold">Bisca (3 cartas)</h2>
                    <p class="text-sm text-gray-600">Mão rápida, 3 cartas na mão.</p>
                </div>

                <div class="mt-4 flex flex-col gap-2">
                    <button
                        class="px-4 py-2 bg-blue-600 text-white rounded hover:bg-green-700 text-sm"
                        @click="startSingleGame('3')"
                    >
                        Jogo único
                    </button>

                    <button
                        class="px-4 py-2 bg-green-600 text-white rounded hover:bg-blue-700 text-sm"
                        @click="startMatch('3')"
                    >
                        Match (até 4 marks)
                    </button>
                </div>
            </div>

            <!-- Bisca 9 cartas -->
            <div class="border rounded-lg p-4 bg-gray-50 flex flex-col justify-between">
                <div class="space-y-1">
                    <h2 class="text-xl font-semibold">Bisca (9 cartas)</h2>
                    <p class="text-sm text-gray-600">Jogo mais longo, 9 cartas na mão.</p>
                </div>

                <div class="mt-4 flex flex-col gap-2">
                    <button
                        class="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 text-sm"
                        @click="startSingleGame('9')"
                    >
                        Jogo único
                    </button>

                    <button
                        class="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm"
                        @click="startMatch('9')"
                    >
                        Match (até 4 marks)
                    </button>
                </div>
            </div>
        </section>
    </div>
</template>

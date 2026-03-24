<template>
    <div>
        <h1>Game #{{ route.params.id }}</h1>

        <div v-if="loading">Carregando...</div>

        <div v-else-if="game">
            <p><strong>Tipo:</strong> {{ game.type === '3' ? 'Bisca 3' : 'Bisca 9' }}</p>
            <p><strong>Status:</strong> {{ game.status }}</p>
            <p><strong>Jogador 1:</strong>{{ game.player1?.name || '-' }}</p>
            <p><strong>Jogador 2:</strong>{{ game.player2?.name || '-' }}</p>
            <p><strong>Vencedor:</strong> {{ game.winner?.name || '-' }}</p>
            <p><strong>Perdedor:</strong> {{ game.loser?.name || '-' }}</p>
            <p><strong>Duração:</strong> {{ game.total_time }}s</p>
            <p><strong>Pontos do Jogador 1:</strong>{{ game.player1_points }}</p>
            <p><strong>Pontos do Jogador 2:</strong>{{ game.player2_points }}</p>
            <p><strong>Total de pontos:</strong>{{ game.player1_points + game.player2_points }}</p>
        </div>

        <div v-else>Jogo não encontrado</div>
    </div>
</template>
<script setup>
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useAPIStore } from '@/stores/api'
import axios from 'axios'

const apiStore = useAPIStore()
const route = useRoute()
const game = ref(null)
const loading = ref(true)

const fetchGame = async () => {
    try {
        const { data } = await apiStore.getGame(route.params.id)
        game.value = data
    } catch (err) {
        console.error(err)
    } finally {
        loading.value = false
    }
}

onMounted(fetchGame)
</script>

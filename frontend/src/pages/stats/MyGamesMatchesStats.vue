<template>
    <h1>Estatiticas gerais do jogador</h1>
    <div class="stats-grid">
        <div class="stat-card">
            <p class="stat-label">Total de Jogos</p>
            <p class="stat-value">{{ totalGames }}</p>
        </div>
        <div class="stat-card">
            <p class="stat-label">Jogos Ganhos</p>
            <p class="stat-value">{{ totalGamesWon }}</p>
        </div>
        <div class="stat-card">
            <p class="stat-label">Jogos Perdidos</p>
            <p class="stat-value">{{ totalOfGamesLost }}</p>
        </div>
        <div class="stat-card">
            <p class="stat-label">Total de Matches</p>
            <p class="stat-value">{{ totalMatchesPlayed }}</p>
        </div>
        <div class="stat-card">
            <p class="stat-label">Matches Ganhos</p>
            <p class="stat-value">{{ totalOfMatchesWon }}</p>
        </div>
        <div class="stat-card">
            <p class="stat-label">Matches Perdidos</p>
            <p class="stat-value">{{ totalOfMatchesLost }}</p>
        </div>
    </div>
    <h1>Estatísticas de meus jogos por mês</h1>
    <div>
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead> Mês </TableHead>
                    <TableHead> Total de jogos </TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                <TableRow v-for="(value, index) in totalsGames" :key="index">
                    <TableCell>{{ monthNames[index] }}</TableCell>
                    <TableCell>
                        {{ value }}
                    </TableCell>
                </TableRow>
            </TableBody>
        </Table>
    </div>
    <div>
        <canvas ref="chartCanvasGames" style="max-width: 900px"></canvas>
        <div v-if="loading">Carregando...</div>
        <div v-if="error">Erro ao carregar dados.</div>
    </div>
    <h1>Estatísticas de meus matches por mês</h1>
    <div>
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead> Mês </TableHead>
                    <TableHead> Total de matches </TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                <TableRow v-for="(value, index) in totalsMatches" :key="index">
                    <TableCell>{{ monthNames[index] }}</TableCell>
                    <TableCell>
                        {{ value }}
                    </TableCell>
                </TableRow>
            </TableBody>
        </Table>
    </div>
    <div>
        <canvas ref="chartCanvasMatches" style="max-width: 900px"></canvas>
        <div v-if="loading">Carregando...</div>
        <div v-if="error">Erro ao carregar dados.</div>
    </div>
</template>
<script setup>
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import { ref, onMounted, onUnmounted, inject } from 'vue'
import Chart from 'chart.js/auto'
import { useAPIStore } from '@/stores/api'
import { useAuthStore } from '@/stores/auth'
import axios from 'axios'

const apiStore = useAPIStore()
const authStore = useAuthStore()
const API_BASE_URL = inject('apiBaseURL')
const totalGamesWon = ref(0)
const totalGames = ref(0)
const totalOfGamesLost = ref(0)
const totalOfMatchesLost = ref(0)
const totalOfMatchesWon = ref(0)
const totalMatchesPlayed = ref(0)

const loading = ref(true)
const error = ref(false)
const chartCanvasGames = ref(null)
const chartCanvasMatches = ref(null)
let chartInstanceGames = null
let chartInstanceMatches = null

const monthNames = [
    'Janeiro',
    'Fevereiro',
    'Março',
    'Abril',
    'Maio',
    'Junho',
    'Julho',
    'Agosto',
    'Setembro',
    'Outubro',
    'Novembro',
    'Dezembro',
]

const totalsGames = ref(Array(12).fill(0))
const totalsMatches = ref(Array(12).fill(0))

const fetchData = async () => {
    loading.value = true
    error.value = false
    try {
        const res = await apiStore.getMyGames()
        const dataGames = res.data?.gameByMonth || []
        const dataMatches = res.data?.matchesByMonth || []

        const tmpG = Array(12).fill(0)
        dataGames.forEach((item) => {
            const m = Number(item.month)
            if (!isNaN(m) && m >= 1 && m <= 12) tmpG[m - 1] = Number(item.total)
        })
        totalsGames.value = tmpG

        const tmpM = Array(12).fill(0)
        dataMatches.forEach((item) => {
            const m = Number(item.month)
            if (!isNaN(m) && m >= 1 && m <= 12) tmpM[m - 1] = Number(item.total)
        })
        totalsMatches.value = tmpM

        const labels = monthNames

        if (chartInstanceGames) chartInstanceGames.destroy()
        chartInstanceGames = new Chart(chartCanvasGames.value.getContext('2d'), {
            type: 'bar',
            data: {
                labels,
                datasets: [
                    {
                        label: 'Games',
                        data: totalsGames.value,
                        backgroundColor: 'rgba(80, 200, 120, 0.6)',
                    },
                ],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: { beginAtZero: true },
                },
            },
        })

        if (chartInstanceMatches) chartInstanceMatches.destroy()
        chartInstanceMatches = new Chart(chartCanvasMatches.value.getContext('2d'), {
            type: 'bar',
            data: {
                labels,
                datasets: [
                    {
                        label: 'Matches',
                        data: totalsMatches.value,
                        backgroundColor: 'rgba(187,0,0, 0.6)',
                    },
                ],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: { beginAtZero: true },
                },
            },
        })
    } catch (e) {
        console.error(e)
        error.value = true
    } finally {
        loading.value = false
    }
}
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
        totalGames.value = data.data.totalOfGames ?? 0
        totalOfGamesLost.value = data.data.totalOfGamesLost ?? 0
        totalOfMatchesLost.value = data.data.totalOfMatchesLost ?? 0
        totalOfMatchesWon.value = data.data.totalOfMatchesWon
        totalMatchesPlayed.value = data.data.totalOfMatches ?? 0
    } catch (err) {
        console.error('Erro a carregar estatísticas:', err)
    }
}

onMounted(async () => {
    await loadStats()
    await fetchData()
})

onUnmounted(() => {
    if (chartInstanceMatches) chartInstanceMatches.destroy()
    if (chartInstanceGames) chartInstanceGames.destroy()
})
</script>

<style scoped>
.stats-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 20px;
    margin: 20px 0;
}

.stat-card {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    padding: 20px;
    border-radius: 8px;
    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
    text-align: center;
}

.stat-label {
    margin: 0 0 10px 0;
    font-size: 14px;
    opacity: 0.9;
    font-weight: 500;
}

.stat-value {
    margin: 0;
    font-size: 32px;
    font-weight: bold;
}
</style>

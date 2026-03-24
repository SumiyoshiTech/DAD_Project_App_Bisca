<template>
    <h1>Estatísticas de jogos por mês</h1>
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
    <h1>Estatísticas de matches por mês</h1>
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
import { useStatsStore } from '@/stores/stats'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import { ref, onMounted, onUnmounted } from 'vue'
import Chart from 'chart.js/auto'

const statsStore = useStatsStore()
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
        const res = await statsStore.gamesMatchesStats()
        const dataGames = res.data?.monthlyGames || []
        const dataMatches = res.data?.monthlyMatches || []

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
                        backgroundColor: 'rgba(54, 162, 235, 0.6)',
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

onMounted(() => {
    fetchData()
})

onUnmounted(() => {
    if (chartInstanceMatches) chartInstanceMatches.destroy()
    if (chartInstanceGames) chartInstanceGames.destroy()
})
</script>

<template>
    <h1>Estatísticas de purchases por mês</h1>
    <div>
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead> Mês </TableHead>
                    <TableHead> Total de euros em purchases </TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                <TableRow v-for="(value, index) in totals" :key="index">
                    <TableCell>{{ monthNames[index] }}</TableCell>
                    <TableCell>
                        {{ value }}
                    </TableCell>
                </TableRow>
            </TableBody>
        </Table>
    </div>
    <div>
        <canvas ref="chartCanvas" style="max-width: 900px"></canvas>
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
const chartCanvas = ref(null)
let chartInstance = null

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

const totals = ref(Array(12).fill(0))

const fetchData = async () => {
    loading.value = true
    error.value = false
    try {
        const res = await statsStore.purchasesStats()
        const data = res.data?.monthlyPurchases || []

        const tmp = Array(12).fill(0)
        data.forEach((item) => {
            const m = Number(item.month)
            if (!isNaN(m) && m >= 1 && m <= 12) tmp[m - 1] = Number(item.total)
        })
        totals.value = tmp

        const labels = monthNames

        if (chartInstance) chartInstance.destroy()
        chartInstance = new Chart(chartCanvas.value.getContext('2d'), {
            type: 'bar',
            data: {
                labels,
                datasets: [
                    {
                        label: 'Compras (€)',
                        data: totals.value,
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
    if (chartInstance) chartInstance.destroy()
})
</script>

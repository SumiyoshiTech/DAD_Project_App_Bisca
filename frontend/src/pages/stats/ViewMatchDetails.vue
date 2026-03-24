<template>
    <div>
        <h1>match #{{ route.params.id }}</h1>

        <div v-if="loading">Carregando...</div>

        <div v-else-if="match">
            <p><strong>Tipo:</strong> {{ match.type === '3' ? 'Bisca 3' : 'Bisca 9' }}</p>
            <p><strong>Status:</strong> {{ match.status }}</p>
            <p><strong>Jogador 1:</strong>{{ match.player1?.name || '-' }}</p>
            <p><strong>Jogador 2:</strong>{{ match.player2?.name || '-' }}</p>
            <p><strong>Vencedor:</strong> {{ match.winner?.name || '-' }}</p>
            <p><strong>Perdedor:</strong> {{ match.loser?.name || '-' }}</p>
            <p><strong>Duração:</strong> {{ match.total_time }}s</p>
            <p><strong>Pontos do Jogador 1:</strong>{{ match.player1_points }}</p>
            <p><strong>Pontos do Jogador 2:</strong>{{ match.player2_points }}</p>
            <p>
                <strong>Total de pontos:</strong>{{ match.player1_points + match.player2_points }}
            </p>
            <h6>Detalhes do jogos do match</h6>
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>ID do jogo</TableHead>
                        <TableHead>Created By</TableHead>
                        <TableHead>Winner</TableHead>
                        <TableHead>
                            <div
                                class="flex items-center gap-2 cursor-pointer"
                                @click="toggleSort('total_time')"
                            >
                                Total Time
                                <ArrowUpDown class="h-4 w-4" />
                            </div>
                        </TableHead>
                        <TableHead>
                            <div
                                class="flex items-center gap-2 cursor-pointer"
                                @click="toggleSort('created_at')"
                            >
                                Began At
                                <ArrowUpDown class="h-4 w-4" />
                            </div>
                        </TableHead>
                        <TableHead> Show details </TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    <TableRow v-for="game in games" :key="game.id">
                        <TableCell>{{ game.id }}</TableCell>
                        <TableCell>{{ game.created_by?.name }}</TableCell>
                        <TableCell>{{ game.winner?.name || '-' }}</TableCell>
                        <TableCell>{{ game.total_time ? `${game.total_time}s` : '-' }}</TableCell>
                        <TableCell>{{ formatDate(game.began_at) }}</TableCell>
                        <TableCell
                            ><RouterLink :to="{ name: 'game-view', params: { id: game.id } }"
                                >Show game details</RouterLink
                            ></TableCell
                        >
                    </TableRow>
                </TableBody>
            </Table>
        </div>

        <div v-else>Jogo não encontrado</div>
    </div>
</template>
<script setup>
import { onMounted, ref } from 'vue'
import { format } from 'date-fns'
import { useRoute } from 'vue-router'
import { useAPIStore } from '@/stores/api'
import { ArrowUpDown, Loader2 } from 'lucide-vue-next'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import axios from 'axios'

const apiStore = useAPIStore()
const route = useRoute()
const match = ref(null)
const loading = ref(true)
const games = ref(null)

const fetchData = async (resetPagination = false) => {
    try {
        apiStore.gameQueryParameters.filters = {
            match_id: route.params.id,
        }
        const response = await apiStore.getGames(resetPagination)
        const { data } = await apiStore.getMatch(route.params.id)
        match.value = data
        games.value = response.data.data
    } catch (err) {
        console.error(err)
    } finally {
        loading.value = false
    }
}

const formatDate = (date) => {
    if (!date) return ''
    return format(new Date(date), 'PPp')
}

onMounted(fetchData)
</script>

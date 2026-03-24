<script setup>
import { ref, onMounted } from 'vue'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { format } from 'date-fns'

import { useAPIStore } from '@/stores/api'

const apiStore = useAPIStore()

const highScores = ref([])
const highScoresGames = ref([])

onMounted(async (resetPagination = false) => {
    const response = await apiStore.getLeaderBoard(resetPagination)

    // console.log(response.data)
    highScores.value = response.data.usersByWin.data.map((item) => ({
        total_wins: item.total_wins,
        username: item.user_name,
        last_date: formatDate(item.last_game),
    }))

    highScoresGames.value = response.data.usersByGamesWon.data.map((item) => ({
        total_wins: item.total_wins,
        username: item.user_name,
        total_capotes: item.wins_capote,
        total_bandeira: item.wins_bandeira,
        last_date: formatDate(item.last_game),
    }))
})

const formatDate = (date) => {
    if (!date) return ''
    return format(new Date(date), 'PPp')
}
</script>

<template>
    <div class="space-y-2">
        <label class="text-sm font-medium">High Scores (local)</label>
        <div class="rounded-lg border bg-card text-card-foreground shadow-sm">
            <h1>Highscore de Matches</h1>
            <div class="max-h-128 overflow-y-auto">
                <div
                    v-if="highScores.length === 0"
                    class="p-6 text-center text-sm text-muted-foreground"
                >
                    No high scores yet. Be the first!
                </div>
                <div v-else class="divide-y">
                    <div
                        v-for="(score, index) in highScores"
                        :key="index"
                        class="flex items-center justify-between p-3 hover:bg-muted/50 transition-colors"
                    >
                        <div class="flex items-center gap-3">
                            <div
                                class="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold"
                                :class="{
                                    'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300':
                                        index === 0,
                                    'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300':
                                        index === 1,
                                    'bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300':
                                        index === 2,
                                    'bg-muted text-muted-foreground': index > 2,
                                }"
                            >
                                {{ index + 1 }}
                            </div>
                            <div>
                                <div class="font-medium text-sm">
                                    {{ score.total_wins }} Wins -- {{ score.username }}
                                </div>
                                <div class="text-xs text-muted-foreground">
                                    Data do seu último jogo: {{ score.last_date }} /s
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <h1>Highscore de Games</h1>
            <div class="max-h-128 overflow-y-auto">
                <div
                    v-if="highScoresGames.length === 0"
                    class="p-6 text-center text-sm text-muted-foreground"
                >
                    No high scores yet. Be the first!
                </div>
                <div v-else class="divide-y">
                    <div
                        v-for="(score, index) in highScoresGames"
                        :key="index"
                        class="flex items-center justify-between p-3 hover:bg-muted/50 transition-colors"
                    >
                        <div class="flex items-center gap-3">
                            <div
                                class="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold"
                                :class="{
                                    'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300':
                                        index === 0,
                                    'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300':
                                        index === 1,
                                    'bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300':
                                        index === 2,
                                    'bg-muted text-muted-foreground': index > 2,
                                }"
                            >
                                {{ index + 1 }}
                            </div>
                            <div>
                                <div class="font-medium text-sm">
                                    {{ score.total_wins }} Wins -- {{ score.username }}
                                </div>
                                <div class="text-xs text-muted-foreground">
                                    Data do seu último jogo: {{ score.last_date }}
                                </div>
                                <div class="text-xs text-muted-foreground">
                                    Total of capote wins: {{ score.total_capotes }}
                                </div>
                                <div class="text-xs text-muted-foreground">
                                    Total of bandeira wins: {{ score.total_bandeira }}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

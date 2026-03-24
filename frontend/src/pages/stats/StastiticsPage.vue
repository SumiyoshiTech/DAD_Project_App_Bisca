<template>
    <div class="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 py-12 px-4 sm:px-6 lg:px-8">
        <div class="max-w-4xl mx-auto">
            <div v-if="loading" class="flex items-center justify-center py-20">
                <div class="text-center">
                    <div class="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-slate-900 mb-4"></div>
                    <p class="text-slate-600 text-lg">Carregando dados...</p>
                </div>
            </div>

            <div v-else-if="error" class="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
                <svg class="mx-auto h-12 w-12 text-red-500 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <h3 class="text-lg font-semibold text-red-800 mb-1">Erro ao carregar dados</h3>
                <p class="text-red-600">Por favor, tente novamente mais tarde.</p>
            </div>

            <div v-else>
                <div class="text-center mb-10">
                    <h1 class="text-4xl font-bold text-slate-900 mb-2">Game Statistics</h1>
                    <p class="text-slate-600">Overview of platform activity and achievements</p>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <!-- Total Users Card -->
                    <div class="bg-white rounded-xl shadow-md hover:shadow-lg transition-shadow p-6 border border-slate-200">
                        <div class="flex items-center justify-between">
                            <div>
                                <p class="text-sm font-medium text-slate-600 uppercase tracking-wide mb-1">Total Users</p>
                                <p class="text-3xl font-bold text-slate-900">{{ statsData.totalUsers }}</p>
                            </div>
                            <div class="bg-blue-100 rounded-full p-3">
                                <svg class="h-8 w-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                </svg>
                            </div>
                        </div>
                    </div>

                    <div class="bg-white rounded-xl shadow-md hover:shadow-lg transition-shadow p-6 border border-slate-200">
                        <div class="flex items-center justify-between">
                            <div>
                                <p class="text-sm font-medium text-slate-600 uppercase tracking-wide mb-1">Total Games Played</p>
                                <p class="text-3xl font-bold text-slate-900">{{ statsData.totalGames }}</p>
                            </div>
                            <div class="bg-green-100 rounded-full p-3">
                                <svg class="h-8 w-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            </div>
                        </div>
                    </div>

                    <div class="bg-white rounded-xl shadow-md hover:shadow-lg transition-shadow p-6 border border-slate-200">
                        <div class="flex items-center justify-between">
                            <div>
                                <p class="text-sm font-medium text-slate-600 uppercase tracking-wide mb-1">Total Matches Played</p>
                                <p class="text-3xl font-bold text-slate-900">{{ statsData.totalMatches }}</p>
                            </div>
                            <div class="bg-purple-100 rounded-full p-3">
                                <svg class="h-8 w-8 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                                </svg>
                            </div>
                        </div>
                    </div>

                    <div class="bg-white rounded-xl shadow-md hover:shadow-lg transition-shadow p-6 border border-slate-200">
                        <div class="flex items-center justify-between">
                            <div>
                                <p class="text-sm font-medium text-slate-600 uppercase tracking-wide mb-1">Most Match Victories</p>
                                <p class="text-3xl font-bold text-slate-900">{{ statsData.totalWins }} <span class="text-lg text-slate-600">wins</span></p>
                            </div>
                            <div class="bg-amber-100 rounded-full p-3">
                                <svg class="h-8 w-8 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                                </svg>
                            </div>
                        </div>
                    </div>

                    <div class="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-xl shadow-lg hover:shadow-xl transition-shadow p-6 md:col-span-2">
                        <div class="flex items-center justify-between">
                            <div>
                                <p class="text-sm font-medium text-indigo-100 uppercase tracking-wide mb-1">Most Game Victories</p>
                                <p class="text-4xl font-bold text-white">{{ statsData.totalWinsGames }} <span class="text-xl text-indigo-100">wins</span></p>
                                <p class="text-indigo-100 mt-2 text-sm">Top performer on the platform</p>
                            </div>
                            <div class="bg-white bg-opacity-20 rounded-full p-4">
                                <svg class="h-10 w-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup>
import { useStatsStore } from '@/stores/stats'
import { ref, onMounted } from 'vue'

const statsStore = useStatsStore()
const statsData = ref({})
const loading = ref(true)
const error = ref(false)

const fetchData = async () => {
    try {
        loading.value = true
        const stats = await statsStore.stats()
        statsData.value = stats
    } catch (err) {
        console.error('Erro ao buscar estatísticas:', err)
        error.value = true
    } finally {
        loading.value = false
    }
}

onMounted(async () => {
    await fetchData()
})
</script>

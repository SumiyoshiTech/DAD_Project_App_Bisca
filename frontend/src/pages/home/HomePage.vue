<template>
    <div
        class="flex flex-row justify-center items-stretch gap-5 mt-10"
        v-if="authStore.currentUser?.type === 'P' || authStore.guestMode == true"
    >
        <!-- CARD: SINGLE PLAYER -->
        <Card class="w-full max-w-md">
            <CardHeader>
                <CardTitle class="text-3xl font-bold text-center"> Single Player </CardTitle>
                <CardDescription class="text-center"> </CardDescription>
            </CardHeader>

            <CardContent class="space-y-6">
                <div class="max-h-64 overflow-y-auto pr-2 space-y-3">
                    <div
                        class="flex items-center justify-between rounded-lg border px-3 py-2 bg-white shadow-sm"
                    >
                        <div>
                            <p class="font-semibold">Bisca</p>
                            <p class="text-xs text-gray-500">Modo Single Player contra o bot</p>
                        </div>
                        <Button size="sm" @click="startGame"> Jogar </Button>
                    </div>
                </div>
            </CardContent>
        </Card>

        <!-- CARD: MULTIPLAYER -->
        <Card class="w-full max-w-md" v-if="!authStore.guestMode">
            <CardHeader>
                <CardTitle class="text-3xl font-bold text-center"> MultiPlayer </CardTitle>
                <CardDescription class="text-center"> </CardDescription>
            </CardHeader>

            <CardContent class="space-y-6">
                <div class="max-h-64 overflow-y-auto pr-2 space-y-3">
                    <div
                        class="flex items-center justify-between rounded-lg border px-3 py-2 bg-white shadow-sm"
                    >
                        <div>
                            <p class="font-semibold">Bisca Multiplayer</p>
                            <p class="text-xs text-gray-500">Salas Match e Solo online</p>
                        </div>
                        <Button size="sm" @click="goToMultiplayer"> Entrar </Button>
                    </div>
                </div>
            </CardContent>
        </Card>
    </div>

    <div class="flex gap-4" v-if="authStore.currentUser?.type === 'A'">
        <!-- Card Users -->
        <Card class="flex-1 cursor-pointer hover:shadow-lg transition">
            <CardHeader>
                <CardTitle>View Users and create Admin account</CardTitle>
                <CardDescription> Manage and view all users or create admin account </CardDescription>
            </CardHeader>
            <CardContent>
                <p>See a list of all registered users.</p>
            </CardContent>
            <CardFooter>
                <Button variant="outline">
                    <RouterLink to="/users"> Go to list of users </RouterLink>
                </Button>
                <Button variant="outline">
                    <RouterLink to="/registerAdmin"> Criar nova conta admin </RouterLink>
                </Button>
            </CardFooter>
        </Card>

        <!-- Card Stats -->
        <Card class="flex-1 hover:shadow-lg transition">
            <CardHeader>
                <CardTitle>View Stats and History</CardTitle>
                <CardDescription>
                    Check game and match statistics and their history
                </CardDescription>
            </CardHeader>

            <CardContent>
                <p class="text-sm text-muted-foreground">
                    View detailed stats about games and matches.
                </p>
            </CardContent>

            <CardFooter>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
                    <Button variant="outline" as-child class="w-full">
                        <RouterLink to="/stats">Statistics</RouterLink>
                    </Button>

                    <Button variant="outline" as-child class="w-full">
                        <RouterLink to="/games/history">Game History</RouterLink>
                    </Button>

                    <Button variant="outline" as-child class="w-full">
                        <RouterLink to="/matches/history">Matches History</RouterLink>
                    </Button>

                    <Button variant="outline" as-child class="w-full">
                        <RouterLink to="/stats/games">Stats of Games & Matches</RouterLink>
                    </Button>

                    <Button variant="outline" as-child class="w-full">
                        <RouterLink to="/transaction/history">Transaction History</RouterLink>
                    </Button>

                    <Button variant="outline" as-child class="w-full">
                        <RouterLink to="/purchases/stats">Purchases Stats</RouterLink>
                    </Button>

                    <Button variant="outline" as-child class="w-full">
                        <RouterLink to="/purchases">Purchases History</RouterLink>
                    </Button>

                    <Button variant="outline" as-child class="w-full">
                        <RouterLink to="/leaderboard">Leaderboard</RouterLink>
                    </Button>
                </div>
            </CardFooter>
        </Card>
    </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { Button } from '@/components/ui/button'
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    CardFooter,
} from '@/components/ui/card'

import { useAuthStore } from '@/stores/auth'
import { useRouter } from 'vue-router'
import { useAPIStore } from '@/stores/api'
const authStore = useAuthStore()

const router = useRouter()

const apiStore = useAPIStore()

const highScores = ref([])

const startGame = () => {
    router.push('/games/singleplayer')
}

const goToMultiplayer = () => {
    router.push('/games/multiplayer')
}

onMounted(async () => {})
</script>

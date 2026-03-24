<template>
    <Toaster />
    <nav class="max-w-full p-5 flex flex-row justify-between align-middle">
        <div class="align-middle text-xl">
            <RouterLink to="/">Bisca</RouterLink>
            <span class="text-xs" v-if="authStore.currentUser"
                >&nbsp;&nbsp;&nbsp; ({{ authStore.currentUser?.name }})
            </span>
        </div>
        <NavigationMenu>
            <NavigationMenuList class="justify-around gap-20">
                <NavigationMenuItem v-if="authStore.currentUser?.type === 'P'">
                    <NavigationMenuTrigger>Games</NavigationMenuTrigger>
                    <NavigationMenuContent>
                        <li>
                            <NavigationMenuLink as-child>
                                <RouterLink to="/games/singleplayer">SinglePlayer</RouterLink>
                            </NavigationMenuLink>
                            <NavigationMenuLink as-child>
                                <RouterLink to="/games/multiplayer">MultiPlayer</RouterLink>
                            </NavigationMenuLink>
                        </li>
                    </NavigationMenuContent>
                </NavigationMenuItem>
                <NavigationMenuItem>
                    <NavigationMenuTrigger>Statistics</NavigationMenuTrigger>
                    <NavigationMenuContent>
                        <li>
							<NavigationMenuLink as-child>
                                    <RouterLink to="/stats">Geral Statistics</RouterLink>
                            </NavigationMenuLink>
                            <div v-if="authStore.currentUser?.type === 'P'">
                                <NavigationMenuLink as-child>
                                    <RouterLink to="/myGames">My Games</RouterLink>
                                </NavigationMenuLink>
                                <NavigationMenuLink as-child>
                                    <RouterLink to="/myMatches">My Matches</RouterLink>
                                </NavigationMenuLink>
                                <NavigationMenuLink as-child>
                                    <RouterLink to="/myStats"
                                        >My Stats of games and matches</RouterLink
                                    >
                                </NavigationMenuLink>
                            </div>
                            <div v-if="authStore.currentUser?.type === 'A'">

                                <NavigationMenuLink as-child>
                                    <RouterLink to="/games/history">Game History</RouterLink>
                                </NavigationMenuLink>
                                <NavigationMenuLink as-child>
                                    <RouterLink to="/matches/history">Matches History</RouterLink>
                                </NavigationMenuLink>
                                <NavigationMenuLink as-child>
                                    <RouterLink to="/stats/games"
                                        >Stats of games and matches</RouterLink
                                    >
                                </NavigationMenuLink>
                                <NavigationMenuLink as-child>
                                    <RouterLink to="/transaction/history"
                                        >Transcation History</RouterLink
                                    >
                                </NavigationMenuLink>
                                <NavigationMenuLink as-child>
                                    <RouterLink to="/purchases/stats">Purchases Stats</RouterLink>
                                </NavigationMenuLink>
                                <NavigationMenuLink as-child>
                                    <RouterLink to="/purchases">Purchases History</RouterLink>
                                </NavigationMenuLink>
                                <NavigationMenuLink as-child>
                                    <RouterLink to="/leaderboard">Leaderboard</RouterLink>
                                </NavigationMenuLink>
                            </div>
                        </li>
                    </NavigationMenuContent>
                </NavigationMenuItem>
                <NavigationMenuItem v-if="authStore.isLoggedIn && !authStore.isAdmin">
                    <NavigationMenuLink>
                        <RouterLink to="/wallet">Wallet</RouterLink>
                    </NavigationMenuLink>
                </NavigationMenuItem>
                <NavigationMenuItem v-if="!authStore.isLoggedIn">
                    <NavigationMenuLink>
                        <RouterLink to="/login">Login</RouterLink>
                    </NavigationMenuLink>
                </NavigationMenuItem>
                <NavigationMenuItem v-else>
                    <NavigationMenuTrigger>Account</NavigationMenuTrigger>
                    <NavigationMenuContent>
                        <li>
                            <NavigationMenuLink as-child>
                                <RouterLink to="/profile">Profile</RouterLink>
                            </NavigationMenuLink>
                            <NavigationMenuLink as-child>
                                <a @click.prevent="logout" class="cursor-pointer">Logout</a>
                            </NavigationMenuLink>
                        </li>
                    </NavigationMenuContent>
                </NavigationMenuItem>
            </NavigationMenuList>
        </NavigationMenu>
    </nav>
    <div>
        <main>
            <RouterView />
        </main>
    </div>
</template>

<script setup>
import {
    NavigationMenu,
    NavigationMenuContent,
    NavigationMenuItem,
    NavigationMenuLink,
    NavigationMenuList,
    NavigationMenuTrigger,
} from '@/components/ui/navigation-menu'
import { Toaster } from '@/components/ui/sonner'
import { toast } from 'vue-sonner'
import 'vue-sonner/style.css'
import { useAuthStore } from '@/stores/auth'
import { RouterLink, RouterView } from 'vue-router'
import { useRouter } from 'vue-router'
import { onMounted } from 'vue'
const authStore = useAuthStore()
const router = useRouter()

const logout = () => {
    toast.promise(authStore.logout(), {
        loading: 'Calling API',
        success: () => {
            router.push('/login')
            return 'Logout Successful'
        },
        error: (data) => `[API] Error logging out - ${data?.response?.data?.message}`,
    })
}

onMounted(async () => {
    await authStore.init()

    if (!authStore.isLoggedIn) {
        router.push({ name: 'login' })
        return
    }
})
</script>

<style></style>

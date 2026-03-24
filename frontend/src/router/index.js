import { createRouter, createWebHistory } from 'vue-router'

import HomePage from '@/pages/home/HomePage.vue'
import LoginPage from '@/pages/login/LoginPage.vue'
import ProfilePage from '@/pages/profile/ProfilePage.vue'
import RegisterPage from '@/pages/register/RegisterPage.vue'
import RegisterAdminPage from '@/pages/register/RegisterAdminPage.vue'
import StastiticsPage from '@/pages/stats/StastiticsPage.vue'
import { useAuthStore } from '@/stores/auth'

//Game pages
import SinglePlayerPageLobby from '@/pages/games/SinglePlayerPageLobby.vue'
import SinglePlayerGameView from '@/pages/games/SinglePlayerGameView.vue'
import GamesLobbyPage from '@/pages/games/GamesLobbyPage.vue'
import GameSoloView from '@/pages/games/GameSoloView.vue'
import GameHistoryPage from '@/pages/stats/GameHistoryPage.vue'
import CoinTranscationHistory from '@/pages/stats/CoinTranscationHistory.vue'
import GameView from '@/pages/games/GameView.vue'
import GameSpectator from '@/pages/games/GameSpectatorView.vue'

//Wallet routes
import WalletView from '@/pages/wallet/WalletView.vue'
import BuyCoinsView from '@/pages/wallet/BuyCoinsView.vue'
import TransactionHistory from '@/pages/wallet/TransactionHistory.vue'
import PurchasesStats from '@/pages/stats/PurchasesStats.vue'
import ViewGameDetails from '@/pages/stats/ViewGameDetails.vue'
import MatchHistoryPage from '@/pages/stats/MatchHistoryPage.vue'
import ViewMatchDetails from '@/pages/stats/ViewMatchDetails.vue'
import PurchasesHistoryPage from '@/pages/stats/PurchasesHistoryPage.vue'
import Leaderboard from '@/pages/stats/Leaderboard.vue'
import GamesMatchesStats from '@/pages/stats/GamesMatchesStats.vue'
import MyGames from '@/pages/stats/MyGames.vue'
import MyMatches from '@/pages/stats/MyMatches.vue'
import MyGamesMatchesStats from '@/pages/stats/MyGamesMatchesStats.vue'
import UsersList from '@/pages/users/UsersList.vue'

const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes: [
        {
            path: '/',
            name: 'home',
            component: HomePage,
        },

        {
            path: '/games/singleplayer',
            name: 'singleplayer',
            // meta: { requiresAuth: true, allowedTypes: ['P'] },
            component: SinglePlayerPageLobby,
        },
        {
            path: '/games/singleplayer/game',
            name: 'singleplayer-game',
            // meta: { requiresAuth: true, allowedTypes: ['P'] },
            component: SinglePlayerGameView,
        },
        {
            path: '/users',
            name: 'users',
            meta: { requiresAuth: true, allowedTypes: ['A'] },
            component: UsersList,
        },

        {
            path: '/games/multiplayer',
            name: 'games',
            component: GamesLobbyPage,
            meta: { requiresAuth: true, allowedTypes: ['P'] },
        },

        // GAME VIEW (multiplayer)
        {
            path: '/game/:id',
            name: 'game',
            component: GameView,
            meta: { requiresAuth: true }, // podes remover para testar sem auth
        },
        {
            path: '/game/view/:id',
            name: 'game-view',
            component: ViewGameDetails,
            meta: { requiresAuth: true },
        },
        {
            path: '/matches/history',
            name: 'matches-history',
            component: MatchHistoryPage,
            meta: { requiresAuth: true },
        },
        {
            path: '/match/view/:id',
            name: 'match-view',
            component: ViewMatchDetails,
            meta: { requiresAuth: true },
        },
        {
            path: '/games/multiplayer/solo/:id',
            name: 'game-solo',
            component: GameSoloView,
            meta: { requiresAuth: true },
        },
        {
            path: '/games/multiplayer/spectate/:id',
            name: 'game-spectate',
            component: GameSpectator,
            meta: { requiresAuth: true }, // se quiseres só registados
        },
        {
            path: '/stats',
            name: 'stats',
            component: StastiticsPage, // se quiseres só registados
        },

        {
            path: '/wallet',
            name: 'wallet',
            component: WalletView,
            meta: { requiresAuth: true, allowedTypes: ['P'] },
        },
        {
            path: '/wallet/buy',
            name: 'wallet-buy',
            component: BuyCoinsView,
            meta: { requiresAuth: true },
        },
        {
            path: '/wallet/history',
            name: 'wallet-history',
            component: TransactionHistory,
            meta: { requiresAuth: true },
        },
        {
            path: '/games/history',
            name: 'game-history',
            meta: { requiresAuth: true, allowedTypes: ['A'] },
            component: GameHistoryPage,
        },
        {
            path: '/transaction/history',
            name: 'transaction-history',
            meta: { requiresAuth: true, allowedTypes: ['A'] },
            component: CoinTranscationHistory,
        },
        {
            path: '/purchases/stats',
            name: 'purchases-stats',
            meta: { requiresAuth: true, allowedTypes: ['A'] },
            component: PurchasesStats,
        },
        {
            path: '/purchases',
            name: 'purchases-history',
            meta: { requiresAuth: true, allowedTypes: ['A'] },
            component: PurchasesHistoryPage,
        },
        {
            path: '/leaderboard',
            name: 'leaderboard',
            component: Leaderboard,
        },
        {
            path: '/stats/games',
            name: 'GamesMatchesStats',
            meta: { requiresAuth: true, allowedTypes: ['A'] },
            component: GamesMatchesStats,
        },
        {
            path: '/login',
            name: 'login',
            component: LoginPage,
        },
        //Os stats e history do user do games e dos matches
        {
            path: '/myGames',
            name: 'myGames',
            meta: { requiresAuth: true, allowedTypes: ['P'] },
            component: MyGames,
        },
        {
            path: '/myMatches',
            name: 'myMatches',
            meta: { requiresAuth: true, allowedTypes: ['P'] },
            component: MyMatches,
        },
        {
            path: '/myStats',
            name: 'myStats',
            meta: { requiresAuth: true, allowedTypes: ['P'] },
            component: MyGamesMatchesStats,
        },

        {
            path: '/register',
            name: 'register',
            component: RegisterPage,
        },
        {
            path: '/registerAdmin',
            name: 'registerAdmin',
            component: RegisterAdminPage,
            meta: { requiresAuth: true, allowedTypes: ['A'] },
        },

        {
            path: '/profile',
            name: 'profile',
            component: ProfilePage,
            meta: { requiresAuth: true },
        },
    ],
})

/*
router.beforeEach(async (to, from, next) => {
    const authStore = useAuthStore()

    await authStore.init()

    if (to.meta.requiresAuth && !authStore.isLoggedIn) {
        next({ name: 'login' })
    } else if (to.meta.adminOnly && !authStore.isAdmin){
        next({ name: 'home' })
    } else if (to.meta.adminExcluded && authStore.isAdmin){
        next({ name: 'home' })
    } else {
        next()
	}
})
*/

router.beforeEach(async (to, from, next) => {
    const authStore = useAuthStore()

    await authStore.init()

    const user = authStore.currentUser

    // precisa de login
    if (to.meta.requiresAuth && !authStore.isLoggedIn) {
        return next({ name: 'login' })
    }

    // controlo por tipo (admin / player)
    if (to.meta.allowedTypes && (!user || !to.meta.allowedTypes.includes(user.type))) {
        return next({ name: 'home' }) // ou página 403
    }

	if (to.meta.guestAllowed && (authStore.guestMode.value == false)) {
		return next({ name: 'login' })
	}

    next()
})
export default router

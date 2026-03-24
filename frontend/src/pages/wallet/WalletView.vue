<script setup>
import { ref, onMounted } from 'vue'
import { useAPIStore } from '@/stores/api'
import { useAuthStore } from '@/stores/auth'
import { useRouter } from 'vue-router'

const apiStore = useAPIStore()
const authStore = useAuthStore()
const router = useRouter()

const balance = ref(0)
const loading = ref(true)
const errorMessage = ref('')

onMounted(async () => {
    try {
        // tenta restaurar sessão (se já houver token guardado)
        await authStore.init()

        // se não estiver logado, manda para login
        if (!authStore.isLoggedIn) {
            router.push('/login')
            return
        }

        // chama a API /coins/balance
        const { data } = await apiStore.getCoinsBalance()
        balance.value = data.coins_balance
    } catch (err) {
        console.error(err)
        errorMessage.value = 'Não foi possível carregar o saldo de moedas.'
    } finally {
        loading.value = false
    }
})
</script>

<template>
    <main class="max-w-4xl mx-auto mt-10 px-4">
        <h1 class="text-3xl font-bold mb-4">Carteira de Moedas</h1>

        <p v-if="authStore.currentUser" class="text-gray-600 mb-6">
            Olá,
            <strong>{{ authStore.currentUser.nickname || authStore.currentUser.name }}</strong>
        </p>

        <section class="bg-white shadow rounded-2xl p-6 mb-6">
            <h2 class="text-xl font-semibold mb-2">Saldo atual</h2>

            <div v-if="loading">A carregar saldo...</div>

            <div v-else-if="errorMessage" class="text-red-600">
                {{ errorMessage }}
            </div>

            <div v-else class="text-4xl font-bold">
                {{ balance }} <span class="text-lg font-normal">coins</span>
            </div>
        </section>

        <section class="flex gap-4">
            <RouterLink
                to="/wallet/buy"
                class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg"
            >
                Comprar moedas
            </RouterLink>

            <RouterLink
                to="/wallet/history"
                class="bg-gray-100 hover:bg-gray-200 text-gray-800 px-4 py-2 rounded-lg"
            >
                Ver histórico
            </RouterLink>
        </section>
    </main>
</template>

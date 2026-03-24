<script setup>
import { ref, onMounted } from 'vue'
import { useAPIStore } from '@/stores/api'

const apiStore = useAPIStore()

const transactions = ref([])
const loading = ref(true)
const errorMessage = ref('')

const formatDate = (isoString) => {
    if (!isoString) return '-'
    return new Date(isoString).toLocaleString('pt-PT')
}

onMounted(async () => {
    try {
        const { data } = await apiStore.getCoinTransactions()
        transactions.value = data
    } catch (err) {
        console.error(err)
        errorMessage.value = 'Não foi possível carregar o histórico de transações.'
    } finally {
        loading.value = false
    }
})
</script>

<template>
    <main class="max-w-4xl mx-auto mt-10 px-4">
        <h1 class="text-3xl font-bold mb-4">Histórico de Transações</h1>

        <section class="bg-white shadow rounded-2xl p-6">
            <div v-if="loading">A carregar histórico...</div>

            <div v-else-if="errorMessage" class="text-red-600">
                {{ errorMessage }}
            </div>

            <table v-else class="w-full text-left border-collapse">
                <thead>
                    <tr class="border-b">
                        <th class="py-2">Data</th>
                        <th class="py-2">Tipo</th>
                        <th class="py-2">Descrição</th>
                        <th class="py-2 text-right">Coins</th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-if="transactions.length === 0">
                        <td colspan="4" class="py-4 text-center text-gray-500">
                            Ainda não tens transações.
                        </td>
                    </tr>
                    <tr v-for="t in transactions" :key="t.id" class="border-b last:border-b-0">
                        <td class="py-2">
                            {{ formatDate(t.transaction_datetime) }}
                        </td>
                        <td class="py-2">
                            {{ t.type?.type === 'C' ? 'Crédito' : 'Débito' }}
                        </td>
                        <td class="py-2">
                            {{ t.type?.name || '-' }}
                        </td>
                        <td
                            class="py-2 text-right"
                            :class="t.coins >= 0 ? 'text-green-600' : 'text-red-600'"
                        >
                            {{ t.coins }}
                        </td>
                    </tr>
                </tbody>
            </table>
        </section>
    </main>
</template>

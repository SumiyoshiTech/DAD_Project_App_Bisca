<script setup>
import { ref } from 'vue'
import { useAPIStore } from '@/stores/api'
import { useRouter } from 'vue-router'
import { toast } from 'vue-sonner'

const apiStore = useAPIStore()
const router = useRouter()

const euros = ref(1)
const paymentType = ref('MBWAY')
const paymentReference = ref('')
const loading = ref(false)

const paymentTypes = [
    { value: 'MBWAY', label: 'MB WAY (telemóvel)' },
    { value: 'PAYPAL', label: 'PayPal (email)' },
    { value: 'IBAN', label: 'IBAN' },
    { value: 'MB', label: 'Multibanco' },
    { value: 'VISA', label: 'Visa' },
]

const submit = async () => {
    loading.value = true
    try {
        await apiStore.postCoinPurchase({
            euros: Number(euros.value),
            payment_type: paymentType.value,
            payment_reference: paymentReference.value,
        })

        toast.success('Compra de coins efetuada com sucesso!')

        // depois de comprar, volta à carteira
        router.push('/wallet')
    } catch (err) {
        console.error(err)
        const msg = err?.response?.data?.message || 'Erro ao realizar compra.'
        toast.error(msg)
    } finally {
        loading.value = false
    }
}
</script>

<template>
    <main class="max-w-xl mx-auto mt-10 px-4">
        <h1 class="text-3xl font-bold mb-6">Comprar Moedas</h1>

        <form @submit.prevent="submit" class="bg-white shadow rounded-2xl p-6 space-y-4">
            <div>
                <label class="block mb-1 font-medium">Valor em euros (€)</label>
                <input
                    v-model.number="euros"
                    type="number"
                    min="1"
                    max="99"
                    class="w-full border rounded-lg px-3 py-2"
                />
                <p class="text-sm text-gray-500 mt-1">
                    1€ = 10 coins. Vais receber <strong>{{ euros * 10 }}</strong> coins.
                </p>
            </div>

            <div>
                <label class="block mb-1 font-medium">Método de pagamento</label>
                <select v-model="paymentType" class="w-full border rounded-lg px-3 py-2">
                    <option
                        v-for="option in paymentTypes"
                        :key="option.value"
                        :value="option.value"
                    >
                        {{ option.label }}
                    </option>
                </select>
            </div>

            <div>
                <label class="block mb-1 font-medium">Referência de pagamento</label>
                <input
                    v-model="paymentReference"
                    type="text"
                    class="w-full border rounded-lg px-3 py-2"
                    placeholder="Telemóvel / email / IBAN / entidade+ref / nº cartão"
                />
            </div>

            <button
                type="submit"
                :disabled="loading"
                class="bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white px-4 py-2 rounded-lg"
            >
                {{ loading ? 'A processar...' : 'Confirmar compra' }}
            </button>
        </form>
    </main>
</template>

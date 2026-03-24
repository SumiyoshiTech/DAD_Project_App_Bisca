<template>
    <div class="min-h-screen flex items-center justify-center px-4">
        <div class="w-full max-w-md space-y-6">
            <h1 class="text-3xl font-bold text-center">Criar conta</h1>
            <p class="text-center text-sm text-gray-500">
                Preencha os dados para criar a sua conta.
            </p>

            <form class="space-y-4" @submit.prevent="onSubmit">
                <div class="space-y-1">
                    <label class="text-sm font-medium">Nome</label>
                    <input
                        v-model="form.name"
                        type="text"
                        required
                        class="w-full border rounded-md px-3 py-2"
                    />
                </div>

                <div class="space-y-1">
                    <label class="text-sm font-medium">Nickname</label>
                    <input
                        v-model="form.nickname"
                        type="text"
                        required
                        class="w-full border rounded-md px-3 py-2"
                    />
                </div>

                <div class="space-y-1">
                    <label class="text-sm font-medium">E-mail</label>
                    <input
                        v-model="form.email"
                        type="email"
                        required
                        class="w-full border rounded-md px-3 py-2"
                    />
                </div>

                <div class="space-y-1">
                    <label class="text-sm font-medium">Password</label>
                    <input
                        v-model="form.password"
                        type="password"
                        required
                        class="w-full border rounded-md px-3 py-2"
                    />
                </div>

                <p v-if="errorMessage" class="text-sm text-red-600">
                    {{ errorMessage }}
                </p>

                <button
                    type="submit"
                    :disabled="loading"
                    class="w-full bg-black text-white font-medium py-2 rounded-md hover:bg-zinc-800 transition-colors disabled:opacity-60"
                >
                    {{ loading ? 'A criar conta...' : 'Criar conta' }}
                </button>

                <p class="text-center text-sm mt-2">
                    Já tem conta?
                    <RouterLink to="/login" class="text-blue-600 hover:underline">
                        Entrar
                    </RouterLink>
                </p>
            </form>
        </div>
    </div>
</template>

<script setup>
import { reactive, ref, onMounted } from 'vue'
import { useRouter, RouterLink } from 'vue-router'
import { useAPIStore } from '@/stores/api'
import { useAuthStore } from '@/stores/auth'
import { toast } from 'vue-sonner'

const apiStore = useAPIStore()
const authStore = useAuthStore()
const router = useRouter()

const loading = ref(false)
const errorMessage = ref('')

onMounted(() => {
    if (authStore.isLoggedIn) {
        router.push({ name: 'home' })
    }
})

const form = reactive({
    name: '',
    nickname: '',
    email: '',
    password: '',
})

const onSubmit = async () => {
    loading.value = true
    errorMessage.value = ''

    try {
        await apiStore.postRegister({
            name: form.name,
            nickname: form.nickname,
            email: form.email,
            password: form.password,
        })

        toast.success('Conta criada com sucesso! Já pode fazer login.')
        router.push({ name: 'login' })
    } catch (error) {
        console.error(error)

        const data = error.response?.data
        if (data?.message) {
            errorMessage.value = data.message
        } else if (data?.errors) {
            const firstError = Object.values(data.errors)[0]
            errorMessage.value = Array.isArray(firstError) ? firstError[0] : String(firstError)
        } else {
            errorMessage.value = 'Erro ao criar conta. Verifique os dados e tente novamente.'
        }
        toast.error(errorMessage.value)
    } finally {
        loading.value = false
    }
}
</script>

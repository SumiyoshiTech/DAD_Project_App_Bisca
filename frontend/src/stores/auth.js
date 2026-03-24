import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useAPIStore } from './api'

export const useAuthStore = defineStore('auth', () => {
    const apiStore = useAPIStore()
    const currentUser = ref(undefined)
    const token = ref(undefined)
	const guestMode = ref(false)

    const isLoggedIn = computed(() => {
        return currentUser.value !== undefined && token.value !== undefined
    })

    const isAdmin = computed(() => {
        return currentUser.value.type === 'A'
    })

    const login = async (credentials) => {
        const res = await apiStore.postLogin(credentials)
        storeToken(res.token)
        await getUser()
        return currentUser.value
    }

    const logout = async () => {
        await apiStore.postLogout()
        currentUser.value = undefined
        token.value = undefined
        removeToken()
    }

    const getUser = async () => {
        const response = await apiStore.getAuthUser()
        currentUser.value = response.data
    }

    const storeToken = (t) => {
        token.value = t
        localStorage.setItem('authToken', t)
        apiStore.setAuthToken(t)
    }

    const removeToken = () => {
        localStorage.removeItem('authToken')
        token.value = undefined
    }

    const getTokenFromLocalStorage = () => {
        return localStorage.getItem('authToken')
    }

    // 👇 NOVO: tentar restaurar sessão se houver token
    const init = async () => {
        const t = getTokenFromLocalStorage()

        if (t) {
            apiStore.setAuthToken(t)
            try {
                token.value = t
                await getUser()
            } catch (e) {
                currentUser.value = undefined
                removeToken()
            }
        }
    }

    return {
        currentUser,
		guestMode,
        isLoggedIn,
        isAdmin,
        login,
        logout,
        getUser,
        init, //a
        removeToken,
    }
})

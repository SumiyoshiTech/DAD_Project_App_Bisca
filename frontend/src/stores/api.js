import { defineStore } from 'pinia'
import { toast } from 'vue-sonner'
import axios from 'axios'
import { inject, ref } from 'vue'

export const useAPIStore = defineStore('api', () => {
    const API_BASE_URL = inject('apiBaseURL')

    const gameQueryParameters = ref({
        page: 1,
        filters: {
            type: '',
            status: '',
            user_id: '',
            winner: '',
            match_id: '',
            sort_by: 'began_at',
            sort_direction: 'desc',
        },
    })

    const matchQueryParameters = ref({
        page: 1,
        filters: {
            type: '',
            status: '',
            winner: '',
            sort_by: 'began_at',
            sort_direction: 'desc',
        },
    })

    const setAuthToken = (token) => {
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`
    }

    // AUTH
    const postLogin = async (credentials) => {
        const response = await axios.post(`${API_BASE_URL}/login`, credentials)
        setAuthToken(response.data.token)
        return response.data
    }

    const postLogout = async () => {
        await axios.post(`${API_BASE_URL}/logout`)
        delete axios.defaults.headers.common['Authorization']
    }

    const postRegister = async (data) => {
        return axios.post(`${API_BASE_URL}/users`, data)
    }

    const postRegisterAdmin = async (data) => {
        return axios.post(`${API_BASE_URL}/users/admin`, data)
    }

    // Users

    const getAuthUser = () => {
        return axios.get(`${API_BASE_URL}/users/me`)
    }

    const putUser = (user) => {
        return axios.put(`${API_BASE_URL}/users/${user.id}`, user)
    }

    const patchUserPhoto = (id, photo_avatar_filename) => {
        return axios.patch(`${API_BASE_URL}/users/${id}/photo-url`, { photo_avatar_filename })
    }

    const deleteUser = async (user, password) => {
        return axios.delete(`${API_BASE_URL}/users/${user.id}`, { data: { password: password } })
    }

    const deleteUserFromAdmin = async (user) => {
        return axios.delete(`${API_BASE_URL}/users/${user.id}`)
    }

    const blockUserFromAdmin = async (user) => {
        return axios.post(`${API_BASE_URL}/users/${user.id}/block`)
    }

    const getUser = (id) => {
        return axios.get(`${API_BASE_URL}/users/${id}`)
    }

    const getUsers = () => {
        return axios.get(`${API_BASE_URL}/users`)
    }

    // COINS
    const getCoinsBalance = () => {
        return axios.get(`${API_BASE_URL}/coins/balance`)
    }

    const getCoinTransactions = () => {
        return axios.get(`${API_BASE_URL}/coins/transactions`)
    }

    const postCoinPurchase = (purchaseData) => {
        return axios.post(`${API_BASE_URL}/coins/purchase`, purchaseData)
    }

    const coinsQueryParameters = ref({
        page: 1,
        per_page: 15,
        filters: {
            type: '',
            user: '',
            sort_by: 'transaction_datetime',
            sort_direction: 'desc',
        },
    })
    const getCoinsTranscations = (resetPagination = false) => {
        if (resetPagination) {
            coinsQueryParameters.value.page = 1
        }

        const queryParams = new URLSearchParams({
            page: coinsQueryParameters.value.page,
            ...(coinsQueryParameters.value.filters.type && {
                type: coinsQueryParameters.value.filters.type,
            }),
            ...(coinsQueryParameters.value.filters.user && {
                user: coinsQueryParameters.value.filters.user,
            }),
            per_page: coinsQueryParameters.value.per_page,
            sort_by: coinsQueryParameters.value.filters.sort_by,
            sort_direction: coinsQueryParameters.value.filters.sort_direction,
        }).toString()
        return axios.get(`${API_BASE_URL}/coins?${queryParams}`)
    }

    // GAMES
    const postGame = (game) => {
        return toast.promise(axios.post(`${API_BASE_URL}/games`, game), {
            loading: 'Sending data to API...',
            success: () => {
                return `[API] Game saved successfully`
            },
            error: (data) => `[API] Error saving game - ${data?.response?.data?.message}`,
        })
    }

    /*const getGames = () => {
	return axios.get(`${API_BASE_URL}/games`)
  }*/

    const getGame = (id) => {
        return axios.get(`${API_BASE_URL}/games/${id}`)
    }

    const getMyGames = () => {
        return axios.get(`${API_BASE_URL}/myStats`)
    }

    const patchGame = (id, data) => {
        return axios.patch(`${API_BASE_URL}/games/${id}`, data)
    }

    const getGames = (resetPagination = false) => {
        if (resetPagination) {
            gameQueryParameters.value.page = 1
        }

        const queryParams = new URLSearchParams({
            page: gameQueryParameters.value.page,
            ...(gameQueryParameters.value.filters.type && {
                type: gameQueryParameters.value.filters.type,
            }),
            ...(gameQueryParameters.value.filters.user_id && {
                user_id: gameQueryParameters.value.filters.user_id,
            }),
            ...(gameQueryParameters.value.filters.status && {
                status: gameQueryParameters.value.filters.status,
            }),
            ...(gameQueryParameters.value.filters.winner && {
                winner: gameQueryParameters.value.filters.winner,
            }),
            ...(gameQueryParameters.value.filters.match_id && {
                match_id: gameQueryParameters.value.filters.match_id,
            }),
            sort_by: gameQueryParameters.value.filters.sort_by,
            sort_direction: gameQueryParameters.value.filters.sort_direction,
        }).toString()
        // console.log('QUERY PARAMS', queryParams)
        return axios.get(`${API_BASE_URL}/games?${queryParams}`)
    }

    //Matches
    const getMatch = (id) => {
        return axios.get(`${API_BASE_URL}/matches/${id}`)
    }
    const getMatches = (resetPagination = false) => {
        if (resetPagination) {
            matchQueryParameters.value.page = 1
        }
        const queryParams = new URLSearchParams({
            page: matchQueryParameters.value.page,
            ...(matchQueryParameters.value.filters.type && {
                type: matchQueryParameters.value.filters.type,
            }),
            ...(matchQueryParameters.value.filters.status && {
                status: matchQueryParameters.value.filters.status,
            }),
            ...(matchQueryParameters.value.filters.winner && {
                winner: matchQueryParameters.value.filters.winner,
            }),
            sort_by: matchQueryParameters.value.filters.sort_by,
            sort_direction: matchQueryParameters.value.filters.sort_direction,
        }).toString()
        return axios.get(`${API_BASE_URL}/matches?${queryParams}`)
    }

    // Board Themes

    const getBoardThemes = async () => {
        return axios.get(`${API_BASE_URL}/board-themes`)
    }

    const postBoardTheme = async (data) => {
        return axios.post(`${API_BASE_URL}/board-themes`, data)
    }

    const postCardFace = async (data) => {
        return axios.post(`${API_BASE_URL}/card-faces`, data)
    }

    const deleteBoardTheme = async (id) => {
        return axios.delete(`${API_BASE_URL}/board-themes/${id}`)
    }

    const leaderBoardQueryParameters = ref({
        page: 1,
        per_page: 15,
    })

    const getLeaderBoard = (resetPagination = false) => {
        if (resetPagination) {
            leaderBoardQueryParameters.value.page = 1
        }
        const queryParams = new URLSearchParams({
            page: leaderBoardQueryParameters.value.page,
        }).toString()
        return axios.get(`${API_BASE_URL}/leaderboard?${queryParams}`)
    }

    // Files

    const uploadProfilePhoto = async (file) => {
        const formData = new FormData()
        formData.append('photo', file)

        const uploadPromise = axios.post(`${API_BASE_URL}/files/userphoto`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        })

        toast.promise(uploadPromise, {
            loading: 'Uploading profile photo...',
            success: () => `Profile photo uploaded successfully`,
            error: (data) => `Error uploading photo - ${data?.response?.data?.message}`,
        })

        return uploadPromise
    }

    const uploadCardFaces = async (files) => {
        const formData = new FormData()
        for (let file of files) {
            formData.append('cardfaces[]', file)
        }

        const uploadPromise = axios.post(`${API_BASE_URL}/files/cardfaces`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        })

        toast.promise(uploadPromise, {
            loading: 'Uploading Card Faces...',
            success: () => `Card Faces uploaded successfully`,
            error: (data) => `Error uploading Card Faces - ${data?.response?.data?.message}`,
        })

        return uploadPromise
    }

    return {
        setAuthToken,
        postLogin,
        postLogout,
        postRegister,
        postRegisterAdmin,
        getAuthUser,
        putUser,
        deleteUser,
        deleteUserFromAdmin,
        blockUserFromAdmin,
        patchUserPhoto,
        getUser,
        getCoinsBalance,
        getCoinTransactions,
        postCoinPurchase,
        coinsQueryParameters,
        getCoinsTranscations,
        postGame,
        getGames,
        getGame,
        gameQueryParameters,
        patchGame,
        getMatch,
        matchQueryParameters,
        getMatches,
        getBoardThemes,
        postBoardTheme,
        postCardFace,
        uploadProfilePhoto,
        uploadCardFaces,
        deleteBoardTheme,
        leaderBoardQueryParameters,
        getLeaderBoard,
        getMyGames,
        getUsers,
    }
})

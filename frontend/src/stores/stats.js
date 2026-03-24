import { defineStore } from 'pinia'
import axios from 'axios'
import { inject, ref } from 'vue'

export const useStatsStore = defineStore('stats', () => {
    const API_BASE_URL = inject('apiBaseURL')

    const stats = async () => {
        const response = await axios.get(`${API_BASE_URL}/stats`)
        return response.data
    }

    const purchasesStats = () => {
        return axios.get(`${API_BASE_URL}/stats/purchase`)
    }

    const gamesMatchesStats = () => {
        return axios.get(`${API_BASE_URL}/stats/games`)
    }

    const purchasesQueryParameters = ref({
        page: 1,
        per_page: 15,
        filters: {
            type: '',
            user: '',
            sort_by: 'began_at',
            sort_direction: 'desc',
        },
    })

    const getPurchases = (resetPagination = false) => {
        if (resetPagination) {
            purchasesQueryParameters.value.page = 1
        }

        const queryParams = new URLSearchParams({
            page: purchasesQueryParameters.value.page,

            ...(purchasesQueryParameters.value.filters.user && {
                user: purchasesQueryParameters.value.filters.user,
            }),
            per_page: purchasesQueryParameters.value.per_page,
            sort_by: purchasesQueryParameters.value.filters.sort_by,
            sort_direction: purchasesQueryParameters.value.filters.sort_direction,
        }).toString()
        return axios.get(`${API_BASE_URL}/purchases?${queryParams}`)
    }

    return {
        stats,
        purchasesStats,
        purchasesQueryParameters,
        getPurchases,
        gamesMatchesStats,
    }
})

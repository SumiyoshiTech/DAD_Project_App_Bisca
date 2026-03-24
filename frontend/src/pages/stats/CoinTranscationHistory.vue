<template>
    <div class="max-w-2xl mx-auto py-8">
        <h2 class="text-2xl font-bold text-gray-900 mb-6">Historico completo de transcações</h2>

        <div class="space-y-4 mt-10">
            <div class="flex gap-4">
                <Select v-model="selectedType" @update:modelValue="handleFiltersChange">
                    <SelectTrigger class="w-[180px]">
                        <SelectValue placeholder="Select type of transcation" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="C">Crédito</SelectItem>
                        <SelectItem value="D">Débito</SelectItem>
                    </SelectContent>
                </Select>

                <Input
                    v-model="selectedName"
                    placeholder="Search user name"
                    @input="handleFiltersChange"
                />
            </div>

            <div class="rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>ID</TableHead>
                            <TableHead>User</TableHead>
                            <TableHead>
                                <div
                                    class="flex items-center gap-2 cursor-pointer"
                                    @click="toggleSort('transaction_datetime')"
                                >
                                    Data
                                    <ArrowUpDown class="h-4 w-4" /></div
                            ></TableHead>
                            <TableHead> Tipo </TableHead>
                            <TableHead> Descrição </TableHead>
                            <TableHead>Coins</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        <TableRow v-for="transaction in coins" :key="transaction.id">
                            <TableCell>{{ transaction.id }}</TableCell>
                            <TableCell>
                                {{ transaction.user?.name }}
                            </TableCell>
                            <TableCell>
                                {{ formatDate(transaction.transaction_datetime) }}
                            </TableCell>
                            <TableCell>{{
                                transaction.type?.type === 'C' ? 'Crédito' : 'Débito'
                            }}</TableCell>
                            <TableCell>{{ transaction.type?.name || '-' }}</TableCell>
                            <TableCell
                                :class="transaction.coins >= 0 ? 'text-green-600' : 'text-red-600'"
                                >{{ transaction.coins }}</TableCell
                            >
                        </TableRow>
                        <TableRow v-if="!coins.length">
                            <TableCell colspan="7" class="text-center h-24"
                                >No transactions found</TableCell
                            >
                        </TableRow>
                    </TableBody>
                </Table>
            </div>

            <div class="flex justify-center mb-20">
                <Button variant="outline" @click="loadMore" :disabled="loading">
                    <Loader2 v-if="loading" class="mr-2 h-4 w-4 animate-spin" />
                    Load More
                </Button>
            </div>
        </div>
    </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { Button } from '@/components/ui/button'
import { format } from 'date-fns'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ArrowUpDown, Loader2 } from 'lucide-vue-next'
import { useAPIStore } from '@/stores/api'

const apiStore = useAPIStore()

const loading = ref(false)
const selectedType = ref('')
const selectedStatus = ref('')
const selectedName = ref('')
const sortField = ref('began_at')
const sortDirection = ref('desc')

const coins = ref([])
const meta = ref({})

const fetchData = async (resetPagination = false) => {
    loading.value = true

    apiStore.coinsQueryParameters.filters = {
        type: selectedType.value,
        user: selectedName.value,
        status: selectedStatus.value,
        sort_by: sortField.value,
        sort_direction: sortDirection.value,
    }

    // console.log(apiStore.coinsQueryParameters.filters.user)

    const responseCoins = await apiStore.getCoinsTranscations(resetPagination)
    coins.value = responseCoins.data.data
    meta.value = responseCoins.data.meta

    loading.value = false
}

const handleFiltersChange = async () => {
    await fetchData(true)
}

/**
const toggleSort = (field) => {
    if (sortField.value === field) {
        sortDirection.value = sortDirection.value === 'asc' ? 'desc' : 'asc'
    } else {
        sortField.value = field
        sortDirection.value = 'desc'
    }
    handleFiltersChange()
}
	*/

const loadMore = async () => {
    loading.value = true
    apiStore.coinsQueryParameters.page++
    const response = await apiStore.getCoinsTranscations()
    coins.value.push(...response.data.data)
    loading.value = false
}

const formatDate = (date) => {
    if (!date) return ''
    return format(new Date(date), 'PPp')
}

const toggleSort = (field) => {
    if (sortField.value === field) {
        sortDirection.value = sortDirection.value === 'asc' ? 'desc' : 'asc'
    } else {
        sortField.value = field
        sortDirection.value = 'desc'
    }
    handleFiltersChange()
}

onMounted(async () => {
    await fetchData()
})
</script>

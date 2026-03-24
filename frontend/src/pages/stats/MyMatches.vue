<template>
    <div class="max-w-2xl mx-auto py-8">
        <h2 class="text-2xl font-bold text-gray-900 mb-6">My Match History</h2>

        <div class="space-y-4 mt-10">
            <div class="rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>ID</TableHead>
                            <TableHead>
                                <div
                                    class="flex items-center gap-2 cursor-pointer"
                                    @click="toggleSort('type')"
                                >
                                    Type
                                    <ArrowUpDown class="h-4 w-4" />
                                </div>
                            </TableHead>
                            <TableHead>
                                <div
                                    class="flex items-center gap-2 cursor-pointer"
                                    @click="toggleSort('status')"
                                >
                                    Status
                                    <ArrowUpDown class="h-4 w-4" />
                                </div>
                            </TableHead>
                            <TableHead>Created By</TableHead>
                            <TableHead>Winner</TableHead>
                            <TableHead>
                                <div
                                    class="flex items-center gap-2 cursor-pointer"
                                    @click="toggleSort('total_time')"
                                >
                                    Total Time
                                    <ArrowUpDown class="h-4 w-4" />
                                </div>
                            </TableHead>
                            <TableHead>
                                <div
                                    class="flex items-center gap-2 cursor-pointer"
                                    @click="toggleSort('began_at')"
                                >
                                    Began At
                                    <ArrowUpDown class="h-4 w-4" />
                                </div>
                            </TableHead>
                            <TableHead> Show details </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        <TableRow v-for="match in matches" :key="match.id">
                            <TableCell>{{ match.id }}</TableCell>
                            <TableCell>
                                <Badge :variant="match.type === '3' ? 'default' : 'secondary'">
                                    {{ match.type === '3' ? 'Bisca 3' : 'Bisca 9' }}
                                </Badge>
                            </TableCell>
                            <TableCell>
                                <Badge :variant="getStatusVariant(match.status)">
                                    {{ match.status }}
                                </Badge>
                            </TableCell>
                            <TableCell>{{ match.created_by?.name }}</TableCell>
                            <TableCell>{{ match.winner?.name || '-' }}</TableCell>
                            <TableCell>{{
                                match.total_time ? `${match.total_time}s` : '-'
                            }}</TableCell>
                            <TableCell>{{ formatDate(match.began_at) }}</TableCell>
                            <TableCell
                                ><RouterLink :to="{ name: 'match-view', params: { id: match.id } }"
                                    >Show match details</RouterLink
                                ></TableCell
                            >
                        </TableRow>
                        <TableRow v-if="!matches?.length">
                            <TableCell colspan="7" class="text-center h-24"
                                >No matches found</TableCell
                            >
                        </TableRow>
                    </TableBody>
                </Table>
            </div>
            <!--
            <div class="flex justify-center mb-20">
                <Button variant="outline" @click="loadMore" :disabled="loading">
                    <Loader2 v-if="loading" class="mr-2 h-4 w-4 animate-spin" />
                    Load More
                </Button>
            </div>
		-->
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
const matches = ref([])

const loading = ref(false)
const selectedType = ref('')
const selectedStatus = ref('')
const selectedWinner = ref('')
const sortField = ref('began_at')
const sortDirection = ref('desc')

const fetchData = async (resetPagination = false) => {
    loading.value = true

    const response = await apiStore.getMyGames()
    loading.value = false
    matches.value = response.data.myMatches
}

const handleFiltersChange = async () => {
    await fetchData(true)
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
/*
const loadMore = async () => {
    loading.value = true
    apiStore.matchQueryParameters.page++
    const response = await apiStore.getGames()
    matches.value.push(...response.data.data)
    loading.value = false
}*/

const getStatusVariant = (status) => {
    const variants = {
        Pending: 'secondary',
        Playing: 'default',
        Ended: 'success',
        Interrupted: 'destructive',
    }
    return variants[status] || 'default'
}

const formatDate = (date) => {
    if (!date) return ''
    return format(new Date(date), 'PPp')
}

onMounted(async () => {
    await fetchData()
})
</script>

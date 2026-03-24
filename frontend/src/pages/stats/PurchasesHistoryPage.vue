<template>
    <div class="max-w-2xl mx-auto py-8">
        <h2 class="text-2xl font-bold text-gray-900 mb-6">purchase History</h2>

        <div class="space-y-4 mt-10">
            <div class="flex gap-4">
                <Input
                    v-model="selectedUser"
                    placeholder="Search user name"
                    @input="handleFiltersChange"
                />
            </div>

            <div class="rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>ID</TableHead>
                            <TableHead> User </TableHead>
                            <TableHead> Payment type </TableHead>
                            <TableHead>Payment reference</TableHead>
                            <TableHead>Euros</TableHead>
                            <TableHead> Date </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        <TableRow v-for="purchase in purchases" :key="purchase.id">
                            <TableCell>{{ purchase.id }}</TableCell>
                            <TableCell>{{ purchase.user?.name || '-' }}</TableCell>
                            <TableCell>
                                {{ purchase.payment_type }}
                            </TableCell>
                            <TableCell>
                                {{ purchase.payment_reference }}
                            </TableCell>
                            <TableCell>{{ purchase.euros }}</TableCell>
                            <TableCell>{{ formatDate(purchase.purchase_datetime) }}</TableCell>
                        </TableRow>
                        <TableRow v-if="!purchases?.length">
                            <TableCell colspan="7" class="text-center h-24"
                                >No games found</TableCell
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
import { useStatsStore } from '@/stores/stats'

const statsStore = useStatsStore()
const purchases = ref([])

const loading = ref(false)
const selectedUser = ref('')
const sortField = ref('began_at')
const sortDirection = ref('desc')

const fetchData = async (resetPagination = false) => {
    loading.value = true

    statsStore.purchasesQueryParameters.filters = {
        user: selectedUser.value,
        sort_by: sortField.value,
        sort_direction: sortDirection.value,
    }

    const response = await statsStore.getPurchases(resetPagination)
    loading.value = false
    purchases.value = response.data.data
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

const handleFiltersChange = async () => {
    await fetchData(true)
}

const loadMore = async () => {
    loading.value = true
    statsStore.purchasesQueryParameters.page++
    const response = await statsStore.getPurchases()
    purchases.value.push(...response.data.data)
    loading.value = false
}

const formatDate = (date) => {
    if (!date) return ''
    return format(new Date(date), 'PPp')
}

onMounted(async () => {
    await fetchData()
})
</script>

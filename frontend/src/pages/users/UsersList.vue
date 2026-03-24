<template>
    <main class="max-w-4xl mx-auto mt-10 px-4">
        <h1 class="text-3xl font-bold mb-4">Lista de Users</h1>

        <section class="bg-white shadow rounded-2xl p-6">
			<div class="space-y-4 mt-10">
				<div class="flex gap-4">
					<label>Search name: </label>
					<input
						class="rounded-lg"
						v-model="selectedName"
						placeholder="Search name"
					/>

				</div>
			</div>
            <div v-if="loading">A carregar histórico...</div>

            <div v-else-if="errorMessage" class="text-red-600">
                {{ errorMessage }}
            </div>


            <table v-else class="w-full text-left border-collapse">
                <thead>
                    <tr class="border-b">
                        <th class="py-2">Photo icon</th>
                        <th class="py-2">Name</th>
                        <th class="py-2">E-mail</th>
                        <th class="py-2">Role</th>
                        <th class="py-2">Block</th>
                        <th class="py-2 text-right">Delete</th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-if="filteredUsers.length === 0">
                        <td colspan="6" class="py-4 text-center text-gray-500">
                            Ainda não tens users.
                        </td>
                    </tr>
                    <tr v-for="user in filteredUsers" :key="user.id" class="border-b last:border-b-0">
                        <td class="py-2 px-3">
                            <img
                                :src="
                                    user.photo_avatar_filename
                                        ? `${SERVER_BASE_URL}/storage/photos_avatars/${user.photo_avatar_filename}`
                                        : `${SERVER_BASE_URL}/storage/photos_avatars/anonymous.png`
                                "
                                alt="Avatar"
                                class="w-8 h-8 rounded-full object-cover"
                            />
                        </td>
                        <td class="py-2 px-3">
                            {{ user.name }}
                        </td>
                        <td class="py-2 px-3">
                            {{ user.email }}
                        </td>
                        <td
                            class="py-2 px-3 text-right"
                            :class="user.type == 'A' ? 'text-black-600' : 'text-red-600'"
                        >
                            {{ user.type == 'A' ? 'Admin' : 'Player' }}
                        </td>
                        <td v-if="user.type !== 'A'" class="py-2 px-3">
                            <button
                                class="px-3 py-1 text-sm font-medium text-yellow-700 border border-yellow-500 rounded-lg hover:bg-yellow-100 focus:outline-none focus:ring-2 focus:ring-yellow-400"
                                @click="blockUser(user)"
                            >
                                {{ user.blocked == 1 ? 'Unblock' : 'Block' }}
                            </button>
                        </td>

                        <td v-if="user.type !== 'A'" class="py-2 px-3 text-right">
                            <button
                                class="px-3 py-1 text-sm font-medium text-red-600 border border-red-600 rounded-lg hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-500"
                                @click="deleteUser(user)"
                            >
                                Delete
                            </button>
                        </td>
                    </tr>
                </tbody>
            </table>
        </section>
    </main>
</template>

<script setup>
import { ref, onMounted, inject, computed } from 'vue'
import { useAPIStore } from '@/stores/api'
import { toast } from 'vue-sonner'

const apiStore = useAPIStore()

const SERVER_BASE_URL = inject('serverBaseURL')

const users = ref([])
const loading = ref(true)
const errorMessage = ref('')

const selectedName = ref('')

const blockUser = async (user) => {
    loading.value = true
    try {
        await apiStore.blockUserFromAdmin(user)

        toast.success('Account blocked successfully')
    } catch (error) {
        console.log(error)
        toast.error(error.response?.data.message)
    } finally {
        loading.value = false
    }
}

const deleteUser = async (user) => {
    loading.value = true
    try {
        await apiStore.deleteUserFromAdmin(user)

        toast.success('Account deleted successfully')
    } catch (error) {
        console.log(error)
        toast.error(error.response?.data.message)
    } finally {
        loading.value = false
    }
}

const filteredUsers = computed(() => {
	if (!selectedName.value.trim()) {
		return users.value
	}

	const searchTerm = selectedName.value.toLowerCase().trim()

	return users.value.filter(user =>
		user.name.toLowerCase().includes(searchTerm)
	)
})

onMounted(async () => {
    try {
        const { data } = await apiStore.getUsers()
        users.value = data.data
    } catch (err) {
        console.error(err)
        errorMessage.value = 'Não foi possível carregar o utilizadores.'
    } finally {
        loading.value = false
    }
})
</script>

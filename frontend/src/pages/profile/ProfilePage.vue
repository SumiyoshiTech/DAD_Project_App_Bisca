<template>
    <div class="max-w-4xl mx-auto p-6">
        <h1 class="text-3xl font-bold mb-8">My Profile</h1>

        <div v-if="authStore.currentUser" class="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>Profile Photo</CardTitle>
                    <CardDescription>Update your profile picture</CardDescription>
                </CardHeader>
                <CardContent>
                    <div class="flex flex-col sm:flex-row items-start gap-6">
                        <div class="flex-shrink-0">
                            <Avatar class="w-32 h-32">
                                <AvatarImage
                                    v-if="authStore.currentUser.photo_avatar_filename"
                                    :src="`${serverBaseURL}/storage/photos_avatars/${authStore.currentUser.photo_avatar_filename}`"
                                    :alt="authStore.currentUser.name"
                                />
                                <AvatarFallback class="text-4xl">
                                    {{ authStore.currentUser.name?.charAt(0).toUpperCase() }}
                                </AvatarFallback>
                            </Avatar>
                        </div>

                        <div class="flex-1 space-y-3">
                            <div class="flex flex-wrap gap-2">
                                <Button @click="open" variant="outline"> Choose Photo </Button>
                                <Button v-if="files" @click="uploadPhoto">Save Photo</Button>
                                <Button v-if="files" @click="reset" variant="ghost">
                                    Cancel
                                </Button>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Account Information</CardTitle>
                    <CardDescription>Update your personal details</CardDescription>
                </CardHeader>
                <CardContent class="space-y-4">
                    <div class="space-y-2">
                        <Label for="name">Name</Label>
                        <Input
                            id="name"
                            v-model="formDataUpdateAccount.name"
                            placeholder="Enter your name"
                        />
                    </div>
                    <div class="space-y-2">
                        <Label for="name">Nickname</Label>
                        <Input
                            id="name"
                            v-model="formDataUpdateAccount.nickname"
                            placeholder="Enter your nickname"
                        />
                    </div>
                    <div class="space-y-2">
                        <Label for="email">Email</Label>
                        <Input
                            id="email"
                            v-model="formDataUpdateAccount.email"
                            type="email"
                            placeholder="Enter your email"
                        />
                    </div>
                    <div class="space-y-2">
                        <Label for="name">Password</Label>
                        <Input
                            id="name"
                            v-model="formDataUpdateAccount.password"
                            type="password"
                            placeholder="Enter your password"
                        />
                    </div>
                    <div class="space-y-2">
                        <Label for="name">Confirm password</Label>
                        <Input
                            id="name"
                            v-model="formDataUpdateAccount.confirm_password"
                            type="password"
                            placeholder="Re-enter your password to confirm"
                        />
                    </div>
                    <p v-if="errorMessageUpdateAccountData" class="text-sm text-red-600">
                        {{ errorMessageUpdateAccountData }}
                    </p>
                </CardContent>
                <CardFooter class="flex justify-between">
                    <Button @click="saveProfile" :disabled="loading"> Save Changes </Button>
                </CardFooter>
            </Card>
            <Card>
                <CardHeader>
                    <CardTitle>Delete account</CardTitle>
                    <CardDescription>
                        You can delete your account permanently. This will delete any coins you may
                        have in your account wallet
                    </CardDescription>
                </CardHeader>
                <CardContent class="space-y-4">
                    <div class="space-y-2">
                        <Label for="name">Password</Label>
                        <Input
                            id="name"
                            v-model="formDataDeleteAccount.password"
                            type="password"
                            placeholder="Enter your password"
                        />
                    </div>
                    <div class="space-y-2">
                        <Label for="name">Confirm password</Label>
                        <Input
                            id="name"
                            v-model="formDataDeleteAccount.confirm_password"
                            type="password"
                            placeholder="Re-enter your password to confirm"
                        />
                    </div>
                    <p v-if="errorMessageDeleteAccount" class="text-sm text-red-600">
                        {{ errorMessageDeleteAccount }}
                    </p>
                </CardContent>
                <CardFooter class="flex justify-between">
                    <Button @click="deleteAccount" :disabled="loading">Delete Account</Button>
                </CardFooter>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>View Games and Matches</CardTitle>
                    <CardDescription>
                        View your games, matches and stats related to them
                    </CardDescription>
                </CardHeader>
                <CardContent class="space-y-3">
                    <RouterLink to="/myGames" class="block">
                        <Button class="w-full" variant="outline"> My Games </Button>
                    </RouterLink>

                    <RouterLink to="/myMatches" class="block">
                        <Button class="w-full" variant="outline"> My Matches </Button>
                    </RouterLink>

                    <RouterLink to="/myStats" class="block">
                        <Button class="w-full" variant="outline">
                            My Stats of Games & Matches
                        </Button>
                    </RouterLink>
                </CardContent>
            </Card>
        </div>
    </div>
</template>

<script setup>
import { ref, inject, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useAPIStore } from '@/stores/api'
import { useFileDialog } from '@vueuse/core'
import { toast } from 'vue-sonner'
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'

const authStore = useAuthStore()
const apiStore = useAPIStore()
const router = useRouter()

const serverBaseURL = inject('serverBaseURL')

const loading = ref(false)

const formDataUpdateAccount = ref({
    name: '',
    nickname: '',
    email: '',
    password: '',
    confirm_password: '',
})
const errorMessageUpdateAccountData = ref('')

const formDataDeleteAccount = ref({
    password: '',
    confirm_password: '',
})
const errorMessageDeleteAccount = ref('')

watch(
    () => authStore.currentUser,
    (user) => {
        if (user) {
            formDataUpdateAccount.value = {
                name: user.name || '',
                nickname: user.nickname || '',
                email: user.email || '',
            }
        }
    },
    { immediate: true },
)

const { files, open, reset } = useFileDialog({
    accept: 'image/*',
    multiple: false,
})

const uploadPhoto = async () => {
    try {
        const response = await apiStore.uploadProfilePhoto(files.value[0])

        if (response.data && response.data.photo_avatar_filename) {
            await apiStore.patchUserPhoto(
                authStore.currentUser.id,
                response.data.photo_avatar_filename,
            )
            await authStore.getUser()

            toast.success('Profile photo updated successfully')

            reset()
        }
    } catch (error) {
        console.error('Failed to upload photo:', error)
        toast.success('Failed to upload photo. Please try again.')
    }
}

const saveProfile = async () => {
    loading.value = true
    errorMessageUpdateAccountData.value = ''

    try {
        const user = Object.assign({}, authStore.currentUser)

        if (
            formDataUpdateAccount.value.password &&
            formDataUpdateAccount.value.confirm_password &&
            formDataUpdateAccount.value.password !== formDataUpdateAccount.value.confirm_password
        ) {
            toast.error("Passwords don't match. Please try again.")
            errorMessageUpdateAccountData.value = "Passwords don't match. Please try again."
            return
        }

        user.name = formDataUpdateAccount.value.name
        user.nickname = formDataUpdateAccount.value.nickname
        user.email = formDataUpdateAccount.value.email
        user.password = formDataUpdateAccount.value.password

        await apiStore.putUser(user)
        await authStore.getUser()
        toast.success('Profile updated successfully')
    } catch (error) {
        errorMessageUpdateAccountData.value = error.response?.data.message
            ? error.response.data.message
            : ''
        toast.error(error.response?.data.message)
    } finally {
        loading.value = false
    }
}

const deleteAccount = async () => {
    loading.value = true
    errorMessageDeleteAccount.value = ''

    try {
        const user = Object.assign({}, authStore.currentUser)

        if (
            formDataDeleteAccount.value.password &&
            formDataDeleteAccount.value.confirm_password &&
            formDataDeleteAccount.value.password !== formDataDeleteAccount.value.confirm_password
        ) {
            toast.error("Passwords don't match. Please try again.")
            errorMessageDeleteAccount.value = "Passwords don't match. Please try again."
            return
        }

        await apiStore.deleteUser(user, formDataDeleteAccount.value.password)

        toast.success('Account deleted successfully')

        authStore.currentUser.value = undefined
        authStore.removeToken()

        await router.push({ name: 'login' })
    } catch (error) {
        console.log(error)
        errorMessageDeleteAccount.value = error.response?.data.message
            ? error.response.data.message
            : ''
        toast.error(error.response?.data.message)
    } finally {
        loading.value = false
    }
}
</script>

<script setup lang="ts">
const { data: interns, error } = await useFetch('/api/intern')
</script>
<template>
    <div class="flex w-full h-screen mt-12">
        <div class="w-[388px] bg-blue-300">
            <div class="bg-blue-400 h-[142px]">
                <p>location dd, filter dd,</p> 
                    <p>search bar</p>
                    <p>worker count and date range</p>
            </div>
            <div class="bg-blue-500 h-[70%] overflow-y-auto">
                <p v-if="error" class="p-2">Couldn't load interns.</p>

                <div
                v-for="intern in interns"
                :key="intern.id"
                class="px-2 py-1 border-b border-blue-300"
                >
                {{ intern.user_name }}
                </div>
            </div>
        </div>

        <div class="w-[1052px] h-screen flex flex-col gap-1">
            <div class="bg-red-300 h-[100px] flex flex-row">
                <div class="bg-gray-300 w-[40%]">
                    intern info
                </div>
                <div class="bg-gray-400 w-[60%]">selected interns attendance rate</div>
        </div>
            <div class="bg-blue-300 h-[72px] flex flex-row">
                <div class="bg-gray-200 w-[20%]"> present  </div>
                <div class="bg-gray-300 w-[20%]">late</div>
                <div class="bg-gray-400 w-[20%]">called off</div>
                <div class="bg-gray-500 w-[20%]">absent</div>
                <div class="bg-gray-600 w-[20%]">hours worked?</div>

            </div>
            
            <div class="bg-green-300 h-[124px] ">
            <div class="bg-gray-200 h-[15%]">ROW 1</div>
            <div class="bg-gray-300 flex flex-row h-full">
                put 10 most recent shifts here dawg
            </div>
            </div>
            <div class="bg-yellow-300 h-[450px]">Row 4</div>
        </div>
    </div>
</template>
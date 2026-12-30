<script setup lang="ts">
const route = useRoute();
const reward = String(route.params.reward || '').toLowerCase();
</script>

<template>
  <RewardHubPage :reward="reward" :page="1" />
</template>

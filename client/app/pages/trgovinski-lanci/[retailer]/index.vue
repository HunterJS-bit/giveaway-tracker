<script setup lang="ts">
const route = useRoute();
const retailer = String(route.params.retailer || '').toLowerCase();
</script>

<template>
  <RetailerHubPage :retailer="retailer" :page="1" />
</template>

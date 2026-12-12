<script setup lang="ts">
definePageMeta({ middleware: 'country-hub' });

const route = useRoute();
</script>

<template>
  <!-- Keyed so pagination and country changes remount the hub with fresh
       props, validation and async data. -->
  <CountryHubPage
    :key="`${route.params.country}-${route.params.page}`"
    :country="String(route.params.country || '').toLowerCase()"
    :page="Number.parseInt(String(route.params.page || ''), 10)"
  />
</template>

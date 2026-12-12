<script setup lang="ts">
definePageMeta({ middleware: 'country-hub' });

const route = useRoute();
</script>

<template>
  <!-- Keyed so switching country remounts the hub instead of reusing the
       previous country's config and async data. -->
  <CountryHubPage
    :key="String(route.params.country)"
    :country="String(route.params.country || '').toLowerCase()"
    :page="1"
  />
</template>

<script setup lang="ts">
import { ENTRY_METHOD_HUBS } from '~/utils/hubs';

const hub = ENTRY_METHOD_HUBS['bez-kupovine'];
</script>

<template>
  <AngleHubPage :hub="hub" :page="1" />
</template>

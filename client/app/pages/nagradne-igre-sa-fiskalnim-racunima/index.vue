<script setup lang="ts">
import { ENTRY_METHOD_HUBS } from '~/utils/hubs';

const hub = ENTRY_METHOD_HUBS['sa-fiskalnim-racunom'];
</script>

<template>
  <AngleHubPage :hub="hub" :page="1" />
</template>

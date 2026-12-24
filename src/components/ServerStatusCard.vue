<script setup>
import { ref, onMounted } from 'vue';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Database, RefreshCw, Server } from 'lucide-vue-next';

const health = ref(null);
const err = ref('');
const loading = ref(false);

async function load() {
  loading.value = true;
  err.value = '';
  try {
    const r = await fetch('/api/health');
    if (!r.ok) throw new Error(String(r.status));
    health.value = await r.json();
  } catch (e) {
    health.value = null;
    err.value = 'Server API tidak terdeteksi — aplikasi berjalan dalam mode file/localStorage.';
  } finally {
    loading.value = false;
  }
}
onMounted(load);
</script>

<template>
  <Card class="mb-5">
    <CardHeader class="pb-3">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <CardTitle class="flex items-center gap-2 text-base">
          <Server class="h-5 w-5" /> Status Server &amp; Database
        </CardTitle>
        <Button variant="outline" size="sm" :disabled="loading" @click="load">
          <RefreshCw :class="loading ? 'animate-spin' : ''" /> Muat Ulang
        </Button>
      </div>
      <CardDescription>Backend MVP — Node server + SQLite (node:sqlite), data hanya di mesin ini.</CardDescription>
    </CardHeader>
    <CardContent>
      <div v-if="health" class="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <span class="flex items-center gap-2">
          <Label>Storage</Label>
          <Badge>{{ health.storage === 'sqlite' ? 'SQLite aktif' : health.storage }}</Badge>
        </span>
        <span class="inline-flex items-center gap-1.5 text-muted-foreground">
          <Database class="h-4 w-4" /> {{ health.dbPath || '-' }}
        </span>
        <span class="text-muted-foreground">uptime {{ health.uptimeSec }}s · versi {{ health.version }}</span>
      </div>
      <div v-else class="text-sm text-muted-foreground">{{ err || 'Memeriksa server…' }}</div>
    </CardContent>
  </Card>
</template>

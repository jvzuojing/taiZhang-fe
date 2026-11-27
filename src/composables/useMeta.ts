import { ref } from 'vue'
import { metaApi } from '@/api'
import type { LedgerMeta } from '@/api/types'

const ledgers = ref<LedgerMeta[]>([])
let loaded = false

export function useLedgers() {
  async function load(force = false): Promise<LedgerMeta[]> {
    if (!loaded || force) {
      ledgers.value = await metaApi.ledgers()
      loaded = true
    }
    return ledgers.value
  }
  return { ledgers, load }
}

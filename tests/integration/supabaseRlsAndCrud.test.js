import fs from 'node:fs'
import path from 'node:path'
import { createClient } from '@supabase/supabase-js'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), '.env.local')
  if (!fs.existsSync(envPath)) return {}
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/)
  const out = {}
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const idx = trimmed.indexOf('=')
    if (idx === -1) continue
    out[trimmed.slice(0, idx).trim()] = trimmed.slice(idx + 1).trim()
  }
  return out
}

const envLocal = loadEnvLocal()
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || envLocal.VITE_SUPABASE_URL
const SUPABASE_KEY =
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  envLocal.VITE_SUPABASE_PUBLISHABLE_KEY ||
  envLocal.VITE_SUPABASE_ANON_KEY

const WORKER_A_EMAIL = process.env.TEST_WORKER_A_EMAIL
const WORKER_A_PASSWORD = process.env.TEST_WORKER_A_PASSWORD
const WORKER_B_EMAIL = process.env.TEST_WORKER_B_EMAIL
const WORKER_B_PASSWORD = process.env.TEST_WORKER_B_PASSWORD

function makeClient() {
  return createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

const hasWorkerCredentials = Boolean(
  SUPABASE_URL &&
    SUPABASE_KEY &&
    WORKER_A_EMAIL &&
    WORKER_A_PASSWORD &&
    WORKER_B_EMAIL &&
    WORKER_B_PASSWORD
)

describe('Supabase Anonymous Access & Configuration', () => {
  it('blocks unauthenticated access to workers, children, and food_distributions', async () => {
    if (!SUPABASE_URL || !SUPABASE_KEY) return
    const anonClient = makeClient()

    const [workersRes, childrenRes, distRes] = await Promise.all([
      anonClient.from('workers').select('*'),
      anonClient.from('children').select('*'),
      anonClient.from('food_distributions').select('*'),
    ])

    expect(workersRes.error).not.toBeNull()
    expect(childrenRes.error).not.toBeNull()
    expect(distRes.error).not.toBeNull()
  })

  it('rejects invalid worker login credentials', async () => {
    if (!SUPABASE_URL || !SUPABASE_KEY) return
    const anonClient = makeClient()
    const { data, error } = await anonClient.auth.signInWithPassword({
      email: 'nonexistent.worker@anganwadi.test',
      password: 'WrongPassword123!',
    })
    expect(data.session).toBeNull()
    expect(error).not.toBeNull()
  })
})

describe.skipIf(!hasWorkerCredentials)(
  'Supabase Multi-Worker Auth, Persistence, CRUD, and RLS Isolation',
  () => {
    const clientA = makeClient()
    const clientB = makeClient()
    let workerAId
    let workerBId
    let createdChildId

    beforeAll(async () => {
      const loginA = await clientA.auth.signInWithPassword({
        email: WORKER_A_EMAIL,
        password: WORKER_A_PASSWORD,
      })
      expect(loginA.error).toBeNull()
      workerAId = loginA.data.user.id

      const loginB = await clientB.auth.signInWithPassword({
        email: WORKER_B_EMAIL,
        password: WORKER_B_PASSWORD,
      })
      expect(loginB.error).toBeNull()
      workerBId = loginB.data.user.id
      expect(workerAId).not.toBe(workerBId)
    })

    afterAll(async () => {
      if (createdChildId) {
        await clientA.from('children').delete().eq('id', createdChildId)
      }
      await clientA.auth.signOut()
      await clientB.auth.signOut()
    })

    it('creates a child with initial distribution and persists across a new session', async () => {
      const { data, error } = await clientA.rpc('create_child_with_distribution', {
        p_full_name: 'Aarav Integration Test',
        p_date_of_birth: '2023-08-15',
        p_last_distribution_date: '2026-12-20',
        p_next_distribution_date: '2027-01-20',
        p_guardian_name: 'Kavita Test',
        p_ration_type: 'Take-Home Ration (THR)',
        p_notes: 'Automated integration test record',
      })

      expect(error).toBeNull()
      expect(data.full_name).toBe('Aarav Integration Test')
      expect(data.worker_id).toBe(workerAId)
      createdChildId = data.id

      // Re-login with a brand new client to verify database persistence
      const freshClientA = makeClient()
      const freshLogin = await freshClientA.auth.signInWithPassword({
        email: WORKER_A_EMAIL,
        password: WORKER_A_PASSWORD,
      })
      expect(freshLogin.error).toBeNull()

      const { data: fetchedChild, error: fetchErr } = await freshClientA
        .from('children')
        .select('*')
        .eq('id', createdChildId)
        .single()

      expect(fetchErr).toBeNull()
      expect(fetchedChild.full_name).toBe('Aarav Integration Test')

      const { data: distRows, error: distErr } = await freshClientA
        .from('food_distributions')
        .select('*')
        .eq('child_id', createdChildId)

      expect(distErr).toBeNull()
      expect(distRows.length).toBe(1)
      await freshClientA.auth.signOut()
    })

    it('enforces RLS isolation so Worker B cannot read, edit, delete, or inject distributions for Worker A', async () => {
      // Worker B cannot see Worker A's child
      const { data: readByB, error: readErrB } = await clientB
        .from('children')
        .select('*')
        .eq('id', createdChildId)

      expect(readErrB).toBeNull()
      expect(readByB).toEqual([])

      // Worker B cannot update Worker A's child
      const { data: updateByB } = await clientB
        .from('children')
        .update({ full_name: 'Tampered Name' })
        .eq('id', createdChildId)
        .select()

      expect(updateByB).toEqual([])

      // Worker B cannot delete Worker A's child
      const { data: deleteByB } = await clientB
        .from('children')
        .delete()
        .eq('id', createdChildId)
        .select()

      expect(deleteByB).toEqual([])

      // Worker B cannot insert food distribution pointing to Worker A's child
      const { error: injectErr } = await clientB.from('food_distributions').insert({
        child_id: createdChildId,
        worker_id: workerBId,
        distribution_date: '2026-12-23',
        next_distribution_date: '2027-01-23',
        ration_type: 'Hot Cooked Meal',
      })
      expect(injectErr).not.toBeNull()
    })

    it('allows Worker A to update, log follow-up distribution, search, and delete with cascade', async () => {
      const { data: updated, error: updateErr } = await clientA
        .from('children')
        .update({ full_name: 'Aarav Updated Test' })
        .eq('id', createdChildId)
        .select()
        .single()

      expect(updateErr).toBeNull()
      expect(updated.full_name).toBe('Aarav Updated Test')

      const { error: recErr } = await clientA.rpc('record_food_distribution', {
        p_child_id: createdChildId,
        p_distribution_date: '2026-12-23',
        p_next_distribution_date: '2027-01-25',
        p_ration_type: 'Hot Cooked Meal',
        p_notes: 'Second distribution',
      })
      expect(recErr).toBeNull()

      const { data: searched } = await clientA
        .from('children')
        .select('*')
        .ilike('full_name', '%Updated Test%')

      expect(searched.some((r) => r.id === createdChildId)).toBe(true)

      const { data: filteredByDate, error: filterErr } = await clientA
        .from('children')
        .select('*')
        .gte('next_distribution_date', '2027-01-01')
        .lte('next_distribution_date', '2027-01-31')

      expect(filterErr).toBeNull()
      expect(filteredByDate.some((r) => r.id === createdChildId)).toBe(true)

      const { data: deleted, error: delErr } = await clientA
        .from('children')
        .delete()
        .eq('id', createdChildId)
        .select('id')

      expect(delErr).toBeNull()
      expect(deleted.length).toBe(1)
      createdChildId = null
    })
  }
)

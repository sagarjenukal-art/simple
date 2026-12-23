import { supabase } from '../lib/supabase'
import { addDaysToISODate, getTodayISODate } from '../utils/dateAndAge'
import { formatDatabaseError } from '../utils/validation'

function requireClient() {
  if (!supabase) {
    throw new Error('Supabase client is not configured. Check your environment variables.')
  }
  return supabase
}

export async function fetchWorkerProfile(workerId) {
  const client = requireClient()
  const { data, error } = await client
    .from('workers')
    .select('id, email, full_name, center_name, created_at, updated_at')
    .eq('id', workerId)
    .maybeSingle()

  if (error) {
    throw new Error(formatDatabaseError(error, 'Failed to load worker profile.'))
  }
  return data
}

export async function updateWorkerProfile(workerId, { fullName, centerName }) {
  const client = requireClient()
  const { data, error } = await client
    .from('workers')
    .update({
      full_name: fullName.trim(),
      center_name: centerName?.trim() || null,
    })
    .eq('id', workerId)
    .select('id, email, full_name, center_name, created_at, updated_at')
    .single()

  if (error) {
    throw new Error(formatDatabaseError(error, 'Failed to update worker profile.'))
  }
  return data
}

export async function fetchDashboardSummary() {
  const client = requireClient()
  const today = getTodayISODate()

  const [childrenRes, distributionsCountRes] = await Promise.all([
    client
      .from('children')
      .select(
        'id, worker_id, full_name, date_of_birth, guardian_name, last_distribution_date, next_distribution_date, notes, created_at, updated_at',
        { count: 'exact' }
      )
      .order('updated_at', { ascending: false }),
    client.from('food_distributions').select('id', { count: 'exact', head: true }),
  ])

  if (childrenRes.error) {
    throw new Error(
      formatDatabaseError(childrenRes.error, 'Failed to load child records.')
    )
  }
  if (distributionsCountRes.error) {
    throw new Error(
      formatDatabaseError(
        distributionsCountRes.error,
        'Failed to load distribution totals.'
      )
    )
  }

  const children = childrenRes.data || []
  const upcomingChildren = children
    .filter((child) => child.next_distribution_date >= today)
    .sort((a, b) => a.next_distribution_date.localeCompare(b.next_distribution_date))

  const overdueChildren = children
    .filter((child) => child.next_distribution_date < today)
    .sort((a, b) => a.next_distribution_date.localeCompare(b.next_distribution_date))

  const recentlyUpdated = [...children]
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    .slice(0, 6)

  return {
    totalChildren: childrenRes.count ?? children.length,
    totalDistributions: distributionsCountRes.count ?? 0,
    upcomingCount: upcomingChildren.length,
    overdueCount: overdueChildren.length,
    nextScheduledDate: upcomingChildren[0]?.next_distribution_date || null,
    upcomingChildren: upcomingChildren.slice(0, 8),
    overdueChildren: overdueChildren.slice(0, 5),
    recentlyUpdated,
  }
}

export async function fetchChildren({
  search = '',
  filterPreset = 'all',
  customDate = '',
} = {}) {
  const client = requireClient()
  const today = getTodayISODate()

  let query = client
    .from('children')
    .select(
      'id, worker_id, full_name, date_of_birth, guardian_name, last_distribution_date, next_distribution_date, notes, created_at, updated_at'
    )

  const trimmedSearch = search.trim()
  if (trimmedSearch) {
    query = query.ilike('full_name', `%${trimmedSearch}%`)
  }

  if (filterPreset === 'overdue') {
    query = query.lt('next_distribution_date', today)
  } else if (filterPreset === 'today') {
    query = query.eq('next_distribution_date', today)
  } else if (filterPreset === 'next_7_days') {
    query = query
      .gte('next_distribution_date', today)
      .lte('next_distribution_date', addDaysToISODate(today, 7))
  } else if (filterPreset === 'next_30_days') {
    query = query
      .gte('next_distribution_date', today)
      .lte('next_distribution_date', addDaysToISODate(today, 30))
  } else if (filterPreset === 'upcoming') {
    query = query.gte('next_distribution_date', today)
  } else if (filterPreset === 'custom_date' && customDate) {
    query = query.eq('next_distribution_date', customDate)
  }

  if (
    filterPreset === 'upcoming' ||
    filterPreset === 'next_7_days' ||
    filterPreset === 'next_30_days' ||
    filterPreset === 'today' ||
    filterPreset === 'overdue'
  ) {
    query = query.order('next_distribution_date', { ascending: true })
  } else {
    query = query.order('updated_at', { ascending: false })
  }

  const { data, error } = await query
  if (error) {
    throw new Error(formatDatabaseError(error, 'Failed to load child records.'))
  }
  return data || []
}

export async function fetchChildDistributions(childId) {
  const client = requireClient()
  const { data, error } = await client
    .from('food_distributions')
    .select(
      'id, child_id, worker_id, distribution_date, next_distribution_date, ration_type, notes, created_at, updated_at'
    )
    .eq('child_id', childId)
    .order('distribution_date', { ascending: false })
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(
      formatDatabaseError(error, 'Failed to load food distribution history.')
    )
  }
  return data || []
}

export async function createChildRecord({
  fullName,
  dateOfBirth,
  lastDistributionDate,
  nextDistributionDate,
  guardianName,
  rationType,
  notes,
}) {
  const client = requireClient()
  const { data, error } = await client.rpc('create_child_with_distribution', {
    p_full_name: fullName.trim(),
    p_date_of_birth: dateOfBirth,
    p_last_distribution_date: lastDistributionDate,
    p_next_distribution_date: nextDistributionDate,
    p_guardian_name: guardianName?.trim() || null,
    p_ration_type: rationType?.trim() || 'Supplementary Nutrition',
    p_notes: notes?.trim() || null,
  })

  if (error) {
    throw new Error(formatDatabaseError(error, 'Failed to register child record.'))
  }
  return data
}

export async function updateChildRecord(
  childId,
  {
    fullName,
    dateOfBirth,
    lastDistributionDate,
    nextDistributionDate,
    guardianName,
    notes,
  }
) {
  const client = requireClient()
  const { data, error } = await client
    .from('children')
    .update({
      full_name: fullName.trim(),
      date_of_birth: dateOfBirth,
      last_distribution_date: lastDistributionDate,
      next_distribution_date: nextDistributionDate,
      guardian_name: guardianName?.trim() || null,
      notes: notes?.trim() || null,
    })
    .eq('id', childId)
    .select(
      'id, worker_id, full_name, date_of_birth, guardian_name, last_distribution_date, next_distribution_date, notes, created_at, updated_at'
    )
    .single()

  if (error) {
    throw new Error(formatDatabaseError(error, 'Failed to update child record.'))
  }
  return data
}

export async function recordChildDistribution(
  childId,
  { distributionDate, nextDistributionDate, rationType, notes }
) {
  const client = requireClient()
  const { data, error } = await client.rpc('record_food_distribution', {
    p_child_id: childId,
    p_distribution_date: distributionDate,
    p_next_distribution_date: nextDistributionDate,
    p_ration_type: rationType?.trim() || 'Supplementary Nutrition',
    p_notes: notes?.trim() || null,
  })

  if (error) {
    throw new Error(
      formatDatabaseError(error, 'Failed to record food distribution.')
    )
  }
  return data
}

export async function deleteChildRecord(childId) {
  const client = requireClient()
  const { data, error } = await client
    .from('children')
    .delete()
    .eq('id', childId)
    .select('id')

  if (error) {
    throw new Error(formatDatabaseError(error, 'Failed to delete child record.'))
  }
  if (!data || data.length === 0) {
    throw new Error('Child record was not found or cannot be deleted.')
  }
  return true
}

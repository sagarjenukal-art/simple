-- Migration: 0002_index_food_distributions_child_worker
-- Add covering composite index for food_distributions_child_worker_fkey

create index if not exists food_distributions_child_worker_idx
  on public.food_distributions (child_id, worker_id);

drop index if exists public.food_distributions_child_id_idx;

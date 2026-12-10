-- The free-plan payment lock ranks a user's rooms by creation order
-- (lib/entitlement.ts). Without this index the lookup scans the whole rooms
-- table and sorts in memory, so its cost grows with total rows, not with the
-- caller's rooms.
create index if not exists rooms_user_id_created_at_id_idx
  on rooms (user_id, created_at, id);

create table if not exists hotload_release (
  id text primary key,
  version text not null,
  applied_at text not null
);

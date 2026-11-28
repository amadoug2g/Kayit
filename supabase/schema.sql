-- Kayit · base des demandes (à coller dans Supabase : SQL Editor > New query > Run)
-- Le site peut AJOUTER une demande. Personne ne peut les lire avec la clé publique :
-- on les consulte dans le tableau de bord Supabase (Table Editor > demandes).

create table if not exists public.demandes (
  id           uuid primary key default gen_random_uuid(),
  recue_le     timestamptz not null default now(),
  canal        text not null check (canal in ('whatsapp', 'email')),
  contact      text not null check (char_length(contact) between 6 and 120),
  document     text not null check (char_length(document) <= 60),
  objectif     text not null check (objectif in ('Sécuriser', 'Construire', 'Vendre', 'Transmettre')),
  consentement boolean not null check (consentement),
  page         text check (char_length(page) <= 300),
  statut       text not null default 'nouvelle' check (statut in ('nouvelle', 'contactée', 'papiers reçus', 'analysée', 'proposition niveau 3', 'close')),
  notes        text
);

alter table public.demandes enable row level security;

-- Le site (rôle anonyme) peut seulement insérer une demande au statut « nouvelle », sans notes.
drop policy if exists "le site peut deposer une demande" on public.demandes;
create policy "le site peut deposer une demande" on public.demandes
  for insert to anon
  with check (consentement and statut = 'nouvelle' and notes is null);

-- Aucune politique de lecture, de modification ou de suppression pour anon : refusé par défaut.
revoke select, update, delete on public.demandes from anon;

-- Migration 0005 : Gestion de capacité d'accueil (églises, créneaux de culte, événements, réservations et compteur tactile)
-- Toutes les capacités restent NULL tant qu'aucune donnée réelle n'est renseignée.

ALTER TABLE churches ADD COLUMN capacity INTEGER;
ALTER TABLE churches ADD COLUMN allow_rsvp INTEGER NOT NULL DEFAULT 0;
ALTER TABLE churches ADD COLUMN capacity_source TEXT;
ALTER TABLE churches ADD COLUMN capacity_updated_at DATETIME;

ALTER TABLE directory_entries ADD COLUMN capacity INTEGER;

ALTER TABLE events ADD COLUMN capacity INTEGER;
ALTER TABLE events ADD COLUMN church_id INTEGER;
ALTER TABLE events ADD COLUMN created_by INTEGER;
ALTER TABLE events ADD COLUMN rsvp_enabled INTEGER NOT NULL DEFAULT 1;
ALTER TABLE events ADD COLUMN address TEXT;
ALTER TABLE events ADD COLUMN website TEXT;
ALTER TABLE events ADD COLUMN latitude REAL;
ALTER TABLE events ADD COLUMN longitude REAL;

CREATE INDEX IF NOT EXISTS idx_churches_capacity ON churches(capacity);
CREATE INDEX IF NOT EXISTS idx_events_church ON events(church_id);
CREATE INDEX IF NOT EXISTS idx_events_created_by ON events(created_by);

-- Créneaux de culte hebdomadaires par église
CREATE TABLE IF NOT EXISTS service_slots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  church_id INTEGER NOT NULL,
  label TEXT NOT NULL,
  day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time TEXT NOT NULL,
  end_time TEXT,
  language TEXT,
  capacity INTEGER,
  rsvp_enabled INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (church_id) REFERENCES churches(id) ON DELETE CASCADE
);

-- Compteur temps réel par (cible, date)
CREATE TABLE IF NOT EXISTS capacity_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  target_type TEXT NOT NULL CHECK (target_type IN ('church', 'service_slot', 'event')),
  target_id INTEGER NOT NULL,
  occurrence_date TEXT NOT NULL,
  headcount INTEGER NOT NULL DEFAULT 0,
  reserved_seats INTEGER NOT NULL DEFAULT 0,
  updated_by INTEGER,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (target_type, target_id, occurrence_date),
  FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Réservations de places (culte ou événement)
CREATE TABLE IF NOT EXISTS reservations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  target_type TEXT NOT NULL CHECK (target_type IN ('service_slot', 'event')),
  target_id INTEGER NOT NULL,
  occurrence_date TEXT NOT NULL,
  user_id INTEGER,
  attendee_name TEXT NOT NULL,
  attendee_contact TEXT NOT NULL,
  seats INTEGER NOT NULL DEFAULT 1 CHECK (seats BETWEEN 1 AND 20),
  booking_code TEXT UNIQUE NOT NULL,
  status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'checked_in', 'cancelled')),
  client_uuid TEXT,
  checked_in_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Journal idempotent des appuis compteur (+1 / +5 / -1 / set) pour éviter le double comptage hors ligne
CREATE TABLE IF NOT EXISTS attendance_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_uuid TEXT UNIQUE NOT NULL,
  session_id INTEGER NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('delta', 'set')),
  value INTEGER NOT NULL,
  actor_id INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (session_id) REFERENCES capacity_sessions(id) ON DELETE CASCADE,
  FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_slots_church_active ON service_slots(church_id, active);
CREATE INDEX IF NOT EXISTS idx_cap_sessions_lookup ON capacity_sessions(target_type, target_id, occurrence_date);
CREATE UNIQUE INDEX IF NOT EXISTS idx_reservations_client_uuid ON reservations(client_uuid) WHERE client_uuid IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_reservations_target ON reservations(target_type, target_id, occurrence_date, status);
CREATE INDEX IF NOT EXISTS idx_reservations_user ON reservations(user_id);

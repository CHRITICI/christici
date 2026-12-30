-- Migration 0006 : Rubriques complètes des plaquettes Christici & stockage R2
-- Messages/Enseignements, Témoignages, Ressources (Films/Ebooks), Radio en ligne, Verset du jour, Boutique, Discussions, Contacts, Médias uploadés.

-- Enrichissement de media_items pour Messages/Prédications, Enseignements, Films, Ebooks, Chansons & Clip du jour
ALTER TABLE media_items ADD COLUMN category TEXT NOT NULL DEFAULT 'general';
ALTER TABLE media_items ADD COLUMN speaker_name TEXT;
ALTER TABLE media_items ADD COLUMN church_id INTEGER;
ALTER TABLE media_items ADD COLUMN scripture_ref TEXT;
ALTER TABLE media_items ADD COLUMN language TEXT;
ALTER TABLE media_items ADD COLUMN duration_label TEXT;
ALTER TABLE media_items ADD COLUMN is_clip_of_day INTEGER NOT NULL DEFAULT 0;
ALTER TABLE media_items ADD COLUMN status TEXT NOT NULL DEFAULT 'a_verifier';
ALTER TABLE media_items ADD COLUMN source TEXT;
ALTER TABLE media_items ADD COLUMN source_ref TEXT;

CREATE INDEX IF NOT EXISTS idx_media_category ON media_items(category, published);
CREATE INDEX IF NOT EXISTS idx_media_speaker ON media_items(speaker_name);
CREATE INDEX IF NOT EXISTS idx_media_clip_day ON media_items(is_clip_of_day, published);

-- Témoignages
CREATE TABLE IF NOT EXISTS testimonies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  author_name TEXT NOT NULL,
  city TEXT,
  church_id INTEGER,
  content TEXT NOT NULL,
  media_url TEXT,
  user_id INTEGER,
  status TEXT NOT NULL DEFAULT 'a_verifier' CHECK (status IN ('a_verifier', 'verifiee', 'signalee')),
  source TEXT,
  source_ref TEXT,
  featured INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (church_id) REFERENCES churches(id) ON DELETE SET NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Radios chrétiennes en ligne
CREATE TABLE IF NOT EXISTS radio_stations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  frequency TEXT,
  city TEXT,
  country TEXT NOT NULL DEFAULT 'Togo',
  stream_url TEXT NOT NULL,
  website TEXT,
  logo_url TEXT,
  description TEXT,
  church_id INTEGER,
  status TEXT NOT NULL DEFAULT 'a_verifier' CHECK (status IN ('a_verifier', 'verifiee', 'signalee')),
  source TEXT,
  source_ref TEXT,
  sort_order INTEGER NOT NULL DEFAULT 100,
  published INTEGER NOT NULL DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (church_id) REFERENCES churches(id) ON DELETE SET NULL
);

-- Versets du jour (domaine public ex. Louis Segond 1910)
CREATE TABLE IF NOT EXISTS daily_verses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  display_date TEXT UNIQUE NOT NULL,
  reference TEXT NOT NULL,
  verse_text TEXT NOT NULL,
  translation TEXT NOT NULL DEFAULT 'Louis Segond 1910',
  reflection TEXT,
  source TEXT,
  published INTEGER NOT NULL DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Business / Boutique chrétienne (liée à une affaire de l'annuaire si applicable)
CREATE TABLE IF NOT EXISTS boutique_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  directory_entry_id INTEGER,
  title TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  item_type TEXT NOT NULL DEFAULT 'product' CHECK (item_type IN ('product', 'service', 'book', 'music')),
  price_xof INTEGER,
  description TEXT,
  image_url TEXT,
  external_url TEXT,
  contact_phone TEXT,
  status TEXT NOT NULL DEFAULT 'a_verifier' CHECK (status IN ('a_verifier', 'verifiee', 'signalee')),
  source TEXT,
  source_ref TEXT,
  featured INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (directory_entry_id) REFERENCES directory_entries(id) ON DELETE SET NULL
);

-- Discussions instantanées (visiteur <-> église / organisation / plateforme)
CREATE TABLE IF NOT EXISTS conversations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  target_type TEXT NOT NULL CHECK (target_type IN ('church', 'directory', 'profile', 'platform')),
  target_id INTEGER,
  visitor_user_id INTEGER,
  visitor_name TEXT NOT NULL,
  visitor_contact TEXT,
  subject TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (visitor_user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  conversation_id INTEGER NOT NULL,
  sender_role TEXT NOT NULL CHECK (sender_role IN ('visitor', 'owner', 'admin')),
  sender_name TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
);

-- Messages de contact Christici
CREATE TABLE IF NOT EXISTS contact_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'read', 'replied')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Registre des fichiers uploadés dans R2 (MEDIA_BUCKET)
CREATE TABLE IF NOT EXISTS media_uploads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  object_key TEXT UNIQUE NOT NULL,
  mime_type TEXT NOT NULL,
  byte_size INTEGER NOT NULL,
  uploader_id INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (uploader_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_testimonies_pub ON testimonies(published, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_radios_pub ON radio_stations(published, sort_order);
CREATE INDEX IF NOT EXISTS idx_verses_date ON daily_verses(display_date DESC);
CREATE INDEX IF NOT EXISTS idx_boutique_pub ON boutique_items(published, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_conversations_target ON conversations(target_type, target_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_chat_messages_conv ON chat_messages(conversation_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_contact_messages_status ON contact_messages(status, created_at DESC);

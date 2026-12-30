-- Migration 0004 : Catégories réelles en base, propriété des fiches, liens blog/pasteur, collecte enrichie et idempotence hors ligne
-- Note : Aucune donnée de démonstration ici (uniquement taxonomie structurelle et pays initial TG).

INSERT OR IGNORE INTO categories (slug, name, grp, icon, description, sort_order) VALUES
('associations-chretiennes', 'Associations chrétiennes', 'organisation', 'fa-people-group', 'Associations et œuvres chrétiennes', 1),
('bibliotheques-chretiennes', 'Bibliothèques & librairies chrétiennes', 'organisation', 'fa-book-open', 'Bibliothèques et librairies chrétiennes', 2),
('instituts-bibliques', 'Instituts & centres de formation biblique', 'organisation', 'fa-graduation-cap', 'Instituts bibliques et centres de formation en théologie', 3),
('centres-de-priere', 'Centres de prière', 'organisation', 'fa-hands-praying', 'Centres et maisons de prière', 4),
('camps-de-priere', 'Camps de prière', 'organisation', 'fa-campground', 'Camps et retraites de prière', 5),
('centres-formation-musicale', 'Centres de formation musicale', 'organisation', 'fa-music', 'Écoles et centres de formation musicale chrétienne', 6),
('microfinances-chretiennes', 'Microfinances chrétiennes', 'affaire', 'fa-hand-holding-dollar', 'Institutions de microfinance à valeurs chrétiennes', 1),
('hopitaux-chretiens', 'Hôpitaux & cliniques chrétiennes', 'affaire', 'fa-hospital', 'Établissements de santé chrétiens', 2),
('bars-sans-alcool', 'Bars sans alcool', 'affaire', 'fa-mug-saucer', 'Bars et cafés sans alcool', 3),
('restaurants-chretiens', 'Restaurants à restrictions chrétiennes', 'affaire', 'fa-utensils', 'Restaurants respectant des restrictions chrétiennes', 4),
('studios-chretiens', 'Studios chrétiens', 'affaire', 'fa-microphone-lines', 'Studios d''enregistrement et de production chrétiens', 5),
('librairies-chretiennes', 'Librairies chrétiennes', 'affaire', 'fa-book', 'Librairies chrétiennes', 6),
('musiciens-chretiens', 'Musiciens chrétiens', 'profil', 'fa-guitar', 'Musiciens et instrumentistes chrétiens', 1),
('groupes-musicaux-chretiens', 'Groupes musicaux chrétiens', 'profil', 'fa-users-line', 'Groupes et chorales gospel', 2),
('sociologues-chretiens', 'Sociologues chrétiens', 'profil', 'fa-user-tie', 'Sociologues et chercheurs chrétiens', 3);

INSERT OR IGNORE INTO countries (code, name, enabled, priority) VALUES ('TG', 'Togo', 1, 1);

-- Champs complémentaires sur églises, annuaire, profils
ALTER TABLE churches ADD COLUMN blog_url TEXT;
ALTER TABLE churches ADD COLUMN pastor_title TEXT;
ALTER TABLE churches ADD COLUMN pastor_phone TEXT;

ALTER TABLE directory_entries ADD COLUMN claimed_by INTEGER;
ALTER TABLE directory_entries ADD COLUMN blog_url TEXT;

ALTER TABLE profiles ADD COLUMN claimed_by INTEGER;
ALTER TABLE profiles ADD COLUMN blog_url TEXT;

-- Collecte enrichie et idempotence hors ligne sur submissions
ALTER TABLE submissions ADD COLUMN client_uuid TEXT;
ALTER TABLE submissions ADD COLUMN sub_kind TEXT;
ALTER TABLE submissions ADD COLUMN submitted_by INTEGER;
ALTER TABLE submissions ADD COLUMN country TEXT DEFAULT 'Togo';
ALTER TABLE submissions ADD COLUMN region TEXT;
ALTER TABLE submissions ADD COLUMN district TEXT;
ALTER TABLE submissions ADD COLUMN address TEXT;
ALTER TABLE submissions ADD COLUMN phone TEXT;
ALTER TABLE submissions ADD COLUMN email TEXT;
ALTER TABLE submissions ADD COLUMN website TEXT;
ALTER TABLE submissions ADD COLUMN blog_url TEXT;
ALTER TABLE submissions ADD COLUMN pastor_name TEXT;
ALTER TABLE submissions ADD COLUMN service_times TEXT;
ALTER TABLE submissions ADD COLUMN capacity INTEGER;
ALTER TABLE submissions ADD COLUMN latitude REAL;
ALTER TABLE submissions ADD COLUMN longitude REAL;
ALTER TABLE submissions ADD COLUMN gps_accuracy REAL;
ALTER TABLE submissions ADD COLUMN category_id INTEGER;
ALTER TABLE submissions ADD COLUMN photo_key TEXT;
ALTER TABLE submissions ADD COLUMN payload_json TEXT DEFAULT '{}';
ALTER TABLE submissions ADD COLUMN target_entity_type TEXT;
ALTER TABLE submissions ADD COLUMN target_entity_id INTEGER;
ALTER TABLE submissions ADD COLUMN reviewed_by INTEGER;
ALTER TABLE submissions ADD COLUMN reviewed_at DATETIME;

-- Idempotence hors ligne sur signalements et revendications
ALTER TABLE reports ADD COLUMN client_uuid TEXT;
ALTER TABLE claims ADD COLUMN client_uuid TEXT;

-- Index utiles
CREATE INDEX IF NOT EXISTS idx_churches_pastor ON churches(pastor_name);
CREATE INDEX IF NOT EXISTS idx_churches_district_city ON churches(region, city, district);
CREATE INDEX IF NOT EXISTS idx_directory_claimed_by ON directory_entries(claimed_by);
CREATE INDEX IF NOT EXISTS idx_profiles_claimed_by ON profiles(claimed_by);
CREATE UNIQUE INDEX IF NOT EXISTS idx_submissions_client_uuid ON submissions(client_uuid) WHERE client_uuid IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_submissions_submitted_by ON submissions(submitted_by);
CREATE UNIQUE INDEX IF NOT EXISTS idx_reports_client_uuid ON reports(client_uuid) WHERE client_uuid IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_claims_client_uuid ON claims(client_uuid) WHERE client_uuid IS NOT NULL;

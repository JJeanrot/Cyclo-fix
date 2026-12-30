CREATE TABLE IF NOT EXISTS clients (
  id                integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  prenom            text        NOT NULL,
  nom               text        NOT NULL,
  email             text        NOT NULL UNIQUE CHECK (email = lower(email)),
  mot_de_passe_hash text        NOT NULL,
  cree_le           timestamptz NOT NULL DEFAULT now()
);

-- Table attendue par connect-pg-simple (connexions en cours)
CREATE TABLE IF NOT EXISTS session (
  sid    varchar      PRIMARY KEY,
  sess   json         NOT NULL,
  expire timestamp(6) NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_session_expire ON session (expire);

-- Un seul code par client : un nouveau code remplace l'ancien
CREATE TABLE IF NOT EXISTS codes_reinitialisation (
  client_id  integer     PRIMARY KEY REFERENCES clients(id) ON DELETE CASCADE,
  code       char(6)     NOT NULL,
  expire_le  timestamptz NOT NULL,
  utilise_le timestamptz,
  essais     integer     NOT NULL DEFAULT 0
);

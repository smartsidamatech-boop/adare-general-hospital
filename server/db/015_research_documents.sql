BEGIN;

CREATE TABLE IF NOT EXISTS research_documents (
  id            SERIAL PRIMARY KEY,
  title         VARCHAR(240) NOT NULL,
  description   TEXT,
  category      VARCHAR(30) NOT NULL
    CHECK (category IN ('research', 'guideline', 'report', 'policy', 'other')),
  original_name VARCHAR(255) NOT NULL,
  storage_path  TEXT NOT NULL,
  file_size     INTEGER NOT NULL CHECK (file_size > 0),
  status        VARCHAR(12) NOT NULL DEFAULT 'PENDING'
    CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
  uploaded_by   INTEGER REFERENCES users(id) ON DELETE SET NULL,
  reviewed_by   INTEGER REFERENCES users(id) ON DELETE SET NULL,
  review_note   VARCHAR(1000),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  reviewed_at   TIMESTAMPTZ,
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_research_documents_public
  ON research_documents (reviewed_at DESC, id DESC) WHERE status = 'APPROVED';
CREATE INDEX IF NOT EXISTS idx_research_documents_status
  ON research_documents (status, created_at DESC);

COMMIT;

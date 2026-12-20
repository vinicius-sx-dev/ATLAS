-- Revision precondition for editorial changes made before publication.
ALTER TABLE diagnostic_item ADD COLUMN editorial_revision integer NOT NULL DEFAULT 1
 CHECK (editorial_revision >= 1);

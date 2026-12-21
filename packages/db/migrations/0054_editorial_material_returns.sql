CREATE INDEX editorial_action_return_lookup
  ON editorial_action(entry_id, revision, occurred_at DESC, id DESC)
  WHERE action = 'return';

-- Returned is an editorial projection of an editable draft. Keep the stored
-- lifecycle and the published version unchanged.
CREATE VIEW editorial_material_return AS
SELECT DISTINCT ON (e.entry_id, e.revision)
  e.entry_id, e.revision, e.note
FROM editorial_action e
JOIN editorial_revision r ON r.entry_id=e.entry_id AND r.revision=e.revision
WHERE e.action='return' AND r.state='draft'
ORDER BY e.entry_id,e.revision,e.occurred_at DESC,e.id DESC;

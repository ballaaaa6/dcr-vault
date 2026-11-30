DELETE FROM vault_codes
WHERE label IN ('VAULT100-X1000-30NOV26', 'VAULT50-X500-30NOV26')
  AND code_text IS NULL
  AND NOT EXISTS (SELECT 1 FROM vault_code_uses WHERE code_id = vault_codes.id);

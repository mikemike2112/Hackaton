-- 004_certificates.sql – certificati di competenza (D24).
-- Un certificato è un tentativo superato (score >= pass_score del test): niente tabella nuova.

alter table attempts add column if not exists candidate_name text;  -- nome stampato sul certificato (chiesto allo start)
alter table attempts add column if not exists cert_code text unique; -- es. CLD-2026-7F3A9C, solo se superato

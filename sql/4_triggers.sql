-- STEP 4: the 7 triggers worth keeping (there were 15). Safe to re-run.
--
-- REMOVED because a CHECK in 1_tables.sql already does it (nothing to write in Node):
--   date_fin >= date_debut on Autorisation, Responsabilite and Prescription.
--
-- REMOVED, SO YOUR NODE CODE MUST CHECK IT:
--   1. Before a doctor writes to Consultation, Diagnostic, Prescription or Contenir:
--      the existing consultation (if any) must be theirs, and they need write access
--      to its patient. No row returned = refuse with 403:
--          SELECT 1 FROM Vue_Acces
--          WHERE id_compte = ? AND id_patient = ? AND role = 'medecin'
--            AND niveau_acces IN ('ecriture', 'complet');
--   2. Before sending a Message that has an id_patient, the sender needs access to them:
--          SELECT 1 FROM Vue_Acces WHERE id_compte = ? AND id_patient = ?;
--   Take id_compte from the session, and for existing consultations take id_patient
--   from the Consultation row. Never trust a form for either.
SET NAMES utf8mb4;
USE SilaHealthWeb;

DELIMITER $$

-- ───────────── 1. Patient: generate the file number, e.g. P202610-3FA9C1 ─────────────
DROP TRIGGER IF EXISTS trg_patient_bi$$
CREATE TRIGGER trg_patient_bi BEFORE INSERT ON Patient FOR EACH ROW
BEGIN
    IF NEW.numero_dossier IS NULL OR NEW.numero_dossier = '' THEN
        SET NEW.numero_dossier =
            CONCAT('P', DATE_FORMAT(CURDATE(), '%Y%m'), '-', UPPER(SUBSTRING(MD5(RAND()), 1, 6)));
    END IF;
END$$

-- ───────────── 2. Interaction: store each pair as (smaller id, larger id) ─────────────
DROP TRIGGER IF EXISTS trg_interaction_bi$$
CREATE TRIGGER trg_interaction_bi BEFORE INSERT ON Interaction FOR EACH ROW
BEGIN
    DECLARE tmp BIGINT;
    IF NEW.id_medicament_1 = NEW.id_medicament_2 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A drug cannot interact with itself.';
    END IF;
    IF NEW.id_medicament_1 > NEW.id_medicament_2 THEN
        SET tmp = NEW.id_medicament_1;
        SET NEW.id_medicament_1 = NEW.id_medicament_2;
        SET NEW.id_medicament_2 = tmp;
    END IF;
END$$

-- ───────────── 3. Patient safety: refuse contra-indicated drugs ─────────────
DROP TRIGGER IF EXISTS trg_contenir_bi$$
CREATE TRIGGER trg_contenir_bi BEFORE INSERT ON Contenir FOR EACH ROW
BEGIN
    DECLARE v_pat BIGINT;
    SELECT c.id_patient INTO v_pat
      FROM Prescription p JOIN Consultation c ON c.id_consultation = p.id_consultation
     WHERE p.id_prescription = NEW.id_prescription;
    IF EXISTS (
        SELECT 1
          FROM Vue_Medicaments_Actifs a
          JOIN Interaction i ON i.id_medicament_1 = LEAST(a.id_medicament, NEW.id_medicament)
                            AND i.id_medicament_2 = GREATEST(a.id_medicament, NEW.id_medicament)
         WHERE a.id_patient = v_pat AND i.gravite = 'contre-indiquee'
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Contra-indicated interaction with a drug this patient already takes.';
    END IF;
END$$

-- ───────────── 4. Audit: access granted ─────────────
DROP TRIGGER IF EXISTS trg_autorisation_ai$$
CREATE TRIGGER trg_autorisation_ai AFTER INSERT ON Autorisation FOR EACH ROW
BEGIN
    INSERT INTO Journal_Audit (table_nom, action, details)
    VALUES ('Autorisation', 'GRANT',
            CONCAT('patient ', NEW.id_patient, ' -> doctor ', NEW.id_medecin, ' (', NEW.niveau_acces, ')'));
END$$

-- ───────────── 5. Audit: access revoked ─────────────
DROP TRIGGER IF EXISTS trg_autorisation_ad$$
CREATE TRIGGER trg_autorisation_ad AFTER DELETE ON Autorisation FOR EACH ROW
BEGIN
    INSERT INTO Journal_Audit (table_nom, action, details)
    VALUES ('Autorisation', 'REVOKE',
            CONCAT('patient ', OLD.id_patient, ' -x- doctor ', OLD.id_medecin, ' (was ', OLD.niveau_acces, ')'));
END$$

-- ───────────── 6. Audit: prescription status changed ─────────────
DROP TRIGGER IF EXISTS trg_prescription_au$$
CREATE TRIGGER trg_prescription_au AFTER UPDATE ON Prescription FOR EACH ROW
BEGIN
    IF NOT (OLD.statut <=> NEW.statut) THEN
        INSERT INTO Journal_Audit (table_nom, action, details)
        VALUES ('Prescription', 'STATUS',
                CONCAT('prescription ', NEW.id_prescription, ': ', OLD.statut, ' -> ', NEW.statut));
    END IF;
END$$

-- ───────────── 7. Audit: consultation status changed ─────────────
DROP TRIGGER IF EXISTS trg_consultation_au$$
CREATE TRIGGER trg_consultation_au AFTER UPDATE ON Consultation FOR EACH ROW
BEGIN
    IF NOT (OLD.statut <=> NEW.statut) THEN
        INSERT INTO Journal_Audit (table_nom, action, details)
        VALUES ('Consultation', 'STATUS',
                CONCAT('consultation ', NEW.id_consultation, ': ', OLD.statut, ' -> ', NEW.statut));
    END IF;
END$$

DROP TRIGGER IF EXISTS trg_autorisation_au$$
CREATE TRIGGER trg_autorisation_au AFTER UPDATE ON Autorisation FOR EACH ROW
BEGIN
    IF NOT (OLD.date_fin <=> NEW.date_fin) THEN
    INSERT INTO Journal_Audit (table_nom, action, details)
    VALUES ('Autorisation', 'END DATE',
        CONCAT('patient ', NEW.id_patient, ' / doctor ', NEW.id_medecin,
               ': end date ', IFNULL(OLD.date_fin, 'none'), ' -> ', IFNULL(NEW.date_fin, 'none')));
END IF;
END$$
DELIMITER ;

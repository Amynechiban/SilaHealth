-- STEP 3: views (saved SELECTs that your Node code reads). Safe to re-run.
SET NAMES utf8mb4;
USE SilaHealthWeb;

-- ═════════════ Consultations and active drugs ═════════════
-- Consultations with the doctor's full name
CREATE OR REPLACE VIEW Vue_Consultations_Detail AS
SELECT c.id_consultation, c.id_patient, c.id_medecin,
       c.date_heure_consultation, c.statut, c.motif, c.observation, c.compte_rendu,
       CONCAT(m.prenom, ' ', m.nom) AS medecin
FROM Consultation c
JOIN Medecin m ON m.id_medecin = c.id_medecin;

-- Drugs each patient takes now: active prescription that has not ended (the last day still counts)
CREATE OR REPLACE VIEW Vue_Medicaments_Actifs AS
SELECT DISTINCT c.id_patient, ct.id_medicament
FROM Contenir ct
JOIN Prescription p  ON p.id_prescription = ct.id_prescription
JOIN Consultation c  ON c.id_consultation = p.id_consultation
WHERE p.statut = 'active' AND (p.date_fin IS NULL OR p.date_fin >= CURDATE());

-- ═════════════ Access control ═════════════
-- Who may see which patient. Doctors: active Autorisation. Tutors: active Responsabilite
-- (always 'lecture'). Patients: themselves ('lecture').
CREATE OR REPLACE VIEW Vue_Acces AS
SELECT m.id_compte, 'medecin' AS role, a.id_patient, a.niveau_acces
FROM Autorisation a JOIN Medecin m ON m.id_medecin = a.id_medecin
WHERE a.date_debut <= CURDATE() AND (a.date_fin IS NULL OR a.date_fin >= CURDATE())
UNION ALL
SELECT t.id_compte, 'tuteur', r.id_patient, 'lecture'
FROM Responsabilite r JOIN Tuteur t ON t.id_tuteur = r.id_tuteur
WHERE r.date_debut <= CURDATE() AND (r.date_fin IS NULL OR r.date_fin >= CURDATE())
UNION ALL
SELECT p.id_compte, 'patient', p.id_patient, 'lecture'
FROM Patient p WHERE p.id_compte IS NOT NULL;

-- A doctor's currently authorised patients
CREATE OR REPLACE VIEW Vue_Patients_Autorises AS
SELECT a.id_medecin, p.id_patient, p.numero_dossier, p.nom, p.prenom, a.niveau_acces, a.date_fin
FROM Autorisation a JOIN Patient p ON p.id_patient = a.id_patient
WHERE a.date_debut <= CURDATE() AND (a.date_fin IS NULL OR a.date_fin >= CURDATE());

-- ═════════════ Patient file sections ═════════════
CREATE OR REPLACE VIEW Vue_Diagnostics_Detail AS
SELECT c.id_patient, d.id_diagnostic, d.date_diagnostic, ma.nom AS maladie, ma.code_cim,
       d.gravite, d.statut_diagnostic, d.description
FROM Diagnostic d
JOIN Consultation c ON c.id_consultation = d.id_consultation
JOIN Maladie ma     ON ma.id_maladie = d.id_maladie;

CREATE OR REPLACE VIEW Vue_Prescriptions_Detail AS
SELECT c.id_patient, p.id_prescription, p.date_prescription, p.date_debut, p.date_fin, p.statut,
       me.nom AS medicament, me.substance_active,
       ct.dose_par_prise, ct.frequence, ct.duree_traitement, ct.voie_administration
FROM Prescription p
JOIN Consultation c ON c.id_consultation = p.id_consultation
JOIN Contenir ct    ON ct.id_prescription = p.id_prescription
JOIN Medicament me  ON me.id_medicament = ct.id_medicament;

-- Every known interaction with drug names (used to preview a new prescription)
CREATE OR REPLACE VIEW Vue_Interactions_Detail AS
SELECT i.id_medicament_1, i.id_medicament_2, m1.nom AS medicament_1, m2.nom AS medicament_2,
       i.gravite, i.description, i.precaution
FROM Interaction i
JOIN Medicament m1 ON m1.id_medicament = i.id_medicament_1
JOIN Medicament m2 ON m2.id_medicament = i.id_medicament_2;

-- Interactions among the drugs a patient is currently taking
CREATE OR REPLACE VIEW Vue_Interactions_Patient AS
SELECT a1.id_patient, d.medicament_1, d.medicament_2, d.gravite, d.description, d.precaution
FROM Vue_Medicaments_Actifs a1
JOIN Vue_Medicaments_Actifs a2 ON a2.id_patient = a1.id_patient
JOIN Vue_Interactions_Detail d ON d.id_medicament_1 = a1.id_medicament
                              AND d.id_medicament_2 = a2.id_medicament;

-- Doctors with their specialties (one line per doctor)
CREATE OR REPLACE VIEW Vue_Medecins_Specialites AS
SELECT m.id_medecin, m.nom, m.prenom,
       (SELECT GROUP_CONCAT(s.nom ORDER BY s.nom SEPARATOR ', ')
          FROM Medecin_Specialite ms JOIN Specialite s ON s.id_specialite = ms.id_specialite
         WHERE ms.id_medecin = m.id_medecin) AS specialites
FROM Medecin m;

CREATE OR REPLACE VIEW Vue_Autorisations_Detail AS
SELECT a.id_medecin, CONCAT(m.prenom, ' ', m.nom) AS medecin, ms.specialites,
       a.id_patient, CONCAT(p.prenom, ' ', p.nom) AS patient,
       a.niveau_acces, a.date_debut, a.date_fin
FROM Autorisation a
JOIN Medecin m                   ON m.id_medecin = a.id_medecin
JOIN Vue_Medecins_Specialites ms ON ms.id_medecin = a.id_medecin
JOIN Patient p                   ON p.id_patient = a.id_patient;

CREATE OR REPLACE VIEW Vue_Responsabilites_Detail AS
SELECT r.id_tuteur, CONCAT(t.prenom, ' ', t.nom) AS tuteur,
       r.id_patient, CONCAT(p.prenom, ' ', p.nom) AS patient,
       r.lien_parente, r.date_debut, r.date_fin
FROM Responsabilite r
JOIN Tuteur t  ON t.id_tuteur = r.id_tuteur
JOIN Patient p ON p.id_patient = r.id_patient;

-- ═════════════ Messages ═════════════
CREATE OR REPLACE VIEW Vue_Messages_Recus AS
SELECT m.id_compte_destinataire AS id_compte, m.id_message, c.nom_utilisateur AS de, m.objet,
       m.date_heure_envoi, IF(m.date_heure_lecture IS NULL, 'NEW', 'read') AS etat, m.id_patient
FROM Message m JOIN Compte c ON c.id_compte = m.id_compte_expediteur;

CREATE OR REPLACE VIEW Vue_Messages_Envoyes AS
SELECT m.id_compte_expediteur AS id_compte, m.id_message, c.nom_utilisateur AS a, m.objet,
       m.date_heure_envoi, m.date_heure_lecture
FROM Message m JOIN Compte c ON c.id_compte = m.id_compte_destinataire;

-- ═════════════ Admin pages only (check the role in Node) ═════════════
CREATE OR REPLACE VIEW Vue_Messages_Admin AS
SELECT m.id_message, e.nom_utilisateur AS de, d.nom_utilisateur AS a, m.objet,
       m.date_heure_envoi, m.date_heure_lecture
FROM Message m
JOIN Compte e ON e.id_compte = m.id_compte_expediteur
JOIN Compte d ON d.id_compte = m.id_compte_destinataire;

-- Accounts without the password column
CREATE OR REPLACE VIEW Vue_Comptes AS
SELECT id_compte, nom_utilisateur, email, role, actif, date_derniere_connexion FROM Compte;

CREATE OR REPLACE VIEW Vue_Patients_Resume AS
SELECT id_patient, numero_dossier, nom, prenom, sexe, date_naissance, groupe_sanguin, telephone, id_compte
FROM Patient;

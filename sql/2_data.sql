-- STEP 2: demo data (fictional). Every account has the password demo1234.
-- Run once, right after 1_tables.sql.
SET NAMES utf8mb4;
USE SilaHealthWeb;

INSERT INTO Compte
    (id_compte, nom_utilisateur, mot_de_passe_hash, actif, email, role, date_creation, date_derniere_connexion)
VALUES
    (6,'admin','demo1234',1,'admin@example.test','admin','2026-10-22 17:39:09',NULL),
    (7,'dr.alami','demo1234',1,'dr.alami@example.test','medecin','2026-10-22 17:39:09','2026-10-22 17:40:12'),
    (8,'dr.bennis','demo1234',1,'dr.bennis@example.test','medecin','2026-10-22 17:39:09',NULL),
    (9,'dr.mansouri','demo1234',1,'dr.mansouri@example.test','medecin','2026-10-22 17:39:09',NULL),
    (10,'dr.tazi','demo1234',1,'dr.tazi@example.test','medecin','2026-10-22 17:39:09',NULL),
    (11,'yassine','demo1234',1,'yassine@example.test','patient','2026-10-22 17:39:09',NULL),
    (12,'salma','demo1234',1,'salma@example.test','patient','2026-10-22 17:39:09',NULL),
    (13,'omar','demo1234',1,'omar@example.test','patient','2026-10-22 17:39:09',NULL),
    (14,'amina','demo1234',0,'amina@example.test','patient','2026-10-22 17:39:09',NULL),
    (15,'nadia','demo1234',1,'nadia@example.test','tuteur','2026-10-22 17:39:09',NULL),
    (16,'hassan','demo1234',1,'hassan@example.test','tuteur','2026-10-22 17:39:09',NULL);

INSERT INTO Medecin
    (id_medecin, nom, prenom, telephone, numero_professionnel, adresse_professionnelle, id_compte)
VALUES
    (3,'Alami','Karim','0600000101','DEMO-MED-001','Cabinet fictif, Agdal, Rabat',7),
    (4,'Bennis','Leila','0600000102','DEMO-MED-002','Cabinet fictif, Hassan, Rabat',8),
    (5,'Mansouri','Youssef','0600000103','DEMO-MED-003','Cabinet fictif, Hay Riad, Rabat',9),
    (6,'Tazi','Imane','0600000104','DEMO-MED-004','Cabinet fictif, Centre, Sale',10);

INSERT INTO Patient
    (id_patient, numero_dossier, nom, prenom, adresse, groupe_sanguin, telephone, sexe, date_naissance, allergies, antecedents_medicaux, id_compte)
VALUES
    (3,'DEMO-P001','Idrissi','Yassine','Rabat','O+','0610000101','M','1990-05-17','Penicilline','Hypertension suivie',11),
    (4,'DEMO-P002','Berrada','Salma','Sale','A+','0610000102','F','1998-11-08',NULL,'Rhinite saisonniere',12),
    (5,'DEMO-P003','El Fassi','Omar','Temara','B+','0610000103','M','1985-02-21',NULL,NULL,13),
    (6,'DEMO-P004','Bennani','Amina','Rabat','AB+','0610000104','F','1965-07-12','Latex','Suivi cardiovasculaire',14),
    (7,'DEMO-P005','Idrissi','Lina','Rabat','A-','0620000101','F','2015-03-02',NULL,NULL,NULL),
    (8,'DEMO-P006','El Fassi','Adam','Temara','O-','0620000102','M','2018-09-14','Arachide',NULL,NULL);

INSERT INTO Tuteur
    (id_tuteur, nom, prenom, telephone, adresse, id_compte)
VALUES
    (2,'Idrissi','Nadia','0620000101','Rabat',15),
    (3,'El Fassi','Hassan','0620000102','Temara',16);

INSERT INTO Specialite
    (id_specialite, nom, description)
VALUES
    (3,'Cardiologie','Suivi cardiovasculaire'),
    (4,'Pediatrie','Suivi des enfants'),
    (5,'Medecine generale','Consultations de premier recours'),
    (6,'Dermatologie','Affections cutanees');

INSERT INTO Maladie
    (id_maladie, nom, description, categorie, code_cim)
VALUES
    (3,'Hypertension essentielle','Suivi de la pression arterielle','Cardiovasculaire','I10'),
    (4,'Rhinite allergique','Symptomes saisonniers','Allergologie','J30.4'),
    (5,'Infection respiratoire aigue','Episode respiratoire','Respiratoire','J06.9'),
    (6,'Dermatite atopique','Atteinte cutanee','Dermatologie','L20.9'),
    (7,'Cephalee','Douleur de la tete','Neurologie','R51');

INSERT INTO Medicament
    (id_medicament, nom, forme, description, dosage_reference, substance_active)
VALUES
    (4,'Amlodipine','comprime','Produit de demonstration','5 mg','amlodipine'),
    (5,'Paracetamol','comprime','Produit de demonstration','500 mg','paracetamol'),
    (6,'Cetirizine','comprime','Produit de demonstration','10 mg','cetirizine'),
    (7,'Aspirine','comprime','Produit de demonstration','100 mg','acide acetylsalicylique'),
    (8,'Warfarine','comprime','Produit de demonstration','5 mg','warfarine'),
    (9,'Ibuprofene','comprime','Produit de demonstration','200 mg','ibuprofene');

INSERT INTO Interaction
    (id_medicament_1, id_medicament_2, gravite, description, precaution)
VALUES
    (7,8,'majeure','Association utilisee pour tester une alerte','Verifier la prescription'),
    (8,9,'contre-indiquee','Regle fictive de blocage pour test logiciel','Scenario de test uniquement');

INSERT INTO Medecin_Specialite
    (id_medecin, id_specialite)
VALUES
    (3,3),
    (4,4),
    (3,5),
    (5,5),
    (6,6);

INSERT INTO Autorisation
    (id_medecin, id_patient, niveau_acces, date_debut, date_fin)
VALUES
    (3,3,'complet','2026-07-24',NULL),
    (3,6,'ecriture','2026-07-24',NULL),
    (4,7,'complet','2026-07-24',NULL),
    (4,8,'ecriture','2026-07-24',NULL),
    (5,3,'lecture','2026-09-22','2026-11-21'),
    (5,4,'ecriture','2026-07-24',NULL),
    (5,5,'complet','2026-07-24',NULL),
    (6,3,'lecture','2026-10-29','2026-12-21'),
    (6,4,'ecriture','2026-09-22','2026-11-21'),
    (6,5,'lecture','2026-08-23','2026-10-21');

INSERT INTO Responsabilite
    (id_tuteur, id_patient, lien_parente, date_debut, date_fin)
VALUES
    (2,3,'epouse','2025-10-22',NULL),
    (2,7,'mere','2025-10-22',NULL),
    (3,5,'frere','2026-07-24','2026-10-21'),
    (3,8,'pere','2025-10-22',NULL);

INSERT INTO Consultation
    (id_consultation, date_heure_consultation, statut, motif, observation, compte_rendu, id_patient, id_medecin)
VALUES
    (2,'2026-10-08 10:00:00','realisee','Controle de tension','Patient venu pour son suivi','Poursuite du suivi',3,3),
    (3,'2026-10-15 10:00:00','realisee','Eternuements saisonniers','Symptomes rapportes depuis une semaine','Suivi selon evolution',4,5),
    (4,'2026-10-17 10:00:00','realisee','Cephalees','Evaluation realisee','Reevaluation si persistance',5,5),
    (5,'2026-10-02 10:00:00','realisee','Suivi cardiovasculaire','Consultation de suivi','Prochain controle planifie',6,3),
    (6,'2026-10-19 10:00:00','realisee','Toux et rhume','Enfant accompagne de sa mere','Conseils expliques au tuteur',7,4),
    (7,'2026-10-20 10:00:00','realisee','Irritation cutanee','Lesions examinees','Suivi dermatologique',4,6),
    (8,'2026-10-29 10:00:00','planifiee','Controle de suivi',NULL,NULL,3,3),
    (9,'2026-10-24 10:00:00','planifiee','Consultation pediatrique',NULL,NULL,8,4),
    (10,'2026-10-12 10:00:00','annulee','Controle reporte',NULL,NULL,5,5),
    (11,'2026-10-14 10:00:00','absent','Bilan pediatrique',NULL,NULL,8,4);

INSERT INTO Diagnostic
    (id_diagnostic, date_diagnostic, description, commentaire, gravite, statut_diagnostic, id_consultation, id_maladie)
VALUES
    (2,'2026-10-08','Hypertension connue','Donnee fictive de test','moderee','confirme',2,3),
    (3,'2026-10-15','Symptomes saisonniers','Donnee fictive de test','faible','confirme',3,4),
    (4,'2026-10-17','Cephalee en cours devaluation','Donnee fictive de test','faible','suspecte',4,7),
    (5,'2026-10-19','Episode resolu au suivi','Donnee fictive de test','faible','gueri',6,5),
    (6,'2026-10-20','Dermatite suivie','Donnee fictive de test','moderee','confirme',7,6);

INSERT INTO Prescription
    (id_prescription, date_prescription, date_debut, date_fin, instructions, statut, commentaire, id_consultation)
VALUES
    (2,'2026-10-08','2026-10-08',NULL,'Exemple de test, sans valeur therapeutique','active','Prescription fictive',2),
    (3,'2026-10-15','2026-10-15',NULL,'Exemple de test, sans valeur therapeutique','active','Prescription fictive',3),
    (4,'2026-10-17','2026-10-17',NULL,'Exemple de test, sans valeur therapeutique','terminee','Prescription fictive',4),
    (5,'2026-10-02','2026-10-02',NULL,'Exemple de test, sans valeur therapeutique','active','Prescription fictive',5),
    (6,'2026-10-19','2026-10-19',NULL,'Exemple de test, sans valeur therapeutique','terminee','Prescription fictive',6),
    (7,'2026-10-20','2026-10-20',NULL,'Exemple de test, sans valeur therapeutique','annulee','Prescription fictive',7);

INSERT INTO Contenir
    (id_prescription, id_medicament, dose_par_prise, frequence, duree_traitement, voie_administration, instructions_prise)
VALUES
    (2,4,'Dose de test','Frequence de test','Duree de test','orale','Ne pas utiliser comme prescription reelle'),
    (3,5,'Dose de test','Frequence de test','Duree de test','orale','Deuxieme ligne pour tester une ordonnance multiple'),
    (3,6,'Dose de test','Frequence de test','Duree de test','orale','Ne pas utiliser comme prescription reelle'),
    (4,5,'Dose de test','Frequence de test','Duree de test','orale','Ne pas utiliser comme prescription reelle'),
    (5,8,'Dose de test','Frequence de test','Duree de test','orale','Ne pas utiliser comme prescription reelle'),
    (6,5,'Dose de test','Frequence de test','Duree de test','orale','Ne pas utiliser comme prescription reelle'),
    (7,6,'Dose de test','Frequence de test','Duree de test','orale','Ne pas utiliser comme prescription reelle');

INSERT INTO Message
    (id_message, objet, contenu, date_heure_envoi, date_heure_lecture, id_compte_expediteur, id_compte_destinataire, id_patient)
VALUES
    (4,'Suivi disponible','Le compte rendu de votre consultation est disponible.','2026-10-10 14:00:00','2026-10-10 16:00:00',7,11,3),
    (5,'Prochain rendez-vous','Pouvez-vous confirmer mon prochain rendez-vous ?','2026-10-21 14:00:00',NULL,11,7,3),
    (6,'Suivi de Lina','Le compte rendu de Lina est disponible dans son dossier.','2026-10-20 14:00:00',NULL,8,15,7),
    (7,'Merci','Merci, jai pu consulter le dossier.','2026-10-21 14:00:00','2026-10-21 16:00:00',15,8,7),
    (8,'Bienvenue','Votre compte de demonstration est actif.','2026-10-07 14:00:00',NULL,6,9,NULL),
    (9,'Documents disponibles','Votre consultation a ete enregistree.','2026-10-16 14:00:00','2026-10-16 16:00:00',9,12,4);

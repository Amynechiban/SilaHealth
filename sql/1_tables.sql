-- STEP 1: creates the database and its tables.
-- WARNING: running this again ERASES SilaHealthWeb and starts fresh.
-- It does not touch your original SilaHealth database.
SET NAMES utf8mb4;
DROP DATABASE IF EXISTS SilaHealthWeb;
CREATE DATABASE SilaHealthWeb CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE SilaHealthWeb;

-- ───────────── People and accounts ─────────────
-- Login accounts. The person behind it is in Medecin, Patient or Tuteur (same id_compte)
CREATE TABLE Compte (
    id_compte               int NOT NULL AUTO_INCREMENT,
    nom_utilisateur         varchar(50) NOT NULL,
    mot_de_passe_hash       varchar(255) NOT NULL,
    actif                   tinyint(1) NOT NULL DEFAULT 1,
    email                   varchar(150) NOT NULL,
    role                    varchar(20) NOT NULL,
    date_creation           datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
    date_derniere_connexion datetime,
    PRIMARY KEY (id_compte),
    UNIQUE (nom_utilisateur),
    UNIQUE (email),
    CONSTRAINT ck_compte_role CHECK ((role in ('medecin', 'patient', 'tuteur', 'admin')))
);

CREATE TABLE Medecin (
    id_medecin              int NOT NULL AUTO_INCREMENT,
    nom                     varchar(100) NOT NULL,
    prenom                  varchar(100) NOT NULL,
    telephone               varchar(20) NOT NULL,
    numero_professionnel    varchar(30) NOT NULL,
    adresse_professionnelle varchar(255) NOT NULL,
    id_compte               int NOT NULL,
    PRIMARY KEY (id_medecin),
    UNIQUE (numero_professionnel),
    UNIQUE (id_compte),
    CONSTRAINT fk_medecin_compte FOREIGN KEY (id_compte) REFERENCES Compte (id_compte)
);

-- id_compte may be NULL: a child has a file but no login. numero_dossier is filled by a trigger
CREATE TABLE Patient (
    id_patient           int NOT NULL AUTO_INCREMENT,
    numero_dossier       varchar(30) NOT NULL,
    nom                  varchar(100) NOT NULL,
    prenom               varchar(100) NOT NULL,
    adresse              varchar(255) NOT NULL,
    groupe_sanguin       varchar(3) NOT NULL,
    telephone            varchar(20) NOT NULL,
    sexe                 char(1) NOT NULL,
    date_naissance       date NOT NULL,
    allergies            text,
    antecedents_medicaux text,
    id_compte            int,
    PRIMARY KEY (id_patient),
    UNIQUE (numero_dossier),
    UNIQUE (id_compte),
    CONSTRAINT fk_patient_compte FOREIGN KEY (id_compte) REFERENCES Compte (id_compte),
    CONSTRAINT ck_patient_groupe CHECK ((groupe_sanguin in ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'))),
    CONSTRAINT ck_patient_sexe CHECK ((sexe in ('M', 'F')))
);

CREATE TABLE Tuteur (
    id_tuteur int NOT NULL AUTO_INCREMENT,
    nom       varchar(100) NOT NULL,
    prenom    varchar(100) NOT NULL,
    telephone varchar(20) NOT NULL,
    adresse   varchar(255) NOT NULL,
    id_compte int NOT NULL,
    PRIMARY KEY (id_tuteur),
    UNIQUE (id_compte),
    CONSTRAINT fk_tuteur_compte FOREIGN KEY (id_compte) REFERENCES Compte (id_compte)
);


-- ───────────── Reference data ─────────────
CREATE TABLE Specialite (
    id_specialite int NOT NULL AUTO_INCREMENT,
    nom           varchar(100) NOT NULL,
    description   text,
    PRIMARY KEY (id_specialite),
    UNIQUE (nom)
);

CREATE TABLE Maladie (
    id_maladie  int NOT NULL AUTO_INCREMENT,
    nom         varchar(150) NOT NULL,
    description text,
    categorie   varchar(100) NOT NULL,
    code_cim    varchar(10) NOT NULL,
    PRIMARY KEY (id_maladie),
    UNIQUE (code_cim)
);

CREATE TABLE Medicament (
    id_medicament    int NOT NULL AUTO_INCREMENT,
    nom              varchar(150) NOT NULL,
    forme            varchar(50) NOT NULL,
    description      text,
    dosage_reference varchar(50) NOT NULL,
    substance_active varchar(150) NOT NULL,
    PRIMARY KEY (id_medicament)
);

-- Each pair of drugs is stored once, smaller id first (a trigger orders it)
CREATE TABLE Interaction (
    id_medicament_1 int NOT NULL,
    id_medicament_2 int NOT NULL,
    gravite         varchar(20) NOT NULL,
    description     text NOT NULL,
    precaution      text NOT NULL,
    PRIMARY KEY (id_medicament_1, id_medicament_2),
    CONSTRAINT fk_interaction_med1 FOREIGN KEY (id_medicament_1) REFERENCES Medicament (id_medicament),
    CONSTRAINT fk_interaction_med2 FOREIGN KEY (id_medicament_2) REFERENCES Medicament (id_medicament),
    CONSTRAINT ck_interaction_gravite CHECK ((gravite in ('mineure', 'moderee', 'majeure', 'contre-indiquee'))),
    CONSTRAINT ck_interaction_ordre CHECK ((id_medicament_1 < id_medicament_2))
);


-- ───────────── Links between people ─────────────
CREATE TABLE Medecin_Specialite (
    id_medecin    int NOT NULL,
    id_specialite int NOT NULL,
    PRIMARY KEY (id_medecin, id_specialite),
    CONSTRAINT fk_ms_medecin FOREIGN KEY (id_medecin) REFERENCES Medecin (id_medecin) ON DELETE CASCADE,
    CONSTRAINT fk_ms_specialite FOREIGN KEY (id_specialite) REFERENCES Specialite (id_specialite)
);

-- Which doctor may read (lecture) or write (ecriture/complet) which patient file
CREATE TABLE Autorisation (
    id_medecin   int NOT NULL,
    id_patient   int NOT NULL,
    niveau_acces varchar(20) NOT NULL,
    date_debut   date NOT NULL,
    date_fin     date,
    PRIMARY KEY (id_medecin, id_patient),
    CONSTRAINT fk_autorisation_medecin FOREIGN KEY (id_medecin) REFERENCES Medecin (id_medecin),
    CONSTRAINT fk_autorisation_patient FOREIGN KEY (id_patient) REFERENCES Patient (id_patient),
    CONSTRAINT ck_autorisation_dates CHECK (((date_fin is null) or (date_fin >= date_debut))),
    CONSTRAINT ck_autorisation_niveau CHECK ((niveau_acces in ('lecture', 'ecriture', 'complet')))
);

-- Which guardian is responsible for which patient
CREATE TABLE Responsabilite (
    id_tuteur    int NOT NULL,
    id_patient   int NOT NULL,
    lien_parente varchar(50) NOT NULL,
    date_debut   date NOT NULL,
    date_fin     date,
    PRIMARY KEY (id_tuteur, id_patient),
    CONSTRAINT fk_responsabilite_patient FOREIGN KEY (id_patient) REFERENCES Patient (id_patient),
    CONSTRAINT fk_responsabilite_tuteur FOREIGN KEY (id_tuteur) REFERENCES Tuteur (id_tuteur),
    CONSTRAINT ck_responsabilite_dates CHECK (((date_fin is null) or (date_fin >= date_debut)))
);


-- ───────────── Medical records ─────────────
CREATE TABLE Consultation (
    id_consultation         int NOT NULL AUTO_INCREMENT,
    date_heure_consultation datetime NOT NULL,
    statut                  varchar(20) NOT NULL DEFAULT 'planifiee',
    motif                   varchar(255) NOT NULL,
    observation             text,
    compte_rendu            text,
    id_patient              int NOT NULL,
    id_medecin              int NOT NULL,
    PRIMARY KEY (id_consultation),
    CONSTRAINT fk_consultation_medecin FOREIGN KEY (id_medecin) REFERENCES Medecin (id_medecin),
    CONSTRAINT fk_consultation_patient FOREIGN KEY (id_patient) REFERENCES Patient (id_patient),
    CONSTRAINT ck_consultation_statut CHECK ((statut in ('planifiee', 'realisee', 'annulee', 'absent')))
);

CREATE TABLE Diagnostic (
    id_diagnostic     int NOT NULL AUTO_INCREMENT,
    date_diagnostic   date NOT NULL,
    description       text NOT NULL,
    commentaire       text,
    gravite           varchar(20) NOT NULL,
    statut_diagnostic varchar(20) NOT NULL,
    id_consultation   int NOT NULL,
    id_maladie        int NOT NULL,
    PRIMARY KEY (id_diagnostic),
    CONSTRAINT fk_diagnostic_consultation FOREIGN KEY (id_consultation) REFERENCES Consultation (id_consultation),
    CONSTRAINT fk_diagnostic_maladie FOREIGN KEY (id_maladie) REFERENCES Maladie (id_maladie),
    CONSTRAINT ck_diagnostic_gravite CHECK ((gravite in ('faible', 'moderee', 'elevee', 'critique'))),
    CONSTRAINT ck_diagnostic_statut CHECK ((statut_diagnostic in ('suspecte', 'confirme', 'infirme', 'gueri')))
);

CREATE TABLE Prescription (
    id_prescription   int NOT NULL AUTO_INCREMENT,
    date_prescription date NOT NULL,
    date_debut        date NOT NULL,
    date_fin          date,
    instructions      text,
    statut            varchar(20) NOT NULL DEFAULT 'active',
    commentaire       text,
    id_consultation   int NOT NULL,
    PRIMARY KEY (id_prescription),
    CONSTRAINT fk_prescription_consultation FOREIGN KEY (id_consultation) REFERENCES Consultation (id_consultation),
    CONSTRAINT ck_prescription_dates CHECK (((date_fin is null) or (date_fin >= date_debut))),
    CONSTRAINT ck_prescription_statut CHECK ((statut in ('active', 'terminee', 'annulee')))
);

-- The drugs inside a prescription (deleted together with it)
CREATE TABLE Contenir (
    id_prescription     int NOT NULL,
    id_medicament       int NOT NULL,
    dose_par_prise      varchar(50) NOT NULL,
    frequence           varchar(100) NOT NULL,
    duree_traitement    varchar(100) NOT NULL,
    voie_administration varchar(50) NOT NULL,
    instructions_prise  text,
    PRIMARY KEY (id_prescription, id_medicament),
    CONSTRAINT fk_contenir_medicament FOREIGN KEY (id_medicament) REFERENCES Medicament (id_medicament),
    CONSTRAINT fk_contenir_prescription FOREIGN KEY (id_prescription) REFERENCES Prescription (id_prescription) ON DELETE CASCADE
);


-- ───────────── Messages and audit log ─────────────
CREATE TABLE Message (
    id_message             int NOT NULL AUTO_INCREMENT,
    objet                  varchar(200) NOT NULL,
    contenu                text NOT NULL,
    date_heure_envoi       datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
    date_heure_lecture     datetime,
    id_compte_expediteur   int NOT NULL,
    id_compte_destinataire int NOT NULL,
    id_patient             int,
    PRIMARY KEY (id_message),
    CONSTRAINT fk_message_destinataire FOREIGN KEY (id_compte_destinataire) REFERENCES Compte (id_compte),
    CONSTRAINT fk_message_expediteur FOREIGN KEY (id_compte_expediteur) REFERENCES Compte (id_compte),
    CONSTRAINT fk_message_patient FOREIGN KEY (id_patient) REFERENCES Patient (id_patient),
    CONSTRAINT ck_message_comptes CHECK ((id_compte_expediteur <> id_compte_destinataire)),
    CONSTRAINT ck_message_lecture CHECK (((date_heure_lecture is null) or (date_heure_lecture >= date_heure_envoi)))
);

-- Filled by the audit triggers only
CREATE TABLE Journal_Audit (
    id_journal INT AUTO_INCREMENT PRIMARY KEY,
    date_heure DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    table_nom  VARCHAR(40)  NOT NULL,
    action     VARCHAR(20)  NOT NULL,
    details    VARCHAR(255) NOT NULL
);

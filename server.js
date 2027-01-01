require("dotenv").config();
const express = require("express");
const app = express();
const pool = require("./db")
const bcrypt = require("bcrypt");
const session = require('express-session');

app.use(express.static("public"));
app.use(express.json());
app.use(session({
    secret: process.env.SESSION_SECRET,
    resave:false,
    saveUninitialized:false,
    cookie:{httpOnly:true, sameSite:'lax', maxAge:2*60*60*1000},
}));

async function getAccess(medecinId, patientId){
    const [row] = await pool.execute("SELECT niveau_acces FROM Vue_Patients_Autorises WHERE id_medecin = ? AND id_patient = ?",[medecinId, patientId]);
    if (row.length === 0){
        return null;
    }
    const auth = row[0].niveau_acces;
    return auth;
}

async function loadDoctor(req, res, next){
    try {
        const [row] = await pool.execute("select id_medecin from Medecin where id_compte=?",[req.session.user.id]);
        if (!row[0]){
            return res.status(403).json({error:"No doctor profile for this account"});
        }
        req.medecinId = row[0].id_medecin;
        next();

    }catch (e){
        console.error(e);
        return res.status(500).json({error:"something went wrong"});
    }
}

function requireLogin(req, res, next){
    if (!req.session.user){
        return res.status(401).json({error: "Not logged in"});
    }next();
}

function requireRole(role){
    return (req, res, next) => {
        if (req.session.user.role != role){
            return res.status(403).json({error: "You are not allowed"});
        }next();
    };
}



app.get("/api/health",(req,res) => {
   res.json({"status":"ok"}) ;
});

app.post("/api/login", async (req,res) => {
    const {username, password} = req.body || {};
    if (typeof username !== "string" || typeof password !== "string" || username.trim() === ""
    ){
        return res.status(400).json({error: "Username and password are required"});
    }
    try{
        const [rows] = await pool.execute("select id_compte, mot_de_passe_hash, actif, role, nom_utilisateur from Compte where nom_utilisateur=?",[username.trim()]);
        const row = rows[0];

        if (!row) {
            return res.status(401).json({error:"Wrong username or password"});
        }

        const ok = await bcrypt.compare(password, row.mot_de_passe_hash);

        if (!ok){
            return res.status(401).json({error:"Wrong username or password"});

        }if (row.actif != 1){
            return res.status(403).json({error:"This account is disabled"});

        }else{
            await pool.execute("update Compte set date_derniere_connexion = NOW() where id_compte = ?", [row.id_compte]);
            req.session.user = { id: row.id_compte, username: row.nom_utilisateur, role: row.role };
            res.status(200).json({id:row.id_compte, username:row.nom_utilisateur, role:row.role});
        }
    }
    catch (err){
        console.log(err);
        res.status(500).json({error:"Server error"});
    }
});

app.get("/api/me", (req, res) => {
    if (!req.session.user){
        return res.status(401).json({error: "Not logged in"});
    }
    res.json(req.session.user);
});

app.post("/api/logout", (req, res) => {
    req.session.destroy(() => {
        res.clearCookie("connect.sid")
        res.status(200).json({ok: true});
    });
});

app.use("/api/admin", requireLogin, requireRole("admin"));
app.get("/api/admin/users", async (req, res) => {
    try{
        const [rows] = await pool.execute("select * from Vue_Comptes");
        res.status(200).json(rows);

    }catch (e){
        console.error(e);
        return res.status(500).json({error:"Server error"})
    }
});

app.patch("/api/admin/users/:id", async (req, res) => {
    const id = Number(req.params.id);
    const { active } = req.body || {};

    if (!Number.isInteger(id) || typeof active !== "boolean") {
        return res.status(400).json({ error: "Invalid request" });
    }
    if (id === req.session.user.id){
        return res.status(400).json({error:"You can't change your own account"});
    }
    try {
        const [result] = await pool.execute("update Compte set actif=? where id_compte=?",[active,id]);
        if (result.affectedRows === 0){
            return res.status(404).json({error:"Unknown account"})
        }
        res.status(200).json({ok:true});
    }catch (e){
        console.error(e);
        res.status(500).json({error: "Server error"});
    }

});

app.post('/api/admin/users', async (req, res) => {
    const {username, password, email, role, profile} = req.body || {};
    if (typeof username !== "string" || typeof password !== "string" || typeof email !== "string" || typeof role !== "string"
        || username.trim() === "" || password.trim() === "" || role.trim() === "" || email.trim() === ""
    ){
        return res.status(400).json({error: "Username, email and password are required"});
    }
    if (password.length < 8){
        return res.status(400).json({error: "Password length needs at least 8 characters"});
    }
    const REQUIRED_FIELDS = {
        admin : [],
        medecin: ["nom", "prenom", "telephone", "numero_professionnel", "adresse_professionnelle"],
        patient: ["nom", "prenom", "telephone", "adresse", "groupe_sanguin", "sexe", "date_naissance"],
        tuteur: ["nom", "prenom", "telephone", "adresse"]
    };
    const details = profile || {};
    if (!Object.hasOwn(REQUIRED_FIELDS, role)){
        return res.status(400).json({error: "Unknown role"});
    }
    for (const field of REQUIRED_FIELDS[role]){
        if (!Object.hasOwn(details, field) || typeof details[field] !== "string" ||details[field].trim() === "" ){
            return res.status(400).json({error: "Incorrect or missing details: " + field});
        }
    }
    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();
        const passwordHashed = await bcrypt.hash(password, 10);
        const [result] = await conn.execute('insert into Compte (nom_utilisateur,mot_de_passe_hash,email,role) values (?,?,?,?)', [username.trim(),passwordHashed,email.trim(),role]);
        const id = result.insertId;
        if (role === "medecin"){
            await conn.execute("insert into Medecin (nom, prenom, telephone, numero_professionnel,adresse_professionnelle, id_compte) values (?,?,?,?,?,?)", [details.nom, details.prenom, details.telephone, details.numero_professionnel, details.adresse_professionnelle, id]);
        }if (role === "patient"){
            await conn.execute("insert into Patient (nom,prenom,adresse,groupe_sanguin,telephone,sexe,date_naissance, id_compte,allergies ,antecedents_medicaux) values (?,?,?,?,?,?,?,?,?,?)",[details.nom, details.prenom,details.adresse, details.groupe_sanguin, details.telephone, details.sexe,details.date_naissance, id,details.allergies || null, details.antecedents_medicaux || null]);
        }
        if (role === "tuteur"){
            await conn.execute("insert into Tuteur (nom, prenom, telephone, adresse, id_compte) values (?,?,?,?,?)", [details.nom, details.prenom, details.telephone, details.adresse,id]);
        }
        await conn.commit();
        res.status(201).json({id: id});
    }catch (e){
        await conn.rollback();
        if (e.code === "ER_DUP_ENTRY") {
            return res.status(409).json({error: "Username, email or professional number already used"});
        }if (e.code === 'ER_CHECK_CONSTRAINT_VIOLATED'){
            return res.status(400).json({error: "A value is not allowed"});
        }
        console.error(e);
        res.status(500).json({error: "Server error"});
    }finally {
        conn.release();
    }

});

app.use("/api/doctor", requireLogin, requireRole("medecin"), loadDoctor);
app.get("/api/doctor/patients", async (req, res) => {
    try {
        const [rows] = await pool.execute(
            "select id_patient, numero_dossier, Concat(nom,' ',prenom) as nom, niveau_acces, date_fin from Vue_Patients_Autorises where id_medecin=? order by nom, prenom",
            [req.medecinId]
        );
        res.json(rows);
    }catch (e){
        console.error(e);
        return res.status(500).json({error: "Internal server error"});
    }
});
app.get("/api/doctor/consultations", async (req, res) => {
    try {
        const [result] = await pool.execute(
            "select c.id_consultation, c.date_heure_consultation, c.statut, c.motif, concat(p.nom,' ',p.prenom) as patient from Consultation c join Patient p on p.id_patient=c.id_patient where c.id_medecin=? order by c.date_heure_consultation desc",
            [req.medecinId]
        );
        res.send(result);

    }catch (e){
        return res.status(500).json({error: "Internal sever error"});
    }
});

app.patch("/api/doctor/consultations/:id", async (req, res) => {
    const id = Number(req.params.id);
    const { statut } = req.body || {};
    const allowed_vals = ["realisee", "annulee" , "absent"];
    if (!Number.isInteger(id) || !allowed_vals.includes(statut) ) {
        return res.status(400).json({ error: "Invalid request" });
    }
    try {
        const [result] = await pool.execute("update Consultation set statut=? where id_consultation=? and id_medecin=? and statut='planifiee'",[statut, id, req.medecinId]);
        if (result.affectedRows === 0){
            return res.status(404).json({error:"No planned consultation with this id"});
        }
        res.status(200).json({ok:true});
    }catch (e){
        console.error(e);
        return res.status(500).json({error:"Internal server error"});
    }

});

app.get("/api/doctor/patients/:id", async (req, res) => {
    const idPatient = Number(req.params.id);
    if (!Number.isInteger(idPatient)){
        return res.status(400).json({error:"Invalid id"});
    }
    try {
        const access = await getAccess(req.medecinId, idPatient);
        if (!access){
            return res.status(403).json({error:"You have no access to this patient"});
        }else {
            const [query] = await pool.execute("select id_patient, numero_dossier, nom, prenom, sexe, date_naissance, groupe_sanguin, telephone, adresse, allergies, antecedents_medicaux from Patient where id_patient=?",[idPatient]);
            const patient = query[0];
            const [treatments] = await pool.execute(`
                select t.id_medicament, m.nom, m.dosage_reference from Vue_Medicaments_Actifs t
                join Medicament as m on t.id_medicament=m.id_medicament
                where t.id_patient=? order by m.nom
            `,[idPatient]);

            const [prescriptions] = await pool.execute(`
                select id_prescription, date_prescription, medicament, dose_par_prise, frequence, duree_traitement,statut
                from Vue_Prescriptions_Detail where id_patient=? order by date_prescription desc `, [idPatient]);

            const [diagnostics] = await pool.execute(`
                select date_diagnostic, maladie, code_cim, gravite, statut_diagnostic
                from Vue_Diagnostics_Detail where id_patient=? order by date_diagnostic desc`,[idPatient]);

            const [consultations] = await pool.execute(`
                select c.id_consultation, c.date_heure_consultation, c.statut, c.motif, concat('Dr ', m.nom) as medecin, c.id_medecin=? as mine
                from Consultation as c
                join Medecin as m
                on c.id_medecin = m.id_medecin
                where c.id_patient = ?
                order by c.date_heure_consultation desc`,[req.medecinId, idPatient]);

            res.status(200).json({access, patient, treatments, prescriptions, diagnostics, consultations});
        }
    }catch (e) {
        console.error(e);
        return res.status(500).json({error:"Internal server error"});
    }

});

app.post("/api/doctor/consultations", async (req, res) => {
   const {id_patient, date, motif} = req.body || {};
   const id = Number(id_patient);
   const when = new Date(date);

   if (!Number.isInteger(id) || typeof date !== "string" || typeof motif !== "string" || date.trim() === "" || motif.trim() === ""){
       return res.status(400).json({error:"Patient, date and reason are required"});
   }
   if (Number.isNaN(when.getTime()) || when <= new Date()){
       return res.status(400).json({error:"The date must be in the future"})
   }else{
       try {
           const auth = await getAccess(req.medecinId, id);
           if (auth === null){
               return res.status(403).json({error:"You have no access to this patient"});
           }
           if (auth === "lecture"){
               return res.status(403).json({error:"Read-only access to this patient"})

           }
           if (auth === "ecriture" || auth === "complet"){
               const [result] = await pool.execute("insert into Consultation (id_patient, date_heure_consultation, motif, id_medecin) values (?,?,?,?)",[id,date,motif,req.medecinId]);
               return res.status(201).json({ id: result.insertId });
           }

       }catch (e){
           console.error(e);
           return res.status(500).json({error:"Internal server error"});

       }

   }
});

app.post("/api/doctor/patients/:id/end-followup", async (req, res) => {
   const id = Number(req.params.id);
   if (!Number.isInteger(id)){
       return res.status(400).json({error: "Invalide patient id"});
   }
   try {
       const [result] = await pool.execute(`
                UPDATE Autorisation
                SET date_fin = GREATEST(date_debut, CURDATE() - INTERVAL 1 DAY)
                WHERE id_medecin = ? AND id_patient = ?
                AND date_debut <= CURDATE() AND (date_fin IS NULL OR date_fin >= CURDATE())`,[req.medecinId, id]
        );
       if (result.changedRows === 0){
           return res.status(404).json({error: "No current follow-up for this patient"});
       }
       res.status(200).json({ok:true});

   }catch (e){
       console.error(e);
       return res.status(500).json({error:"Internal server error"});
   }


});

app.get("/api/doctor/medicaments", async (req, res) => {
    try {
        const [result] = await pool.execute("select id_medicament, nom, forme, dosage_reference from Medicament order by nom");
        res.status(200).json(result);
    }catch (e) {
        console.error(e);
        return res.status(500).json({error: "Internal server error"});
    }
});

app.get("/api/doctor/interactions", async (req, res) => {
    const {patient, medicament} = req.query || {};
    const patientId = Number(patient);
    const medicamentId = Number(medicament);
    if (!Number.isInteger(patientId) || !Number.isInteger(medicamentId)){
        return res.status(400).json({error: "patient and medicament are required"});
    }
    try {
        const access = await getAccess(req.medecinId, patientId);
        if (!access){
            return res.status(403).json({error: "You have no access to this patient"});

        }else{
            const [rows] = await pool.execute(`
            SELECT m.nom AS medicament, i.gravite, i.description, i.precaution
            FROM Vue_Medicaments_Actifs a
            JOIN Medicament m ON m.id_medicament = a.id_medicament
            JOIN Interaction i ON i.id_medicament_1 = LEAST(a.id_medicament, ?)
                              AND i.id_medicament_2 = GREATEST(a.id_medicament, ?)
            WHERE a.id_patient = ?
        `,[medicamentId, medicamentId, patientId]);

            res.status(200).json(rows);

        }

    }catch (e) {
        console.error(e);
        return res.status(500).json({error: "Internal server error"});
    }
});

app.post("/api/doctor/prescriptions", async (req, res) => {
    const {id_consultation, id_medicament, dose_par_prise, frequence, duree_traitement, voie_administration} = req.body || {};
    const consultationId = Number(id_consultation);
    const medicamentId = Number(id_medicament);
    if (typeof dose_par_prise !== "string" || typeof frequence !== "string" || typeof duree_traitement !== "string" || typeof voie_administration !== "string"){
        return res.status(400).json({error: "Data types are wrong"});
    }
    else if (!Number.isInteger(consultationId) || !Number.isInteger(medicamentId) || dose_par_prise.trim() === "" || duree_traitement.trim() === "" || voie_administration.trim() === "" || frequence.trim() === ""){
        return res.status(400).json({error: "All fields are required"})
    }
    let conn;
    try {
        const [consultation] = await pool.execute("select id_patient, statut from Consultation where id_consultation=? and id_medecin=?",[consultationId, req.medecinId]);
        if (!consultation[0]){
            return res.status(404).json({error: "No consultation with this id"});
        }
        const {id_patient, statut} = consultation[0] || {};
        if (statut !== "realisee"){
            return res.status(400).json({error: "You can only prescribe after a consultation that took place"});
        }
        const access = await getAccess(req.medecinId, id_patient);
        if (!access){
            return res.status(403).json({error: "You have no access to this patient"});
        }

        else if(access === "lecture"){
            return res.status(403).json({error: "Read-only access to this patient"});
        }
        else{
            conn = await pool.getConnection();
            await conn.beginTransaction();
            const [result] = await conn.execute("insert into Prescription (id_consultation, date_prescription, date_debut) values (?,CURDATE(),CURDATE())",[consultationId]);
            const id = result.insertId;
            await conn.execute("insert into Contenir (id_medicament,dose_par_prise,frequence,duree_traitement,voie_administration,id_prescription) values (?,?,?,?,?,?)",[medicamentId,dose_par_prise,frequence,duree_traitement,voie_administration,id]);
            await conn.commit();
            res.status(201).json({id})
        }

    }catch (e) {
        if (conn){
            await conn.rollback();
            if (e.sqlState === "45000"){
                return res.status(409).json({error: e.sqlMessage});
            }if (e.code === "ER_NO_REFERENCED_ROW_2" || e.code === "ER_NO_REFERENCED_ROW"){
                return res.status(400).json({error: "Unknown drug id"})
            }
        }

        console.error(e);
        return res.status(500).json({error: "Internal server error"});
    }finally {
        if (conn) conn.release();

    }
});
app.patch("/api/doctor/prescriptions/:id", async (req, res) => {
   const {statut} = req.body || {};
   const id = Number(req.params.id);
   if (!Number.isInteger(id) || ( statut !== "terminee" && statut !== "annulee")){
       return res.status(400).json({error: "Invalid request"});
   }
   try {
       const [result] = await pool.execute(`
               SELECT c.id_patient
                FROM Prescription p
                JOIN Consultation c ON c.id_consultation = p.id_consultation
                WHERE p.id_prescription = ? AND p.statut = 'active'
       
       `    ,[id]);
       if (!result[0]){
           return res.status(404).json({error: "No active prescription with this id"});
       }
       const access = await getAccess(req.medecinId, result[0].id_patient);
       if (!access){
           return res.status(403).json({error: "You have no access to this patient"});
       }
       else if(access === "lecture"){
           return res.status(403).json({error: "Read-only access to this patient"});

       }
       await pool.execute(
           "UPDATE Prescription SET statut = ?, date_fin = CURDATE() WHERE id_prescription = ? AND statut = 'active'",
           [statut, id]
       );
       res.status(200).json({ok:true});


   }catch (e) {
       console.error(e);
       return res.status(500).json({error: "Internal server error"});
   }


});



app.listen(3000, () => {
    console.log("Server started on http://localhost:3000");
});




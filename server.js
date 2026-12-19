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
        const [rows] = await pool.execute("select id_compte, mot_de_passe_hash, actif, role, nom_utilisateur from compte where nom_utilisateur=?",[username.trim()]);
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
            await pool.execute("update compte set date_derniere_connexion = NOW() where id_compte = ?", [row.id_compte]);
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
    if (role !== "admin") {
        if (role === "patient"){
            const {nom, prenom, telephone, adresse, groupe_sanguin, sexe, date_naissance} = profile || {};

        }
    }
    try {
        const passwordHashed = await bcrypt.hash(password, 10);
        const [result] = await pool.execute('insert into Compte (nom_utilisateur,mot_de_passe_hash,email,role) values (?,?,?,?)', [username,passwordHashed,email,role]);
        res.status(201).json({id: result.insertId});

    }catch (e){
        if (e.code === "ER_DUP_ENTRY") {
            return res.status(409).json({error: "Username, email or professional number already used"});
        }console.error(e);
        res.status(500).json({error: "Server error"});
    }
});


app.listen(3000, () => {
    console.log("Server started on http://localhost:3000");
});




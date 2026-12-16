const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

const bcrypt = require("bcrypt");
const pool = require("../db");

async function hash() {
    const [rows] = await pool.execute("select id_compte, mot_de_passe_hash from compte;");
    for (const row of rows){
        console.log(row);
        if (row.mot_de_passe_hash.startsWith('$2')){
            console.log("Password already hashed");
            continue;
        }
        const psswd = row.mot_de_passe_hash;
        const id_compte = row.id_compte;
        const hash = await bcrypt.hash(psswd,10);
        await pool.execute("update compte set mot_de_passe_hash = ? where id_compte= ?",[hash,id_compte]);
    }
    console.log("Passwords were hashed.")
    await pool.end();


}
hash();

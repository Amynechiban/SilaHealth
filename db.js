const mysql = require("mysql2/promise");
require("dotenv").config();

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    port:3306,
    database: process.env.DB_NAME,
    charset: "utf8mb4_0900_ai_ci",
    dateStrings: true,
    allowPublicKeyRetrieval: true
});

module.exports = pool;
// db.js
const mysql = require("mysql2/promise");

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASS || "",
  database: process.env.DB_NAME || "campuscan",
});

module.exports = {
  pool,
  JWT_SECRET: process.env.JWT_SECRET || "campuscan_secret",
  PORT: process.env.PORT || 5000,
};

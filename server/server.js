const express = require("express");
const mysql = require("mysql");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

// Connect to MySQL
const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "",
    database: "liu",
    port:3306,
});

db.connect((err) => {
    if (err) {
        console.error("MySQL connection failed:", err);
    } else {
        console.log("MySQL connected");
    }
});

// GET Students
app.get("/students", (req, res) => {
    const q = `
        SELECT s.STDID, s.Fname, s.Lname, s.Email,
               m.Description AS Major, s.Address
        FROM students s
        LEFT JOIN Major m ON s.Major = m.MajorCode
    `;
    db.query(q, (err, data) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ error: "Database error" });
        }
        return res.json(data);
    });
});
    // GET majors
app.get("/majors", (req, res) => {
    const q = `
        SELECT *
        FROM majors
        
    `;

    db.query(q, (err, data) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ error: "Database error" });
        }
        return res.json(data);
    });
});


//get major
app.get("/majors", (req, res) => {
    const q = `
        SELECT *
        FROM major 
   
    `;

    db.query(q, (err, data) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ error: "Database error" });
        }
        return res.json(data);
    });
});

// Start server
app.listen(5000, () => {
    console.log("Connected to backend");
});

// routes/auth.js
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { pool, JWT_SECRET } = require("../db");

const router = express.Router();

async function verifyPassword(plain, stored) {
  // Support legacy plaintext passwords from the seed dump and bcrypt hashes.
  const isHash = typeof stored === "string" && stored.startsWith("$2");
  if (isHash) {
    return bcrypt.compare(plain, stored);
  }
  return plain === stored;
}

router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  const [rows] = await pool.query(
    "SELECT * FROM users WHERE email = ?",
    [email]
  );

  if (!rows.length) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  const user = rows[0];

  const ok = await verifyPassword(password, user.password_hash);

  if (!ok) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  const token = jwt.sign(
    { user_id: user.user_id, role: user.role },
    JWT_SECRET,
    { expiresIn: "8h" }
  );

  res.json({
    token,
    role: user.role,
    full_name: user.full_name,
  });
});

module.exports = router;

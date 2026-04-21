// middleware/auth.js
const jwt = require("jsonwebtoken");
const { JWT_SECRET } = require("../db");

module.exports = (allowedRoles = []) => {
  return (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.sendStatus(401);

    const token = authHeader.split(" ")[1];

    try {
      const decoded = jwt.verify(token, JWT_SECRET);

      if (
        allowedRoles.length &&
        !allowedRoles.includes(decoded.role)
      ) {
        return res.sendStatus(403);
      }

      req.user = decoded;
      next();
    } catch {
      res.sendStatus(401);
    }
  };
};

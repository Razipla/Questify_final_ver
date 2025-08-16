const jwt = require("jsonwebtoken");

const ACCESS_SECRET = process.env.ACCESS_TOKEN_SECRET || "access_secret_example";
const REFRESH_SECRET = process.env.REFRESH_TOKEN_SECRET || "refresh_secret_example";

// Acceso válido por 1 hora
function generateAccessToken(user) {
  return jwt.sign({ user }, ACCESS_SECRET, { expiresIn: "1h" });
}

// Refresh válido por 7 días
function generateRefreshToken(user) {
  return jwt.sign({ user }, REFRESH_SECRET, { expiresIn: "7d" });
}

module.exports = { generateAccessToken, generateRefreshToken };

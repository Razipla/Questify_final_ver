const jwt = require("jsonwebtoken");

const ACCESS_SECRET = process.env.ACCESS_TOKEN_SECRET || "access_secret_example";
const REFRESH_SECRET = process.env.REFRESH_TOKEN_SECRET || "refresh_secret_example";

function verifyAccessToken(token) {
  return jwt.verify(token, ACCESS_SECRET);
}

function verifyRefreshToken(token) {
  return jwt.verify(token, REFRESH_SECRET);
}

module.exports = { verifyAccessToken, verifyRefreshToken };

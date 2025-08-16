const router = require("express").Router();
const { verifyRefreshToken } = require("../Auth/validateToken");
const { jsonResponse } = require("../lib/jsonResponse");
const User = require("../schema/user");

router.post("/", async (req, res) => {
  const token = req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(401).json(jsonResponse(401, { error: "Token de refresco no proporcionado" }));
  }

  try {
    const decoded = verifyRefreshToken(token);
    const user = await User.findById(decoded.user.id);
    const newAccessToken = user.createAccessToken();

    res.status(200).json(jsonResponse(200, { accessToken: newAccessToken }));
  } catch (err) {
    res.status(401).json(jsonResponse(401, { error: "Token inválido o expirado" }));
  }
});

module.exports = router;
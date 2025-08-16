const router = require("express").Router();
const User = require("../schema/user");
const { jsonResponse } = require("../lib/jsonResponse");

router.post("/", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json(jsonResponse(400, { error: "Usuario y contraseña requeridos" }));
    }

    const user = await User.findOne({ username });
    if (!user) {
      return res.status(404).json(jsonResponse(404, { error: "Usuario no encontrado" }));
    }

    const validPassword = await user.comparePassword(password, user.password);
    if (!validPassword) {
      return res.status(401).json(jsonResponse(401, { error: "Contraseña incorrecta" }));
    }

    const accessToken = user.createAccessToken();
    const refreshToken = await user.createRefreshToken();

    return res.status(200).json(jsonResponse(200, {
      user,
      accessToken,
      refreshToken,
    }));
  } catch (error) {
    console.error("Error en login:", error);
    return res.status(500).json(jsonResponse(500, { error: "Error interno del servidor" }));
  }
});

module.exports = router;

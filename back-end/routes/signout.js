const router = require("express").Router();
const Token = require("../schema/tokens");
const { jsonResponse } = require("../lib/jsonResponse");

router.delete("/", async (req, res) => {
  const token = req.headers.authorization?.split(" ")[1];

  try {
    await Token.findOneAndDelete({ token });
    res.status(200).json(jsonResponse(200, { message: "Sesión cerrada correctamente" }));
  } catch (err) {
    res.status(500).json(jsonResponse(500, { error: "Error al cerrar sesión" }));
  }
});

module.exports = router;

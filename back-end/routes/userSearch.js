const router = require("express").Router();
const User = require("../schema/user");
const { jsonResponse } = require("../lib/jsonResponse");


router.get("/users/search", async (req, res) => {
  try {
    const { username } = req.query;
    if (!username || !String(username).trim()) {
      return res.status(400).json(jsonResponse(400, { error: "Datos inválidos" }));
    }

    const u = await User.findOne({ username: String(username).trim() }).lean();
    if (!u) return res.status(404).json(jsonResponse(404, { error: "Usuario no encontrado" }));

    return res.json(
      jsonResponse(200, {
        id: String(u._id),
        username: u.username,
        name: u.name,
        profileImage: u.profileImage || "",
      })
    );
  } catch (e) {
    console.error("users/search error:", e);
    return res.status(500).json(jsonResponse(500, { error: "Error buscando usuario" }));
  }
});

module.exports = router;

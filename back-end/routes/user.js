const router = require("express").Router();
const User = require("../schema/user");
const { jsonResponse } = require("../lib/jsonResponse");
const getUserInfo = require("../lib/getUserInfo");

// Obtener el usuario autenticado
router.get("/", async (req, res) => {
  res.status(200).json(jsonResponse(200, req.user));
});

// Actualizar perfil del usuario autenticado
router.put("/", async (req, res) => {
  try {
    const { username, name, email, profileImage, password } = req.body || {};
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json(jsonResponse(404, { error: "Usuario no encontrado" }));
    }

    // Asignar solo campos enviados
    if (typeof username === "string") user.username = username.trim();
    if (typeof name === "string") user.name = name.trim();
    if (typeof email === "string") user.email = email.trim();
    if (typeof profileImage === "string") user.profileImage = profileImage.trim();

    // Si llegó password y no está vacío, se asigna.
    // Al usar .save() corre el hook de hash.
    if (typeof password === "string" && password.trim().length > 0) {
      user.password = password;
    }

    await user.save(); // -> hash si cambió password

    // Devuelve una vista limpia del usuario
    const clean = getUserInfo(user);
    return res.status(200).json(jsonResponse(200, clean));
  } catch (err) {
    // duplicados (username/email únicos)
    if (err?.code === 11000) {
      const field = Object.keys(err.keyPattern || {})[0] || "campo";
      return res.status(409).json(jsonResponse(409, { error: `${field} ya está en uso` }));
    }
    console.error("PUT /api/user error:", err);
    return res.status(500).json(jsonResponse(500, { error: "Error actualizando perfil" }));
  }
});

module.exports = router;

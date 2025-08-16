
const router = require("express").Router();
const User = require("../schema/user");
const { jsonResponse } = require("../lib/jsonResponse");

router.post("/", async (req, res) => {
  const { name, username, email, password, profileImage } = req.body;

  try {
     // Verifica si el usuario ya existe
    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res
        .status(409)
        .json(jsonResponse(409, { error: "El usuario ya existe" }));
    }
    
    // Crea y guarda el nuevo usuario
    const user = new User({ name, username, email, password, profileImage });
    await user.save();

    const accessToken = user.createAccessToken(); //  Generar accessToken
    const refreshToken = await user.createRefreshToken(); //  Generar refreshToken

    const userInfo = {
      id: user._id,
      username: user.username,
      name: user.name,
      email: user.email,
      profileImage: user.profileImage,
    };

    res.status(201).json(
      jsonResponse(201, {
        message: "Usuario creado correctamente",
        user: userInfo,
        accessToken,
        refreshToken,
      })
    );
  } catch (err) {
    console.error("Error en /api/signup:", err);
    res
      .status(500)
      .json(jsonResponse(500, { error: "Error al registrar usuario" }));
  }
});

module.exports = router;
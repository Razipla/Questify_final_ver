const router = require("express").Router();
const User = require("../schema/user");
const { jsonResponse } = require("../lib/jsonResponse");

// Buscar usuario por username
router.get("/search", async (req, res) => {
  const { username } = req.query;

  if (!username) {
    return res.status(400).json(jsonResponse(400, { error: "No username provided" }));
  }

  try {
    const user = await User.findOne({ username });
    if (!user) {
      return res.status(404).json(jsonResponse(404, { error: "User not found" }));
    }

    const { name, username: uname, profileImage } = user;
    return res.status(200).json(jsonResponse(200, { name, username: uname, profileImage }));
  } catch (error) {
    console.error("Error searching user:", error);
    res.status(500).json(jsonResponse(500, { error: "Internal server error" }));
  }
});

module.exports = router;

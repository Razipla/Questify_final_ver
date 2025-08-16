const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const { generateAccessToken, generateRefreshToken } = require("../Auth/tokensGenerator");
const getUserInfo = require("../lib/getUserInfo");
const Token = require("./tokens");

const UserSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  profileImage: { type: String },
  companions: [{ type: mongoose.Schema.Types.ObjectId, ref: "User", default: [] }],
});

UserSchema.pre("save", function (next) {
  if (this.isModified("password") || this.isNew) {
    const doc = this;
    bcrypt.hash(doc.password, 10, (err, hash) => {
      if (err) return next(err);
      doc.password = hash;
      next();
    });
  } else next();
});

UserSchema.methods.usernameExist = async function (username) {
  const result = await mongoose.model("User").findOne({ username });
  return !!result;
};

UserSchema.methods.comparePassword = async function (password, hash) {
  return await bcrypt.compare(password, hash);
};

UserSchema.methods.createAccessToken = function () {
  return generateAccessToken(getUserInfo(this));
};

UserSchema.methods.createRefreshToken = async function () {
  const refreshToken = generateRefreshToken(getUserInfo(this));
  try {
    await new Token({ token: refreshToken }).save();
    return refreshToken;
  } catch (error) {
    console.error(error);
  }
};

module.exports = mongoose.models.User || mongoose.model("User", UserSchema);

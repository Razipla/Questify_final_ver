//función que toma a un usuario y restringe la info que se devuelve
function getUserInfo(user) {
  return {
    id: user._id,
    username: user.username,
    email: user.email,
    name: user.name,
    profileImage: user.profileImage,
  };
}

module.exports = getUserInfo;
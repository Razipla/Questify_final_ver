//unifica lo que se manda de respuesta desde el servidor al frontend
function jsonResponse(statusCode, body) {
  return {
    statusCode,
    body,
  };
}

module.exports = { jsonResponse };
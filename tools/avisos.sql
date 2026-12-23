-- Base D1 «AVISOS»: qué versiones del juego ya se avisaron en Discord (functions/aviso.gif.js)
CREATE TABLE IF NOT EXISTS avisos (
  version TEXT PRIMARY KEY,
  estado TEXT NOT NULL,      -- enviando | enviado | fallo
  intentos INTEGER NOT NULL,
  cuando INTEGER NOT NULL
);

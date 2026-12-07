// Código de acceso de la app. Vive SOLO en el servidor, en la variable de entorno
// APP_CODIGO. Mientras esa variable no exista, la app queda abierta (así nadie se
// queda bloqueado antes de elegir el código).
import { createHash, timingSafeEqual } from "node:crypto";

const huella = (texto) => createHash("sha256").update(texto).digest();

export async function autorizado(req, res) {
  const codigo = (process.env.APP_CODIGO || "").trim();
  if (!codigo) return true;
  let enviado = "";
  try {
    enviado = decodeURIComponent(req.headers["x-app-codigo"] || "").trim();
  } catch (err) {}
  if (timingSafeEqual(huella(enviado), huella(codigo))) return true;
  // La pausa frena a quien intente adivinar el código.
  await new Promise((r) => setTimeout(r, 1000));
  res.status(401).json({ ok: false, error: "Falta el código de acceso." });
  return false;
}

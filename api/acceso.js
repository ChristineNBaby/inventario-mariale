// La app pregunta aquí si este aparato ya tiene el código correcto.
import { autorizado } from "./_acceso.js";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (!(await autorizado(req, res))) return;
  res.status(200).json({ ok: true });
}

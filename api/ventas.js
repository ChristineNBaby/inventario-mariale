// Registro COMPARTIDO y PERMANENTE de ventas. Vive en metafields privados de la
// app EN SHOPIFY (owner = la propia instalación de la app, namespace "inventario"),
// así:
//   - todos los iPads/celulares de la clínica ven el MISMO reporte,
//   - queda guardado permanentemente en Shopify (no se pierde, NO se borra),
//   - se conserva TODO el historial.
//
// Para que quepa todo sin toparse con el límite de tamaño de un metafield, las
// ventas se guardan en UNA BOLSA POR MES: key "ventas_AAAA-MM" (ej "ventas_2026-09").
// Shopify limita cada bolsa a 128 KB, así que un mes grande se reparte en varias:
// "ventas_2026-09", "ventas_2026-09_2", "ventas_2026-09_3"...
//
// Métodos:
//   GET                                -> { ok, ventas: [...] } con TODO el historial
//   POST { accion:"agregar", venta }   -> añade una venta a la bolsa de su mes
//   POST { accion:"cancelar", id }     -> quita una venta por id (busca en todos los meses)
//
// La app además guarda cada venta en el teléfono (respaldo sin conexión) y en la
// hoja de Google (historial permanente completo, aparte).
import { leerConfig, shopifyGraphql } from "./_shopify.js";

const NAMESPACE = "inventario";
const PREFIJO = "ventas_"; // las keys de las bolsas mensuales empiezan así
const MAX_BYTES = 100000; // margen por debajo del límite de 128 KB
const MAX_PARTES = 12; // partes que puede tener un mes

const pesa = (ventas) => Buffer.byteLength(JSON.stringify(ventas));
const keyParte = (mes, n) => (n === 1 ? mes : `${mes}_${n}`);

// Devuelve la key de la bolsa mensual para una fecha ISO (ej "ventas_2026-09").
function keyDelMes(fechaIso) {
  const d = fechaIso ? new Date(fechaIso) : new Date();
  const t = isNaN(d.getTime()) ? new Date() : d;
  const mes = String(t.getUTCMonth() + 1).padStart(2, "0");
  return `${PREFIJO}${t.getUTCFullYear()}-${mes}`;
}

// Id de la instalación de la app (owner de nuestros metafields privados).
async function leerOwnerId(config) {
  const data = await shopifyGraphql(config, `query { currentAppInstallation { id } }`, {});
  return data?.currentAppInstallation?.id || null;
}

// Lee TODAS las bolsas mensuales (keys "ventas_*") y devuelve un mapa
// { key -> [ventas] } además de la lista combinada.
async function leerTodasLasBolsas(config) {
  const data = await shopifyGraphql(
    config,
    `query {
      currentAppInstallation {
        metafields(namespace: "${NAMESPACE}", first: 100) {
          edges { node { key value } }
        }
      }
    }`,
    {}
  );
  const edges = data?.currentAppInstallation?.metafields?.edges || [];
  const bolsas = {};
  for (const { node } of edges) {
    if (!node.key.startsWith(PREFIJO)) continue;
    try {
      const parsed = JSON.parse(node.value);
      if (Array.isArray(parsed)) bolsas[node.key] = parsed;
    } catch (err) {
      bolsas[node.key] = [];
    }
  }
  return bolsas;
}

// Lee todas las partes de un mes: { key -> [ventas] }.
async function leerMes(config, mes) {
  const campos = Array.from({ length: MAX_PARTES }, (_, i) =>
    `p${i + 1}: metafield(namespace: "${NAMESPACE}", key: "${keyParte(mes, i + 1)}") { value }`
  ).join(" ");
  const data = await shopifyGraphql(config, `query { currentAppInstallation { ${campos} } }`, {});
  const partes = {};
  for (let n = 1; n <= MAX_PARTES; n++) {
    const raw = data?.currentAppInstallation?.[`p${n}`]?.value;
    if (!raw) continue;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) partes[keyParte(mes, n)] = parsed;
  }
  return partes;
}

// Guarda varias bolsas en una sola operación (se guardan todas o ninguna).
async function guardarBolsas(config, ownerId, bolsas) {
  const data = await shopifyGraphql(
    config,
    `mutation($metafields: [MetafieldsSetInput!]!) {
      metafieldsSet(metafields: $metafields) {
        metafields { id }
        userErrors { field message }
      }
    }`,
    {
      metafields: Object.entries(bolsas).map(([key, ventas]) => ({
        ownerId,
        namespace: NAMESPACE,
        key,
        type: "json",
        value: JSON.stringify(ventas),
      })),
    }
  );
  const errors = data?.metafieldsSet?.userErrors;
  if (errors && errors.length > 0) {
    throw new Error(errors.map((e) => e.message).join(", "));
  }
}

function primeraKeyLibre(mes, partes) {
  for (let n = 1; n <= MAX_PARTES; n++) {
    if (!(keyParte(mes, n) in partes)) return keyParte(mes, n);
  }
  throw new Error("El registro de este mes está lleno.");
}

// Reescribe una bolsa; si sigue siendo demasiado grande, reparte lo que sobra.
async function reescribirBolsa(config, ownerId, key, ventas) {
  const mes = key.slice(0, PREFIJO.length + 7);
  const partes = await leerMes(config, mes);
  const trozos = [[]];
  for (const v of ventas) {
    const actual = trozos[trozos.length - 1];
    if (actual.length > 0 && pesa([...actual, v]) > MAX_BYTES) trozos.push([v]);
    else actual.push(v);
  }
  const cambios = { [key]: trozos[0] };
  partes[key] = trozos[0];
  for (const trozo of trozos.slice(1)) {
    const libre = primeraKeyLibre(mes, partes);
    cambios[libre] = trozo;
    partes[libre] = trozo;
  }
  await guardarBolsas(config, ownerId, cambios);
}

async function agregarVenta(config, ownerId, venta) {
  const mes = keyDelMes(venta.fecha);
  const partes = await leerMes(config, mes);
  // Evita duplicados si el mismo aparato reintenta.
  if (Object.values(partes).flat().some((v) => v.id === venta.id)) return;
  const conEspacio = Object.keys(partes).find((k) => pesa([...partes[k], venta]) <= MAX_BYTES);
  const key = conEspacio || primeraKeyLibre(mes, partes);
  await guardarBolsas(config, ownerId, { [key]: [...(partes[key] || []), venta] });
}

export default async function handler(req, res) {
  const config = leerConfig();
  if (!config) {
    res.status(200).json({ ok: false, error: "Shopify no está configurado todavía (faltan variables de entorno en el servidor)." });
    return;
  }

  try {
    if (req.method === "GET") {
      const bolsas = await leerTodasLasBolsas(config);
      const todas = Object.values(bolsas).flat();
      todas.sort((a, b) => Date.parse(b.fecha) - Date.parse(a.fecha));
      res.status(200).json({ ok: true, ventas: todas });
      return;
    }

    if (req.method === "POST") {
      const { accion, venta, id } = req.body || {};
      const ownerId = await leerOwnerId(config);
      if (!ownerId) {
        res.status(200).json({ ok: false, error: "No se encontró la instalación de la app en Shopify." });
        return;
      }

      if (accion === "agregar") {
        if (!venta || venta.id == null) {
          res.status(400).json({ ok: false, error: "Falta la venta a agregar." });
          return;
        }
        await agregarVenta(config, ownerId, venta);
        res.status(200).json({ ok: true });
        return;
      }

      if (accion === "cancelar") {
        if (id == null) {
          res.status(400).json({ ok: false, error: "Falta el id de la venta a cancelar." });
          return;
        }
        // Busca en qué bolsa mensual está esa venta y solo reescribe esa.
        const bolsas = await leerTodasLasBolsas(config);
        for (const [key, ventas] of Object.entries(bolsas)) {
          if (ventas.some((v) => v.id === id)) {
            await reescribirBolsa(config, ownerId, key, ventas.filter((v) => v.id !== id));
            break;
          }
        }
        res.status(200).json({ ok: true });
        return;
      }

      res.status(400).json({ ok: false, error: "Acción no válida (agregar o cancelar)." });
      return;
    }

    res.status(405).json({ ok: false, error: "Method not allowed" });
  } catch (err) {
    res.status(200).json({ ok: false, error: err.message || "No se pudo conectar con Shopify." });
  }
}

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
//   POST { accion:"reemplazar", ids, ventas } -> quita esos ids y guarda las
//        ventas nuevas en UNA sola operación (editar una cuenta)
//
// Los ids cancelados quedan anotados en "canceladas", para que otro aparato que
// todavía tenga la venta vieja guardada no la vuelva a subir.
//
// La app además guarda cada venta en el teléfono (respaldo sin conexión) y en la
// hoja de Google (historial permanente completo, aparte).
import { autorizado } from "./_acceso.js";
import { leerConfig, shopifyGraphql } from "./_shopify.js";

const NAMESPACE = "inventario";
const PREFIJO = "ventas_"; // las keys de las bolsas mensuales empiezan así
const MAX_BYTES = 100000; // margen por debajo del límite de 128 KB
const MAX_PARTES = 12; // partes que puede tener un mes

const pesa = (ventas) => Buffer.byteLength(JSON.stringify(ventas));
const keyParte = (mes, n) => (n === 1 ? mes : `${mes}_${n}`);
const KEY_CANCELADAS = "canceladas";
const MAX_CANCELADAS = 4000;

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

async function leerCanceladas(config) {
  const data = await shopifyGraphql(
    config,
    `query { currentAppInstallation { metafield(namespace: "${NAMESPACE}", key: "${KEY_CANCELADAS}") { value } } }`,
    {}
  );
  const raw = data?.currentAppInstallation?.metafield?.value;
  return raw ? JSON.parse(raw) : [];
}

async function reemplazarVentas(config, ownerId, ids, ventas, anotar = true) {
  const quitar = new Set(ids);
  const bolsas = await leerTodasLasBolsas(config);
  const cambios = {};
  for (const [key, lista] of Object.entries(bolsas)) {
    if (lista.some((v) => quitar.has(v.id))) cambios[key] = lista.filter((v) => !quitar.has(v.id));
  }
  const todas = { ...bolsas, ...cambios };
  for (const venta of ventas) {
    if (Object.values(todas).some((lista) => lista.some((v) => v.id === venta.id))) continue;
    const mes = keyDelMes(venta.fecha);
    const delMes = Object.keys(todas).filter((k) => k === mes || k.startsWith(`${mes}_`));
    const key = delMes.find((k) => pesa([...todas[k], venta]) <= MAX_BYTES) || primeraKeyLibre(mes, todas);
    cambios[key] = todas[key] = [...(todas[key] || []), venta];
  }
  // Una bolsa antigua que siga pasada de tamaño se reparte antes de guardar.
  for (const key of Object.keys(cambios)) {
    const mes = key.slice(0, PREFIJO.length + 7);
    while (pesa(cambios[key]) > MAX_BYTES && cambios[key].length > 1) {
      const sobra = cambios[key].at(-1);
      cambios[key] = todas[key] = cambios[key].slice(0, -1);
      const delMes = Object.keys(todas).filter((k) => k !== key && (k === mes || k.startsWith(`${mes}_`)));
      const destino = delMes.find((k) => pesa([...todas[k], sobra]) <= MAX_BYTES) || primeraKeyLibre(mes, todas);
      cambios[destino] = todas[destino] = [...(todas[destino] || []), sobra];
    }
  }
  if (anotar) cambios[KEY_CANCELADAS] = [...(await leerCanceladas(config)), ...ids].slice(-MAX_CANCELADAS);
  if (Object.keys(cambios).length > 0) await guardarBolsas(config, ownerId, cambios);
}

async function agregarVenta(config, ownerId, venta) {
  if ((await leerCanceladas(config)).includes(venta.id)) return;
  const mes = keyDelMes(venta.fecha);
  const partes = await leerMes(config, mes);
  // Evita duplicados si el mismo aparato reintenta.
  if (Object.values(partes).flat().some((v) => v.id === venta.id)) return;
  const conEspacio = Object.keys(partes).find((k) => pesa([...partes[k], venta]) <= MAX_BYTES);
  const key = conEspacio || primeraKeyLibre(mes, partes);
  await guardarBolsas(config, ownerId, { [key]: [...(partes[key] || []), venta] });
}

export default async function handler(req, res) {
  if (!(await autorizado(req, res))) return;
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
      res.status(200).json({ ok: true, ventas: todas, canceladas: await leerCanceladas(config) });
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
        // "definitivo" lo manda la app nueva; una versión vieja todavía abierta usa
        // "cancelar" también al editar y vuelve a guardar el mismo id.
        await reemplazarVentas(config, ownerId, [id], [], req.body.definitivo === true);
        res.status(200).json({ ok: true });
        return;
      }

      if (accion === "reemplazar") {
        const { ids, ventas } = req.body;
        if (!Array.isArray(ids) || !Array.isArray(ventas) || ventas.some((v) => v?.id == null)) {
          res.status(400).json({ ok: false, error: "Faltan las ventas a reemplazar." });
          return;
        }
        await reemplazarVentas(config, ownerId, ids, ventas);
        res.status(200).json({ ok: true });
        return;
      }

      res.status(400).json({ ok: false, error: "Acción no válida (agregar, cancelar o reemplazar)." });
      return;
    }

    res.status(405).json({ ok: false, error: "Method not allowed" });
  } catch (err) {
    res.status(200).json({ ok: false, error: err.message || "No se pudo conectar con Shopify." });
  }
}

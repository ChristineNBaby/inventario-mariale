// Recibe una SOLICITUD de productos desde la tienda (drmarialerivers.com) y crea
// un PEDIDO BORRADOR en Shopify, listo para que la secretaria lo revise y envíe
// el enlace de pago.
//
// Por qué existe: los productos de terapia hormonal no se pagan en línea
// directamente (solo para pacientes de la Dra., bajo receta médica). La paciente
// llena sus datos en /pages/solicitar y esto le arma el borrador a la clínica,
// sin cobrar nada todavía.
//
// El borrador queda etiquetado "solicitud-web" para distinguirlo de los pedidos
// que la secretaria crea a mano.
//
// Body: { nombre, correo, telefono, comentarios, items: [{ variantId, cantidad }] }
import { leerConfig, shopifyGraphql } from "./_shopify.js";

// Cierre de fin de año del apotecario online: del 22 de diciembre de 2026 al
// 4 de enero de 2027 (inclusive, hora de Guatemala). Se reabre el 5 de enero.
const CIERRE_APOTECARIO = { desde: "2026-12-22", hasta: "2027-01-04" };
const MENSAJE_CIERRE =
  "El apotecario online está cerrado por vacaciones del 22 de diciembre al 4 de enero. " +
  "Puedes enviar tu solicitud a partir del 5 de enero. ¡Gracias por tu paciencia!";

function apotecarioCerrado(ahora = new Date()) {
  // Fecha de hoy en Guatemala (UTC-6) como "AAAA-MM-DD".
  const hoy = new Date(ahora.getTime() - 6 * 60 * 60 * 1000).toISOString().slice(0, 10);
  return hoy >= CIERRE_APOTECARIO.desde && hoy <= CIERRE_APOTECARIO.hasta;
}

const ORIGENES_PERMITIDOS = [
  "https://drmarialerivers.com",
  "https://www.drmarialerivers.com",
  "https://marialerivers.myshopify.com",
];

function ponerCors(req, res) {
  const origen = req.headers.origin;
  if (origen && ORIGENES_PERMITIDOS.includes(origen)) {
    res.setHeader("Access-Control-Allow-Origin", origen);
  }
  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

export default async function handler(req, res) {
  ponerCors(req, res);

  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }
  if (req.method !== "POST") {
    res.status(405).json({ ok: false, error: "Method not allowed" });
    return;
  }

  if (apotecarioCerrado()) {
    res.status(200).json({ ok: false, cerrado: true, error: MENSAJE_CIERRE });
    return;
  }

  const config = leerConfig();
  if (!config) {
    res.status(200).json({ ok: false, error: "Shopify no está configurado en el servidor." });
    return;
  }

  const { nombre, correo, telefono, comentarios, formula, items, trampa } = req.body || {};

  // Campo trampa para robots: si viene lleno, fingimos éxito y no hacemos nada.
  if (trampa) {
    res.status(200).json({ ok: true });
    return;
  }

  const nombreLimpio = (nombre || "").trim();
  const correoLimpio = (correo || "").trim();
  const telefonoLimpio = (telefono || "").trim();
  const comentariosLimpios = (comentarios || "").trim();
  const formulaLimpia = (formula || "").trim();

  if (!correoLimpio) {
    res.status(400).json({ ok: false, error: "Falta el correo." });
    return;
  }

  const lineas = Array.isArray(items)
    ? items
        .map((item) => ({
          variantId: String(item?.variantId || "").trim(),
          quantity: Math.max(1, Math.round(Number(item?.cantidad) || 1)),
        }))
        .filter((item) => /^\d+$/.test(item.variantId))
        .slice(0, 50)
    : [];

  if (lineas.length === 0) {
    res.status(400).json({ ok: false, error: "La solicitud no trae productos." });
    return;
  }

  const notaPartes = [`Solicitud enviada desde la tienda en línea.`];
  if (nombreLimpio) notaPartes.push(`Nombre: ${nombreLimpio}`);
  if (telefonoLimpio) notaPartes.push(`Teléfono / WhatsApp: ${telefonoLimpio}`);
  if (comentariosLimpios) notaPartes.push(`Comentarios de la paciente: ${comentariosLimpios}`);
  if (formulaLimpia) {
    notaPartes.push("");
    notaPartes.push(`COMPONENTES DE LA FÓRMULA (tintura personalizada):`);
    notaPartes.push(formulaLimpia);
  }
  notaPartes.push("");
  notaPartes.push("Revisar antes de enviar la factura.");

  try {
    const resultado = await shopifyGraphql(
      config,
      `mutation($input: DraftOrderInput!) {
        draftOrderCreate(input: $input) {
          draftOrder {
            id
            name
            invoiceUrl
            totalPriceSet { shopMoney { amount currencyCode } }
          }
          userErrors { field message }
        }
      }`,
      {
        input: {
          email: correoLimpio,
          // El teléfono NO se manda como campo de Shopify a propósito: valida el
          // formato y rechazaría números escritos como "5555 5555" o "+502 …".
          // Va en la nota, que es donde la secretaria lo lee de todos modos.
          note: notaPartes.join("\n"),
          tags: ["solicitud-web"],
          lineItems: lineas.map((linea) => ({
            variantId: `gid://shopify/ProductVariant/${linea.variantId}`,
            quantity: linea.quantity,
          })),
        },
      }
    );

    const errores = resultado?.draftOrderCreate?.userErrors;
    if (errores && errores.length > 0) {
      res.status(200).json({ ok: false, error: errores.map((e) => e.message).join(", ") });
      return;
    }

    const borrador = resultado?.draftOrderCreate?.draftOrder;
    res.status(200).json({
      ok: true,
      pedido: borrador?.name || null,
      enlacePago: borrador?.invoiceUrl || null,
      total: borrador?.totalPriceSet?.shopMoney?.amount || null,
    });
  } catch (err) {
    // La página de la tienda igual manda el correo de respaldo, así que un fallo
    // aquí nunca hace que se pierda la solicitud.
    res.status(200).json({ ok: false, error: String(err.message || err) });
  }
}

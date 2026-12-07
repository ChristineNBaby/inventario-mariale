// Fija el stock de una variante en una ubicación. Recibe el ID de la VARIANTE y
// resuelve aquí el "inventory item", que es el que Shopify necesita.
import { autorizado } from "./_acceso.js";
import { randomUUID } from "node:crypto";
import { leerConfig, shopifyGraphql } from "./_shopify.js";

export default async function handler(req, res) {
  if (!(await autorizado(req, res))) return;
  if (req.method !== "POST") {
    res.status(405).json({ ok: false, error: "Method not allowed" });
    return;
  }

  const config = leerConfig();
  if (!config) {
    res.status(500).json({ ok: false, error: "Shopify no está configurado todavía (faltan variables de entorno en el servidor)." });
    return;
  }

  const { inventoryItemId: variantId, locationId, quantity } = req.body || {};
  if (!variantId || !locationId || quantity == null) {
    res.status(400).json({ ok: false, error: "Faltan datos: inventoryItemId, locationId o quantity." });
    return;
  }

  try {
    const variante = await shopifyGraphql(
      config,
      `query($id: ID!) { productVariant(id: $id) { inventoryItem { id } } }`,
      { id: variantId }
    );
    const inventoryItemId = variante?.productVariant?.inventoryItem?.id;
    if (!inventoryItemId) {
      res.status(200).json({ ok: false, error: "No se encontró el inventory item." });
      return;
    }

    const data = await shopifyGraphql(
      config,
      `mutation($input: InventorySetQuantitiesInput!, $key: String!) {
        inventorySetQuantities(input: $input) @idempotent(key: $key) {
          userErrors { field message }
        }
      }`,
      {
        input: {
          reason: "correction",
          name: "available",
          quantities: [{ inventoryItemId, locationId, quantity, changeFromQuantity: null }],
        },
        key: randomUUID(),
      }
    );
    const errors = data?.inventorySetQuantities?.userErrors;
    if (errors && errors.length > 0) {
      res.status(200).json({ ok: false, error: errors.map((e) => e.message).join(", ") });
      return;
    }
    res.status(200).json({ ok: true });
  } catch (err) {
    res.status(200).json({ ok: false, error: err.message || "No se pudo conectar con Shopify." });
  }
}

// Trae todos los productos Y SERVICIOS reales de Shopify (con precio, foto,
// stock TOTAL y estado de pedido) para mostrarlos en la app.
//
// El stock se SUMA de todas las ubicaciones (Clínica + Shop location). El
// inventario de esta tienda está repartido entre las dos, así que mirar una
// sola daría números falsos (p. ej. un producto con 9 unidades en "Shop
// location" se vería como 0). El total es lo que importa para la clínica.
//
// Los SERVICIOS de la Dra. (consultas, masajes, terapias...) son productos de
// Shopify SIN seguimiento de inventario: entran a la app como tipo "servicio",
// se pueden vender y acumular en Ventas/Reporte, pero nunca tocan el stock ni
// aparecen en Pedidos. Los cursos de Thinkific se excluyen (se venden solos en
// línea). Los "No listado" (ocultos de la tienda en línea) también se piden,
// para que un servicio oculto siga apareciendo en la app.
import { autorizado } from "./_acceso.js";
import { leerConfig, shopifyGraphql } from "./_shopify.js";

// El estado de pedido vive como JSON en un metafield del producto.
// Si el valor está corrupto o vacío, lo tratamos como "sin pedido".
function parsePedido(valor) {
  if (!valor) return null;
  try {
    const pedido = JSON.parse(valor);
    return pedido && pedido.estado ? pedido : null;
  } catch (err) {
    return null;
  }
}

export default async function handler(req, res) {
  if (!(await autorizado(req, res))) return;
  const config = leerConfig();
  if (!config) {
    res.status(500).json({ ok: false, error: "Shopify no está configurado todavía (faltan variables de entorno en el servidor)." });
    return;
  }

  try {
    const data = await shopifyGraphql(
      config,
      `query {
        products(first: 250, sortKey: TITLE, query: "status:active,unlisted") {
          edges {
            node {
              id
              title
              vendor
              tags
              featuredImage { url }
              metafield(namespace: "inventario", key: "pedido") { value }
              variants(first: 1) {
                edges {
                  node {
                    id
                    price
                    inventoryItem {
                      id
                      tracked
                      inventoryLevels(first: 20) {
                        edges { node { quantities(names: ["available"]) { quantity } } }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }`
    );

    const productos = (data?.products?.edges || [])
      .filter(({ node }) => node.vendor !== "Thinkific")
      .map(({ node }, i) => {
        const variant = node.variants.edges[0]?.node;
        const esProducto = Boolean(variant?.inventoryItem?.tracked);
        // Sumamos las existencias de todas las ubicaciones.
        const niveles = variant?.inventoryItem?.inventoryLevels?.edges || [];
        const cantidad = niveles.reduce((s, e) => s + (e.node.quantities?.[0]?.quantity ?? 0), 0);
        return {
          id: i + 1,
          shopifyProductId: node.id,
          shopifyVariantId: variant?.id || null,
          inventoryItemId: variant?.inventoryItem?.id || null,
          nombre: node.title,
          tipo: esProducto ? "producto" : "servicio",
          precio: Math.round(parseFloat(variant?.price || "0")),
          metodoPago: "Efectivo",
          stock: esProducto ? cantidad : null,
          foto: node.featuredImage?.url || null,
          esAtma: /atma/i.test(node.title) || (node.tags || []).includes("proveedor-atma"),
          pedido: esProducto ? parsePedido(node.metafield?.value) : null,
        };
      });

    res.status(200).json({ ok: true, productos });
  } catch (err) {
    res.status(200).json({ ok: false, error: err.message || "No se pudo conectar con Shopify." });
  }
}

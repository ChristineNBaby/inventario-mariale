import React, { useState, useEffect, useRef } from "react";
import { Plus, Package, Receipt, Search, X, Camera, TrendingDown, DollarSign, RefreshCw, CreditCard, Banknote, Landmark, Calendar, Link2, ListChecks, ShoppingCart, PackageCheck, ClipboardList, Truck, Hourglass, QrCode, Printer, ScanLine, Users } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

// ---------- Paleta Dr. Mariale Rivers ----------
// Fondo:      #F7F4EC (crema natural)
// Superficie: #FFFFFF
// Verde:      #4B6B4F (verde ayurvédico, acento principal)
// Verde osc:  #2F4A33 (texto fuerte / headers)
// Morado:     #6B4E71 (acento secundario, servicios)
// Ámbar:      #C89B3C (dorado / alertas suaves)
// Óxido:      #A6402F (alerta stock bajo)
// Arena:      #E4DFCE (bordes suaves)

// Productos reales traídos de Shopify (drmarialerivers.com) — grupo de prueba
const initialProducts = [
  { id: 1, shopifyProductId: "gid://shopify/Product/8812264128726", shopifyVariantId: "gid://shopify/ProductVariant/46385785929942", nombre: "Sudanta Gel dental Neem y carbón activado", tipo: "producto", precio: 45, metodoPago: "Efectivo", stock: 14, foto: "https://cdn.shopify.com/s/files/1/0711/2428/7702/files/2.png?v=1737903040" },
  { id: 2, shopifyProductId: "gid://shopify/Product/8960535036118", shopifyVariantId: "gid://shopify/ProductVariant/46808605589718", nombre: "Herbal Hair", tipo: "producto", precio: 130, metodoPago: "Tarjeta", stock: 10, foto: null },
  { id: 3, shopifyProductId: "gid://shopify/Product/8812276351190", shopifyVariantId: "gid://shopify/ProductVariant/46385806901462", nombre: "Boswelia - ATMA apothecary", tipo: "producto", precio: 150, metodoPago: "Tarjeta", stock: 9, foto: "https://cdn.shopify.com/s/files/1/0711/2428/7702/files/IMG-2075.png?v=1752802375" },
  { id: 4, shopifyProductId: "gid://shopify/Product/9016516640982", shopifyVariantId: "gid://shopify/ProductVariant/46966172909782", nombre: "Morphosis", tipo: "producto", precio: 400, metodoPago: "Tarjeta", stock: 8, foto: "https://cdn.shopify.com/s/files/1/0711/2428/7702/files/16.png?v=1737903038" },
  { id: 5, shopifyProductId: "gid://shopify/Product/8960489554134", shopifyVariantId: "gid://shopify/ProductVariant/46808515838166", nombre: "Evecare", tipo: "producto", precio: 160, metodoPago: "Efectivo", stock: 8, foto: "https://cdn.shopify.com/s/files/1/0711/2428/7702/files/ATMA_2025-_PRODUCTS_5fc0d657-2898-4792-91c0-e8c4ea911a3e.png?v=1782931487" },
  { id: 6, shopifyProductId: "gid://shopify/Product/8812278481110", shopifyVariantId: "gid://shopify/ProductVariant/46385811194070", nombre: "Raíz de Regaliz - ATMA", tipo: "producto", precio: 150, metodoPago: "Tarjeta", stock: 8, foto: "https://cdn.shopify.com/s/files/1/0711/2428/7702/files/IMG-2022.png?v=1752801358" },
  { id: 7, shopifyProductId: "gid://shopify/Product/8812273205462", shopifyVariantId: "gid://shopify/ProductVariant/46385799397590", nombre: "Mahanarayan Oil - Aceite Ayurvédico", tipo: "producto", precio: 130, metodoPago: "Efectivo", stock: 8, foto: "https://cdn.shopify.com/s/files/1/0711/2428/7702/files/17.png?v=1737903039" },
  { id: 8, shopifyProductId: "gid://shopify/Product/8812272681174", shopifyVariantId: "gid://shopify/ProductVariant/46385796939990", nombre: "Himcocid Himalaya", tipo: "producto", precio: 85, metodoPago: "Efectivo", stock: 8, foto: "https://cdn.shopify.com/s/files/1/0711/2428/7702/files/15.png?v=1737903041" },
  { id: 9, shopifyProductId: "gid://shopify/Product/8960516980950", shopifyVariantId: "gid://shopify/ProductVariant/46808564498646", nombre: "Ixbulac - Apoya lactancia", tipo: "producto", precio: 160, metodoPago: "Tarjeta", stock: 7, foto: "https://cdn.shopify.com/s/files/1/0711/2428/7702/files/Ixbulac.png?v=1746470643" },
  { id: 10, shopifyProductId: "gid://shopify/Product/8812290670806", shopifyVariantId: "gid://shopify/ProductVariant/46385837244630", nombre: "Brahmi", tipo: "producto", precio: 150, metodoPago: "Tarjeta", stock: 7, foto: "https://cdn.shopify.com/s/files/1/0711/2428/7702/files/IMG-5936.png?v=1766441895" },
];

const metodosPago = [
  { key: "Efectivo", icon: Banknote },
  { key: "Tarjeta", icon: CreditCard },
  { key: "Transferencia", icon: Landmark },
];

// ---------- Conexión con Shopify ----------
// Ubicación física "Clínica" en Shopify — todas las ventas presenciales descuentan de aquí,
// el mismo lugar de donde también descuentan las ventas en línea.
const SHOPIFY_LOCATION_ID = "gid://shopify/Location/79362425046"; // Clínica

// La llave de acceso a Shopify ya no vive aquí ni en ninguna variable VITE_ (esas
// terminan expuestas en el navegador). Vive solo en el servidor, dentro de /api,
// y este código le pide a esas funciones que hagan el trabajo por nosotros.

// Regla del equipo: cuando quedan MENOS de 2 unidades, hay que pedir más.
// La pestaña "Pedidos" arma sola la lista de "por pedir" con este número.
const UMBRAL_PEDIDO = 2;

// Descuenta el stock de un producto en Shopify (ubicación "Clínica") a través de
// /api/ajustar-stock. Manda un delta (-cantidad) en vez del total: Shopify hace la
// resta, así aunque dos personas vendan al mismo tiempo nadie pisa el cambio del
// otro. Devuelve { ok, stockNuevo } o { ok: false, error } — la venta en la app se
// guarda de todos modos, para nunca perder el registro.
async function descontarStockEnShopify(variantId, cantidadVendida) {
  try {
    const response = await fetch("/api/ajustar-stock", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ variantId, delta: -cantidadVendida, motivo: "venta" }),
    });
    return await response.json();
  } catch (err) {
    return { ok: false, error: "No se pudo conectar con el servidor. Se guardó la venta localmente." };
  }
}

function Badge({ children, tone = "default" }) {
  const tones = {
    default: "bg-[#E4DFCE] text-[#2F4A33]",
    low: "bg-[#A6402F]/10 text-[#A6402F]",
    ok: "bg-[#4B6B4F]/12 text-[#4B6B4F]",
    servicio: "bg-[#6B4E71]/12 text-[#6B4E71]",
    pedido: "bg-[#C89B3C]/15 text-[#7A5B14]",
  };
  return <span className={`text-xs font-medium px-2 py-1 rounded-full ${tones[tone]}`}>{children}</span>;
}

function MetodoIcon({ metodo, className }) {
  const found = metodosPago.find((m) => m.key === metodo);
  const Icon = found ? found.icon : Banknote;
  return <Icon className={className} />;
}

function ProductCard({ p, onSell, onEdit, onAjustarStock }) {
  const bajo = p.tipo === "producto" && p.stock <= 3;
  return (
    <div className="bg-white rounded-2xl border border-[#E4DFCE] p-4 flex gap-4 shadow-sm">
      <div className="w-20 h-20 rounded-xl bg-[#F7F4EC] border border-[#E4DFCE] flex items-center justify-center overflow-hidden shrink-0">
        {p.foto ? (
          <img src={p.foto} alt={p.nombre} className="w-full h-full object-cover" />
        ) : (
          <Camera className="w-6 h-6 text-[#4B6B4F]/40" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-[#2F4A33] leading-snug truncate">{p.nombre}</h3>
          <span className="font-serif text-[#4B6B4F] font-bold whitespace-nowrap">Q{p.precio}</span>
        </div>
        <div className="flex items-center gap-2 mt-1 flex-wrap">
          <Badge tone={p.tipo === "servicio" ? "servicio" : "default"}>
            {p.tipo === "producto" ? "Producto" : "Servicio"}
          </Badge>
          {p.tipo === "producto" && (
            <Badge tone={bajo ? "low" : "ok"}>{bajo ? "Stock bajo: " : "Stock: "}{p.stock}</Badge>
          )}
          {p.pedido?.estado === "pedido" && (
            <Badge tone="pedido">Pedido: {p.pedido.cantidad ?? "—"}</Badge>
          )}
          {p.pedido?.estado === "backorder" && (
            <Badge tone="servicio">
              {p.pedido.hastaFecha ? `Agotado, regresa ${formatearFecha(p.pedido.hastaFecha)}` : "Agotado hasta confirmación"}
            </Badge>
          )}
        </div>
        <p className="text-xs text-[#8A8368] mt-1">{p.metodoPago}</p>
        <div className="flex gap-2 mt-3">
          <button onClick={() => onSell(p)} className="text-xs font-medium bg-[#4B6B4F] text-white px-3 py-1.5 rounded-lg hover:bg-[#3A5540] transition flex items-center gap-1">
            <Plus className="w-3.5 h-3.5" /> Agregar a la cuenta
          </button>
          <button onClick={() => onEdit(p)} className="text-xs font-medium border border-[#E4DFCE] text-[#2F4A33] px-3 py-1.5 rounded-lg hover:bg-[#F7F4EC] transition">
            Editar
          </button>
          {p.tipo === "producto" && (
            <button onClick={() => onAjustarStock(p)} className="text-xs font-medium border border-[#E4DFCE] text-[#2F4A33] px-3 py-1.5 rounded-lg hover:bg-[#F7F4EC] transition flex items-center gap-1">
              <RefreshCw className="w-3.5 h-3.5" /> Corregir stock
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 bg-[#2F2A1F]/40 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
      <div className="bg-[#F7F4EC] w-full sm:max-w-md sm:rounded-2xl rounded-t-2xl p-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-serif text-lg font-bold text-[#2F4A33]">{title}</h2>
          <button onClick={onClose} className="text-[#8A8368] hover:text-[#2F4A33]"><X className="w-5 h-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export default function App() {
  const [products, setProducts] = useState(initialProducts);
  // Las ventas se guardan en el teléfono (localStorage) para que sirvan de
  // registro y no se pierdan al cerrar o recargar la app. No se envían a Shopify.
  const [sales, setSales] = useState(() => {
    try {
      const guardado = localStorage.getItem("ventas_clinica");
      return guardado ? JSON.parse(guardado) : [];
    } catch (err) {
      return [];
    }
  });
  const [tab, setTab] = useState("inventario");
  const [query, setQuery] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  // La "cuenta actual": los productos que un mismo cliente va a pagar juntos,
  // y el nombre del cliente (se puede poner desde el principio, es opcional).
  const [cuenta, setCuenta] = useState([]);
  const [clienteCuenta, setClienteCuenta] = useState("");
  // Fecha de la venta (por si se registra unos días después de que pasó, para
  // que aparezca en el reporte del día correcto). Por defecto, hoy.
  const [fechaCuenta, setFechaCuenta] = useState(() => fechaLocalHoy());
  const [showCuenta, setShowCuenta] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [shopifySynced, setShopifySynced] = useState(false);
  const [confirmacionStock, setConfirmacionStock] = useState(null);
  const [showResumen, setShowResumen] = useState(false);
  const [cargandoProductos, setCargandoProductos] = useState(true);
  const [pedidoTarget, setPedidoTarget] = useState(null);
  const [cantidadTarget, setCantidadTarget] = useState(null);
  const [ajustarTarget, setAjustarTarget] = useState(null);
  const [editarCuentaTarget, setEditarCuentaTarget] = useState(null);
  const [recibirTarget, setRecibirTarget] = useState(null);
  const [backorderTarget, setBackorderTarget] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [showQR, setShowQR] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [reporteVista, setReporteVista] = useState("dia");
  const qrManejado = useRef(false);

  // Trae el catálogo real y actualizado desde Shopify (productos, stock y estado
  // de pedidos). Si falla (sin conexión, Shopify no configurado, etc.), se queda
  // con los productos de prueba para que la app siga siendo utilizable.
  function cargarProductos() {
    setCargandoProductos(true);
    fetch("/api/get-products")
      .then((r) => r.json())
      .then((data) => {
        if (data.ok && data.productos?.length > 0) {
          setProducts(data.productos);
          setShopifySynced(true);
        }
      })
      .catch(() => {})
      .finally(() => setCargandoProductos(false));
  }

  useEffect(() => {
    cargarProductos();
    cargarVentasCompartidas();
  }, []);

  // Si la app se abre desde un código QR (…?vender=IDVARIANTE), abre directo la
  // pantalla de "Registrar venta" de ese producto una vez que cargó el catálogo.
  useEffect(() => {
    if (qrManejado.current || cargandoProductos) return;
    const params = new URLSearchParams(window.location.search);
    const venderId = params.get("vender");
    if (!venderId) return;
    const prod = products.find((p) => p.shopifyVariantId && p.shopifyVariantId.split("/").pop() === venderId);
    if (prod) {
      qrManejado.current = true;
      setTab("inventario");
      agregarACuenta(prod);
      setShowCuenta(true);
      // Limpia el parámetro de la URL para que no se reabra al recargar.
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, [products, cargandoProductos]);

  // Cada vez que cambian las ventas, las guarda en el teléfono.
  useEffect(() => {
    try {
      localStorage.setItem("ventas_clinica", JSON.stringify(sales));
    } catch (err) {}
  }, [sales]);

  function mostrarAviso(texto, tono = "ok") {
    setAviso({ texto, tono });
    setTimeout(() => setAviso(null), 4500);
  }

  // El escáner leyó un código QR. El QR trae la dirección del producto
  // (…?vender=IDVARIANTE). Sacamos ese id, buscamos el producto en el
  // inventario y abrimos directo la pantalla de "Registrar venta".
  // Devuelve { ok, msg } para que el escáner muestre el resultado y siga abierto,
  // así se pueden escanear varios productos seguidos para una misma cuenta.
  function handleScan(textoLeido) {
    let venderId = null;
    try {
      venderId = new URL(textoLeido).searchParams.get("vender");
    } catch (err) {
      const m = textoLeido.match(/vender=(\d+)/) || textoLeido.match(/(\d{6,})/);
      if (m) venderId = m[1];
    }
    if (!venderId) {
      return { ok: false, msg: "Ese código no es de un producto." };
    }
    const prod = products.find((p) => p.shopifyVariantId && p.shopifyVariantId.split("/").pop() === venderId);
    if (prod) {
      agregarACuenta(prod);
      return { ok: true, msg: `✓ ${prod.nombre}` };
    }
    return { ok: false, msg: "Ese producto no está en el inventario." };
  }

  // Envía una venta o cancelación al registro seguro (Google Sheets) sin bloquear
  // la app: si falla, la venta igual queda guardada en el teléfono.
  function enviarAlRegistro(evento) {
    try {
      fetch("/api/registro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(evento),
      }).catch(() => {});
    } catch (err) {}
  }

  // Guarda o quita una venta del cajón COMPARTIDO en Shopify, para que todos los
  // aparatos de la clínica vean el mismo reporte. Best-effort: si falla (sin
  // conexión), la venta igual queda en el teléfono y se reintenta al recargar.
  function guardarVentaCompartida(accion, datos) {
    try {
      fetch("/api/ventas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accion, ...datos }),
      }).catch(() => {});
    } catch (err) {}
  }

  // Al abrir la app, trae las ventas de la semana desde el cajón compartido y las
  // combina con las que haya en este teléfono (por si alguna se hizo sin
  // conexión). Las que solo están aquí, las sube al cajón compartido.
  function cargarVentasCompartidas() {
    fetch("/api/ventas")
      .then((r) => r.json())
      .then((data) => {
        if (!data.ok || !Array.isArray(data.ventas)) return;
        setSales((locales) => {
          const idsRemotos = new Set(data.ventas.map((v) => v.id));
          const canceladas = new Set(data.canceladas || []);
          const soloLocales = locales.filter((v) => !idsRemotos.has(v.id) && !canceladas.has(v.id));
          // Sube al cajón compartido las ventas que solo existían en este aparato,
          // una por una para que no se pisen entre sí.
          soloLocales.reduce((antes, v) => antes.then(() => guardarVentaCompartidaAsync("agregar", { venta: v })), Promise.resolve());
          const combinadas = [...data.ventas, ...soloLocales];
          combinadas.sort((a, b) => Date.parse(b.fecha) - Date.parse(a.fecha));
          return combinadas;
        });
      })
      .catch(() => {});
  }

  const filtered = products.filter((p) => p.nombre.toLowerCase().includes(query.toLowerCase()));

  // Crea el producto NUEVO en Shopify (a través del servidor). Al terminar,
  // refresca el catálogo para que aparezca con su stock y sus datos reales.
  async function handleAddProduct(form) {
    let r;
    try {
      const resp = await fetch("/api/crear-producto", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombre: form.nombre, precio: form.precio, tipo: form.tipo, stock: form.stock }),
      });
      r = await resp.json();
    } catch (err) {
      return { ok: false, error: "No hay conexión con el servidor. Revisa el internet e intenta de nuevo." };
    }
    if (r.ok) {
      mostrarAviso(`Producto creado: ${form.nombre}. Ya quedó en Shopify y en todos los aparatos.`);
      cargarProductos();
    }
    return r;
  }

  // Guarda los cambios de "Editar": nombre, precio, stock, método de pago y
  // foto. Si el producto ya existe en Shopify, sincroniza ahí nombre/precio y
  // (si cambió) el stock — antes esto solo se guardaba en la pantalla y se
  // perdía en cuanto la app volvía a cargar el catálogo real de Shopify.
  async function handleEditProduct(form) {
    const original = editTarget;
    const nombre = form.nombre.trim();
    const precio = Number(form.precio);
    const nuevoStock = form.tipo === "producto" ? Number(form.stock) : null;

    // Actualiza primero en la app, para que se vea al instante.
    setProducts((prev) => prev.map((p) => (p.id === original.id ? {
      ...p, nombre, tipo: form.tipo, precio,
      metodoPago: form.metodoPago, stock: nuevoStock, foto: form.foto || p.foto,
    } : p)));

    if (!original.shopifyProductId) {
      // Producto solo local (no viene de Shopify): no hay nada más que sincronizar.
      return { ok: true };
    }

    if (nombre !== original.nombre || precio !== original.precio) {
      try {
        const resp = await fetch("/api/actualizar-producto", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            shopifyProductId: original.shopifyProductId,
            shopifyVariantId: original.shopifyVariantId,
            nombre: nombre !== original.nombre ? nombre : undefined,
            precio: precio !== original.precio ? precio : undefined,
          }),
        });
        const r = await resp.json();
        if (!r.ok) {
          setProducts((prev) => prev.map((p) => (p.id === original.id ? original : p)));
          return { ok: false, error: r.error || "No se pudo guardar en Shopify." };
        }
      } catch (err) {
        setProducts((prev) => prev.map((p) => (p.id === original.id ? original : p)));
        return { ok: false, error: "No se pudo conectar con el servidor." };
      }
    }

    if (original.tipo === "producto" && nuevoStock != null && nuevoStock !== original.stock) {
      const delta = nuevoStock - (original.stock || 0);
      try {
        const resp = await fetch("/api/ajustar-stock", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ inventoryItemId: original.inventoryItemId, variantId: original.shopifyVariantId, delta, motivo: "correccion" }),
        });
        const r = await resp.json();
        if (r.ok && r.stockNuevo != null) {
          setProducts((prev) => prev.map((p) => (p.id === original.id ? { ...p, stock: r.stockNuevo } : p)));
        } else if (!r.ok) {
          setProducts((prev) => prev.map((p) => (p.id === original.id ? { ...p, stock: original.stock } : p)));
          return { ok: false, error: `Nombre/precio guardados, pero el stock no se pudo corregir: ${r.error}` };
        }
      } catch (err) {
        setProducts((prev) => prev.map((p) => (p.id === original.id ? { ...p, stock: original.stock } : p)));
        return { ok: false, error: "Nombre/precio guardados, pero no se pudo conectar para corregir el stock." };
      }
    }

    return { ok: true };
  }

  // Agrega un producto a la cuenta actual. Si ya está, le sube 1 a la cantidad
  // (sin pasarse del stock disponible, para los productos físicos).
  function agregarACuenta(producto) {
    setCuenta((prev) => {
      const linea = prev.find((l) => l.producto.id === producto.id);
      if (linea) {
        return prev.map((l) => {
          if (l.producto.id !== producto.id) return l;
          const tope = l.producto.tipo === "producto" ? (l.producto.stock ?? 9999) : 9999;
          return { ...l, cantidad: Math.min(l.cantidad + 1, Math.max(1, tope)) };
        });
      }
      return [...prev, { lineId: `${producto.id}-${Date.now()}`, producto, cantidad: 1, precio: producto.precio }];
    });
    mostrarAviso(`Agregado a la cuenta: ${producto.nombre}`);
  }

  // Agrega un "cobro libre" a la cuenta: algo que no está en la lista de
  // productos (nombre y precio libres). Se registra como "servicio", así NUNCA
  // toca el inventario ni Shopify — solo queda en el registro de ventas y en
  // el reporte, para que la Dra. pueda cobrarlo sin tener que crearlo como
  // producto de verdad.
  function agregarCobroLibre(nombre, precio) {
    const id = `libre-${Date.now()}`;
    setCuenta((prev) => [...prev, {
      lineId: `${id}-linea`,
      producto: { id, nombre, precio: Number(precio) || 0, tipo: "servicio", shopifyProductId: null, shopifyVariantId: null, inventoryItemId: null, stock: null },
      cantidad: 1,
      precio: Number(precio) || 0,
    }]);
    mostrarAviso(`Agregado a la cuenta: ${nombre}`);
  }

  function quitarDeCuenta(lineId) {
    setCuenta((prev) => prev.filter((l) => l.lineId !== lineId));
  }

  function cambiarLinea(lineId, campo, valor) {
    setCuenta((prev) => prev.map((l) => (l.lineId === lineId ? { ...l, [campo]: valor } : l)));
  }

  // Guarda una venta en el cajón compartido y ESPERA la respuesta, para poder
  // encadenar varias ventas de una misma cuenta sin que se pisen entre sí.
  async function guardarVentaCompartidaAsync(accion, datos) {
    try {
      await fetch("/api/ventas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accion, ...datos }),
      });
    } catch (err) {}
  }

  // Registra UNA línea de la cuenta: la guarda, la manda a los registros y
  // descuenta su stock en Shopify. Todas las líneas de una cuenta comparten el
  // mismo ticketId, el mismo cliente y la misma fecha.
  // Devuelve { ok: true } si todo quedó sincronizado con Shopify, o
  // { ok: false, nombre, error } si la venta se guardó pero el stock en
  // Shopify NO se pudo descontar — para que quien cobró se entere y lo pueda
  // corregir a mano, en vez de que el número quede mal en silencio.
  async function registrarLineaVenta(linea, meta, indice) {
    const producto = linea.producto;
    const cantidad = Number(linea.cantidad) || 1;
    const precio = linea.precio !== "" && linea.precio != null ? Number(linea.precio) : producto.precio;

    const venta = {
      id: meta.ticketId * 1000 + indice, ticketId: meta.ticketId,
      productoId: producto.id, nombre: producto.nombre, cantidad, precio,
      metodoPago: meta.metodoPago, canal: "Presencial", fecha: meta.fecha,
      cliente: meta.cliente,
      // Guardamos el cliente también en "vendedor" por compatibilidad con la hoja de Google.
      vendedor: meta.cliente,
      tipo: producto.tipo, shopifyVariantId: producto.shopifyVariantId || null, inventoryItemId: producto.inventoryItemId || null,
    };
    setSales((prev) => [venta, ...prev]);
    enviarAlRegistro({ accion: "venta", ...venta, total: precio * cantidad });
    await guardarVentaCompartidaAsync("agregar", { venta });

    if (producto.tipo === "producto") {
      const nuevoStock = Math.max(0, (producto.stock || 0) - cantidad);
      setProducts((prev) => prev.map((p) => (p.id === producto.id ? { ...p, stock: nuevoStock } : p)));
      if (producto.shopifyVariantId) {
        const r = await descontarStockEnShopify(producto.shopifyVariantId, cantidad);
        if (r?.ok && r.stockNuevo != null) {
          setProducts((prev) => prev.map((p) => (p.id === producto.id ? { ...p, stock: r.stockNuevo } : p)));
        } else {
          // No se pudo descontar en Shopify. Dejamos el stock que había ANTES
          // de la venta (no el optimista) para no mostrar un número que no es
          // real, y avisamos del fallo en vez de quedarnos callados.
          setProducts((prev) => prev.map((p) => (p.id === producto.id ? { ...p, stock: producto.stock } : p)));
          return { ok: false, nombre: producto.nombre, error: r?.error || "No se pudo conectar con Shopify." };
        }
      }
    }
    return { ok: true };
  }

  // Cobra TODA la cuenta: registra cada producto con el mismo cliente y muestra
  // el total cobrado. Vacía la cuenta al terminar.
  async function handleCobrar({ metodoPago }) {
    const lineas = cuenta;
    if (lineas.length === 0) return;
    // Si se eligió un día distinto a hoy (venta de hace unos días que se está
    // registrando tarde), usamos esa fecha con la hora de ahora, para que el
    // reporte la cuente en el día correcto.
    const diaElegido = fechaCuenta && fechaCuenta !== fechaLocalHoy() ? fechaCuenta : null;
    const fechaVenta = diaElegido
      ? new Date(`${diaElegido}T${new Date().toTimeString().slice(0, 8)}`).toISOString()
      : new Date().toISOString();
    const meta = {
      ticketId: Date.now(),
      cliente: (clienteCuenta || "").trim(),
      metodoPago,
      fecha: fechaVenta,
    };
    const total = lineas.reduce((s, l) => s + (Number(l.precio) || 0) * (Number(l.cantidad) || 1), 0);
    const numItems = lineas.reduce((s, l) => s + (Number(l.cantidad) || 1), 0);

    setShowCuenta(false);
    setCuenta([]);
    setClienteCuenta("");
    setFechaCuenta(fechaLocalHoy());

    // Registra las líneas una por una (en orden) para no pisar el cajón compartido.
    const fallos = [];
    for (let i = 0; i < lineas.length; i++) {
      const r = await registrarLineaVenta(lineas[i], meta, i);
      if (r && r.ok === false) fallos.push(r);
    }

    setConfirmacionStock({ cuenta: true, cliente: meta.cliente, items: numItems, total, fallos });
    // Si algo falló, dejamos el aviso más tiempo — es importante que se vea.
    setTimeout(() => setConfirmacionStock(null), fallos.length > 0 ? 12000 : 5000);
  }

  // La Dra. corrige el stock de un producto directo en la app (ej: un conteo
  // físico distinto a lo que dice el sistema). Se manda como delta (diferencia)
  // a Shopify, con motivo "correccion", para que quede en el historial.
  async function handleAjustarStock(nuevoStock) {
    const producto = ajustarTarget;
    setAjustarTarget(null);
    const delta = Number(nuevoStock) - (producto.stock || 0);
    if (!delta) return;
    // Actualiza primero en la app, para que se vea al instante.
    setProducts((prev) => prev.map((p) => (p.id === producto.id ? { ...p, stock: Number(nuevoStock) } : p)));
    try {
      const response = await fetch("/api/ajustar-stock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inventoryItemId: producto.inventoryItemId,
          variantId: producto.shopifyVariantId,
          delta,
          motivo: "correccion",
        }),
      });
      const r = await response.json();
      if (r.ok) {
        const stockFinal = r.stockNuevo != null ? r.stockNuevo : Number(nuevoStock);
        setProducts((prev) => prev.map((p) => (p.id === producto.id ? { ...p, stock: stockFinal } : p)));
        mostrarAviso(`Stock corregido: ${producto.nombre} → ${stockFinal}.`);
      } else {
        setProducts((prev) => prev.map((p) => (p.id === producto.id ? { ...p, stock: producto.stock } : p)));
        mostrarAviso(`No se pudo corregir el stock: ${r.error}`, "error");
      }
    } catch (err) {
      setProducts((prev) => prev.map((p) => (p.id === producto.id ? { ...p, stock: producto.stock } : p)));
      mostrarAviso("No se pudo conectar para corregir el stock.", "error");
    }
  }

  // Cancela una venta: la quita del registro y, si era un producto, devuelve la
  // cantidad al stock en Shopify (para que el inventario quede correcto).
  async function handleCancelarVenta(venta) {
    const total = venta.precio * venta.cantidad;
    if (!window.confirm(`¿Cancelar esta venta?\n${venta.cantidad} × ${venta.nombre} — Q${total}`)) return;

    setSales((prev) => prev.filter((s) => s.id !== venta.id));
    // Deja constancia de la cancelación en el registro seguro (Google Sheets).
    enviarAlRegistro({ accion: "cancelacion", ...venta, total });
    // Quita la venta del cajón compartido en Shopify (todos los aparatos).
    guardarVentaCompartida("cancelar", { id: venta.id, definitivo: true });

    if (venta.tipo === "producto" && (venta.inventoryItemId || venta.shopifyVariantId)) {
      try {
        const response = await fetch("/api/ajustar-stock", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            inventoryItemId: venta.inventoryItemId,
            variantId: venta.shopifyVariantId,
            delta: venta.cantidad,
            motivo: "cancelacion",
          }),
        });
        const r = await response.json();
        if (r.ok) {
          if (r.stockNuevo != null) {
            setProducts((prev) => prev.map((p) => (p.shopifyVariantId === venta.shopifyVariantId ? { ...p, stock: r.stockNuevo } : p)));
          }
          mostrarAviso(`Venta cancelada. Se devolvieron ${venta.cantidad} al stock de ${venta.nombre}.`);
        } else {
          mostrarAviso(`Venta cancelada, pero no se pudo devolver el stock: ${r.error}`, "error");
        }
      } catch (err) {
        mostrarAviso("Venta cancelada. No se pudo conectar para devolver el stock.", "error");
      }
    } else {
      mostrarAviso("Venta cancelada.");
    }
  }

  // Guarda los cambios de una cuenta ya cobrada: nombre del cliente, cantidades,
  // precios, productos agregados o quitados. Ajusta el stock en Shopify por la
  // DIFERENCIA (no vuelve a descontar todo), y reemplaza las ventas de esa
  // cuenta en el registro compartido.
  async function handleGuardarEdicionCuenta(cuentaOriginal, form) {
    setEditarCuentaTarget(null);
    const cliente = (form.cliente || "").trim();
    const nuevasLineas = form.lineas;
    const idsOriginales = new Set(cuentaOriginal.map((v) => v.id));
    const idsConservados = new Set(nuevasLineas.filter((l) => l.ventaId).map((l) => l.ventaId));

    // 1) Ajustes de stock: líneas quitadas devuelven todo, líneas conservadas
    // ajustan la diferencia, líneas nuevas descuentan completo.
    const ajustes = [];
    for (const v of cuentaOriginal) {
      if (!idsConservados.has(v.id) && v.tipo === "producto") {
        ajustes.push({ productoId: v.productoId, shopifyVariantId: v.shopifyVariantId, inventoryItemId: v.inventoryItemId, delta: v.cantidad });
      }
    }
    for (const l of nuevasLineas) {
      if (!l.ventaId || l.tipo !== "producto") continue;
      const original = cuentaOriginal.find((v) => v.id === l.ventaId);
      if (!original) continue;
      const diff = original.cantidad - Number(l.cantidad);
      if (diff !== 0) {
        ajustes.push({ productoId: original.productoId, shopifyVariantId: original.shopifyVariantId, inventoryItemId: original.inventoryItemId, delta: diff });
      }
    }
    for (const l of nuevasLineas) {
      if (l.ventaId || l.tipo !== "producto") continue;
      ajustes.push({ productoId: l.productoId, shopifyVariantId: l.shopifyVariantId, inventoryItemId: l.inventoryItemId, delta: -Number(l.cantidad) });
    }
    // 2) Primero se guarda la cuenta en el registro compartido, todo de una vez.
    // Si falla, no se toca el stock y la cuenta queda como estaba.
    const primera = cuentaOriginal[0];
    const ticketId = primera.ticketId || Date.now();
    // Ids nuevos: los de la versión anterior quedan anotados como cancelados.
    const base = Date.now() * 1000;
    const ventasFinales = nuevasLineas.map((l, i) => ({
      id: base + i,
      ticketId,
      productoId: l.productoId,
      nombre: l.nombre,
      cantidad: Number(l.cantidad) || 1,
      precio: Number(l.precio) || 0,
      metodoPago: primera.metodoPago,
      canal: primera.canal || "Presencial",
      fecha: primera.fecha,
      cliente,
      vendedor: cliente,
      tipo: l.tipo,
      shopifyVariantId: l.shopifyVariantId || null,
      inventoryItemId: l.inventoryItemId || null,
    }));

    let guardado = false;
    try {
      const resp = await fetch("/api/ventas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accion: "reemplazar", ids: [...idsOriginales], ventas: ventasFinales }),
      });
      guardado = (await resp.json()).ok;
    } catch (err) {}
    if (!guardado) {
      mostrarAviso("No se pudo guardar el cambio. La cuenta quedó como estaba; inténtalo de nuevo.", "error");
      return;
    }
    setSales((prev) => [...ventasFinales, ...prev.filter((s) => !idsOriginales.has(s.id))]);

    // 3) Y después se ajusta el stock en Shopify por la diferencia.
    for (const a of ajustes) {
      if (!a.delta) continue;
      // Actualiza primero en la app (como el resto de la app), para que se vea
      // al instante; luego corrige con el valor real que devuelva Shopify.
      if (a.productoId != null) {
        setProducts((prev) => prev.map((p) => (p.id === a.productoId ? { ...p, stock: Math.max(0, (p.stock || 0) + a.delta) } : p)));
      }
      try {
        const response = await fetch("/api/ajustar-stock", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ inventoryItemId: a.inventoryItemId, variantId: a.shopifyVariantId, delta: a.delta, motivo: "correccion" }),
        });
        const r = await response.json();
        if (r.ok && r.stockNuevo != null && a.productoId != null) {
          setProducts((prev) => prev.map((p) => (p.id === a.productoId ? { ...p, stock: r.stockNuevo } : p)));
        }
      } catch (err) {}
    }

    const total = ventasFinales.reduce((s, v) => s + v.precio * v.cantidad, 0);
    enviarAlRegistro({ accion: "edicion_cuenta", ticketId, cliente, total });
    mostrarAviso(`Cuenta actualizada${cliente ? ` — ${cliente}` : ""}. Total: Q${total}.`);
  }

  // ---------- Pedidos (reabastecimiento) ----------
  function actualizarPedidoLocal(productoId, pedido) {
    setProducts((prev) => prev.map((p) => (p.id === productoId ? { ...p, pedido } : p)));
  }

  async function llamarApiPedido(producto, accion, cantidad, hastaFecha) {
    try {
      const response = await fetch("/api/pedido", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: producto.shopifyProductId, accion, cantidad, hastaFecha }),
      });
      return await response.json();
    } catch (err) {
      return { ok: false, error: "No se pudo conectar con el servidor." };
    }
  }

  // Alguien marca a mano un producto como "hay que pedirlo".
  async function marcarPorPedir(producto) {
    const anterior = producto.pedido || null;
    actualizarPedidoLocal(producto.id, { estado: "por_pedir", fecha: new Date().toISOString() });
    const r = await llamarApiPedido(producto, "por_pedir");
    if (!r.ok) {
      actualizarPedidoLocal(producto.id, anterior);
      mostrarAviso(`No se pudo guardar: ${r.error}`, "error");
    }
  }

  // Quita un producto de la lista de pedidos (o cancela un pedido anotado).
  async function quitarDePedidos(producto) {
    const anterior = producto.pedido || null;
    actualizarPedidoLocal(producto.id, null);
    const r = await llamarApiPedido(producto, "quitar");
    if (!r.ok) {
      actualizarPedidoLocal(producto.id, anterior);
      mostrarAviso(`No se pudo quitar: ${r.error}`, "error");
    }
  }

  // Esconde un producto de "Por pedir" aunque tenga stock bajo (p. ej. algo que
  // ya no se va a volver a pedir). Se puede regresar buscándolo abajo.
  async function descartarDePedidos(producto) {
    const anterior = producto.pedido || null;
    actualizarPedidoLocal(producto.id, { estado: "descartado", fecha: new Date().toISOString() });
    const r = await llamarApiPedido(producto, "descartado");
    if (r.ok) {
      mostrarAviso(`${producto.nombre} se quitó de la lista. Puedes regresarlo buscándolo abajo.`);
    } else {
      actualizarPedidoLocal(producto.id, anterior);
      mostrarAviso(`No se pudo quitar: ${r.error}`, "error");
    }
  }

  // El proveedor no tiene el producto: queda en "back order" con fecha estimada
  // de regreso, o sin fecha ("hasta confirmación").
  async function handleBackorder(form) {
    const producto = backorderTarget;
    setBackorderTarget(null);
    const anterior = producto.pedido || null;
    const hastaFecha = form.hastaFecha || null;
    actualizarPedidoLocal(producto.id, { estado: "backorder", hastaFecha, fecha: new Date().toISOString() });
    const r = await llamarApiPedido(producto, "backorder", null, hastaFecha);
    if (r.ok) {
      mostrarAviso(hastaFecha
        ? `${producto.nombre}: agotado con proveedor, regresa ${formatearFecha(hastaFecha)}.`
        : `${producto.nombre}: agotado con proveedor hasta confirmación.`);
    } else {
      actualizarPedidoLocal(producto.id, anterior);
      mostrarAviso(`No se pudo guardar: ${r.error}`, "error");
    }
  }

  // Yeimi pone la cantidad a pedir de un producto y lo manda a la lista
  // "Pendiente de aprobación". La Dra. después aprueba todo de una.
  async function handlePonerPendiente(form) {
    const producto = cantidadTarget;
    const cantidad = Number(form.cantidad);
    setCantidadTarget(null);
    const anterior = producto.pedido || null;
    actualizarPedidoLocal(producto.id, { estado: "pendiente", cantidad, fecha: new Date().toISOString() });
    const r = await llamarApiPedido(producto, "pendiente", cantidad);
    if (r.ok) {
      mostrarAviso(`Agregado al pedido: ${cantidad} × ${producto.nombre}. Falta que la Dra. lo apruebe.`);
    } else {
      actualizarPedidoLocal(producto.id, anterior);
      mostrarAviso(`No se pudo agregar: ${r.error}`, "error");
    }
  }

  // La Dra. APRUEBA TODO el pedido pendiente de una sola vez (un clic). Cada
  // producto pasa de "pendiente" a "aprobado" (listo para que Yeimi lo pida).
  async function handleAprobarTodo() {
    const lista = products.filter((p) => p.pedido?.estado === "pendiente");
    if (lista.length === 0) return;
    // Actualiza todo en la app al instante.
    lista.forEach((p) => actualizarPedidoLocal(p.id, { ...p.pedido, estado: "aprobado" }));
    let fallos = 0;
    for (const p of lista) {
      const r = await llamarApiPedido(p, "aprobado", p.pedido?.cantidad);
      if (!r.ok) fallos++;
    }
    if (fallos === 0) {
      mostrarAviso(`✅ Pedido aprobado por la Dra.: ${lista.length} ${lista.length === 1 ? "producto" : "productos"}. Ya se pueden pedir.`);
    } else {
      mostrarAviso(`Se aprobaron ${lista.length - fallos} de ${lista.length}. ${fallos} no se pudieron guardar, intenta de nuevo.`, "error");
    }
  }

  // La Dra. aprueba UN SOLO producto de la lista pendiente, sin tener que
  // aprobar todo el lote junto.
  async function handleAprobarUno(producto) {
    const anterior = producto.pedido || null;
    actualizarPedidoLocal(producto.id, { ...producto.pedido, estado: "aprobado" });
    const r = await llamarApiPedido(producto, "aprobado", producto.pedido?.cantidad);
    if (r.ok) {
      mostrarAviso(`✓ Aprobado: ${producto.pedido?.cantidad ?? "—"} × ${producto.nombre}. Ya se puede pedir.`);
    } else {
      actualizarPedidoLocal(producto.id, anterior);
      mostrarAviso(`No se pudo aprobar: ${r.error}`, "error");
    }
  }

  // Se anotó un pedido al proveedor, con la cantidad ordenada.
  async function handleMarcarPedido(form) {
    const producto = pedidoTarget;
    const cantidad = Number(form.cantidad);
    setPedidoTarget(null);
    const anterior = producto.pedido || null;
    actualizarPedidoLocal(producto.id, { estado: "pedido", cantidad, fecha: new Date().toISOString() });
    const r = await llamarApiPedido(producto, "pedido", cantidad);
    if (r.ok) {
      mostrarAviso(`Pedido anotado: ${cantidad} × ${producto.nombre}. Todo el equipo lo ve.`);
    } else {
      actualizarPedidoLocal(producto.id, anterior);
      mostrarAviso(`No se pudo guardar el pedido: ${r.error}`, "error");
    }
  }

  // Llegó el pedido: la cantidad recibida se SUMA sola al stock en Shopify.
  async function handleRecibir(form) {
    const producto = recibirTarget;
    const cantidad = Number(form.cantidad);
    setRecibirTarget(null);
    try {
      const response = await fetch("/api/ajustar-stock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: producto.shopifyProductId,
          inventoryItemId: producto.inventoryItemId,
          variantId: producto.shopifyVariantId,
          delta: cantidad,
          motivo: "recibido",
        }),
      });
      const r = await response.json();
      if (r.ok) {
        const stockNuevo = r.stockNuevo != null ? r.stockNuevo : producto.stock + cantidad;
        setProducts((prev) => prev.map((p) => (p.id === producto.id ? { ...p, stock: stockNuevo, pedido: null } : p)));
        mostrarAviso(`Recibido: +${cantidad} ${producto.nombre}. Stock en Shopify: ${stockNuevo}.`);
      } else {
        mostrarAviso(`No se sumó en Shopify: ${r.error}`, "error");
      }
    } catch (err) {
      mostrarAviso("No se pudo conectar con el servidor. Intenta de nuevo.", "error");
    }
  }

  const totalVentas = sales.reduce((sum, s) => sum + s.precio * s.cantidad, 0);
  const stockBajo = products.filter((p) => p.tipo === "producto" && p.stock <= 3).length;

  // Listas para la pestaña "Pedidos": lo que está bajo el umbral (o marcado a
  // mano), lo que ya se ordenó y está en camino, y lo agotado con el proveedor.
  // Los "descartado" no aparecen en ninguna lista aunque tengan stock bajo.
  const productosFisicos = products.filter((p) => p.tipo === "producto");
  const pedidosEnCamino = productosFisicos.filter((p) => p.pedido?.estado === "pedido");
  const backOrders = productosFisicos.filter((p) => p.pedido?.estado === "backorder");
  // Pendiente de aprobación: Yeimi ya puso la cantidad, falta que la Dra. apruebe.
  // ATMA es el proveedor prioritario: sus productos van primero y con estrella.
  const atmaPrimero = (a, b) => Number(!!b.esAtma) - Number(!!a.esAtma);
  const pendientesAprob = productosFisicos.filter((p) => p.pedido?.estado === "pendiente").sort(atmaPrimero);
  // Aprobados por la Dra.: ya se pueden pedir (esperan a que Yeimi los ordene).
  const aprobados = productosFisicos.filter((p) => p.pedido?.estado === "aprobado").sort(atmaPrimero);
  const porPedir = productosFisicos.filter(
    (p) => !["pendiente", "aprobado", "pedido", "backorder", "descartado"].includes(p.pedido?.estado) &&
      (p.stock < UMBRAL_PEDIDO || p.pedido?.estado === "por_pedir")
  ).sort(atmaPrimero);
  const pendientes = porPedir.length + pendientesAprob.length + aprobados.length + pedidosEnCamino.length;

  // Reporte agrupado por día
  const porDia = sales.reduce((acc, s) => {
    const dia = new Date(s.fecha).toLocaleDateString("es-GT", { day: "numeric", month: "short", year: "numeric" });
    if (!acc[dia]) acc[dia] = [];
    acc[dia].push(s);
    return acc;
  }, {});

  const totalPresencial = sales.filter((s) => s.canal === "Presencial").reduce((s2, v) => s2 + v.precio * v.cantidad, 0);
  const totalEnLinea = sales.filter((s) => s.canal === "En línea").reduce((s2, v) => s2 + v.precio * v.cantidad, 0);

  // Reporte agrupado por CUENTA (cada cliente que compró varios productos juntos).
  // Las ventas de una misma cuenta comparten ticketId; las ventas viejas sin
  // ticketId se muestran cada una como su propia cuenta.
  const porCuenta = sales.reduce((acc, s) => {
    const clave = s.ticketId ? `t${s.ticketId}` : `s${s.id}`;
    if (!acc[clave]) acc[clave] = [];
    acc[clave].push(s);
    return acc;
  }, {});
  // De más reciente a más antigua.
  const cuentasOrdenadas = Object.values(porCuenta).sort(
    (a, b) => Date.parse(b[0].fecha) - Date.parse(a[0].fecha)
  );

  return (
    <div className="min-h-screen bg-[#F7F4EC] font-sans text-[#2F4A33]">
      <header className="px-5 pt-6 pb-4 border-b border-[#E4DFCE] bg-[#F7F4EC] sticky top-0 z-10">
        <p className="text-xs tracking-widest text-[#6B4E71] font-semibold uppercase">Dra. Mariale Rivers</p>
        <h1 className="font-serif text-2xl font-bold mt-1">Inventario · Clínica</h1>
        {new Date() < new Date("2027-01-05T00:00:00-06:00") && (
          <div className="mt-3 rounded-xl border border-[#E4DFCE] bg-white px-3 py-2 text-xs text-[#6B4E71]">
            <span className="font-semibold">Cierre de fin de año:</span> la clínica cierra del 18 de diciembre al 4 de enero y
            el apotecario online del 22 de diciembre al 4 de enero. Se reabre el 5 de enero.
          </div>
        )}
        <div className="flex gap-4 mt-3 text-sm flex-wrap">
          <div className="flex items-center gap-1.5">
            <DollarSign className="w-4 h-4 text-[#4B6B4F]" />
            <span className="text-[#2F4A33]">Q{totalVentas} en ventas</span>
          </div>
          {stockBajo > 0 && (
            <div className="flex items-center gap-1.5">
              <TrendingDown className="w-4 h-4 text-[#A6402F]" />
              <span className="text-[#A6402F]">{stockBajo} con stock bajo</span>
            </div>
          )}
          <button
            onClick={() => setShowScanner(true)}
            className="flex items-center gap-1.5 text-xs font-semibold bg-[#4B6B4F] text-white px-3 py-1.5 rounded-full shadow-sm hover:bg-[#3A5540] transition ml-auto"
          >
            <ScanLine className="w-3.5 h-3.5" />
            <span>Escanear</span>
          </button>
          <button
            onClick={() => setShopifySynced((s) => !s)}
            className="flex items-center gap-1.5 text-xs bg-white border border-[#E4DFCE] px-2.5 py-1 rounded-full"
          >
            <Link2 className="w-3.5 h-3.5 text-[#6B4E71]" />
            <span className={shopifySynced ? "text-[#4B6B4F]" : "text-[#8A8368]"}>
              {shopifySynced ? "Shopify conectado" : "Shopify no conectado"}
            </span>
          </button>
          <button
            onClick={() => setShowQR(true)}
            className="flex items-center gap-1.5 text-xs bg-white border border-[#E4DFCE] px-2.5 py-1 rounded-full"
          >
            <QrCode className="w-3.5 h-3.5 text-[#6B4E71]" />
            <span className="text-[#2F4A33]">Códigos QR</span>
          </button>
        </div>
      </header>

      <div className="flex flex-wrap px-5 gap-2 mt-4">
        <button onClick={() => setTab("inventario")} className={`flex items-center gap-1.5 text-sm font-medium px-4 py-2 rounded-full transition ${tab === "inventario" ? "bg-[#4B6B4F] text-white" : "bg-white text-[#2F4A33] border border-[#E4DFCE]"}`}>
          <Package className="w-4 h-4" /> Inventario
        </button>
        <button onClick={() => setTab("pedidos")} className={`flex items-center gap-1.5 text-sm font-medium px-4 py-2 rounded-full transition ${tab === "pedidos" ? "bg-[#4B6B4F] text-white" : "bg-white text-[#2F4A33] border border-[#E4DFCE]"}`}>
          <ShoppingCart className="w-4 h-4" /> Pedidos
          {pendientes > 0 && (
            <span className={`text-xs font-bold rounded-full px-1.5 min-w-[1.25rem] text-center ${tab === "pedidos" ? "bg-white/25 text-white" : "bg-[#A6402F] text-white"}`}>
              {pendientes}
            </span>
          )}
        </button>
        <button onClick={() => setTab("ventas")} className={`flex items-center gap-1.5 text-sm font-medium px-4 py-2 rounded-full transition ${tab === "ventas" ? "bg-[#4B6B4F] text-white" : "bg-white text-[#2F4A33] border border-[#E4DFCE]"}`}>
          <Receipt className="w-4 h-4" /> Ventas
        </button>
        <button onClick={() => setTab("reporte")} className={`flex items-center gap-1.5 text-sm font-medium px-4 py-2 rounded-full transition ${tab === "reporte" ? "bg-[#4B6B4F] text-white" : "bg-white text-[#2F4A33] border border-[#E4DFCE]"}`}>
          <Calendar className="w-4 h-4" /> Reporte
        </button>
      </div>

      <main className="px-5 py-4 pb-24">
        {tab === "inventario" && (
          <>
            <div className="flex gap-2 mb-4">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#8A8368] absolute left-3 top-1/2 -translate-y-1/2" />
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar producto o servicio..."
                  className="w-full bg-white border border-[#E4DFCE] rounded-xl pl-9 pr-3 py-2.5 text-sm placeholder:text-[#8A8368] focus:outline-none focus:ring-2 focus:ring-[#4B6B4F]/30" />
              </div>
              <button onClick={() => setShowResumen(true)}
                className="flex items-center gap-1.5 bg-white border border-[#E4DFCE] px-3 py-2.5 rounded-xl text-sm text-[#2F4A33] hover:bg-[#F0EDE1] transition shrink-0">
                <ListChecks className="w-4 h-4 text-[#4B6B4F]" />
                Ver todo
              </button>
              <button onClick={() => setShowAdd(true)} title="Crear un producto o servicio nuevo en el catálogo"
                className="flex items-center gap-1.5 bg-white border border-[#E4DFCE] px-3 py-2.5 rounded-xl text-sm text-[#2F4A33] hover:bg-[#F0EDE1] transition shrink-0">
                <Plus className="w-4 h-4 text-[#4B6B4F]" />
                Nuevo producto
              </button>
            </div>
            <div className="space-y-3">
              {cargandoProductos && <p className="text-sm text-[#8A8368] text-center py-8">Cargando productos de Shopify...</p>}
              {!cargandoProductos && filtered.length === 0 && <p className="text-sm text-[#8A8368] text-center py-8">No hay nada que coincida.</p>}
              {filtered.map((p) => <ProductCard key={p.id} p={p} onSell={agregarACuenta} onEdit={setEditTarget} onAjustarStock={setAjustarTarget} />)}
            </div>
          </>
        )}

        {tab === "pedidos" && (
          <PedidosTab
            porPedir={porPedir}
            pendientesAprob={pendientesAprob}
            aprobados={aprobados}
            enCamino={pedidosEnCamino}
            backOrders={backOrders}
            productos={productosFisicos}
            cargando={cargandoProductos}
            onRefrescar={cargarProductos}
            onMarcarPorPedir={marcarPorPedir}
            onPonerCantidad={setCantidadTarget}
            onAprobarTodo={handleAprobarTodo}
            onAprobarUno={handleAprobarUno}
            onQuitar={quitarDePedidos}
            onDescartar={descartarDePedidos}
            onAbrirPedido={setPedidoTarget}
            onAbrirRecibir={setRecibirTarget}
            onAbrirBackorder={setBackorderTarget}
          />
        )}

        {tab === "ventas" && (
          <div className="space-y-3">
            {sales.length === 0 && <p className="text-sm text-[#8A8368] text-center py-8">Todavía no has registrado ninguna venta.</p>}
            {sales.map((s) => (
              <div key={s.id} className="bg-white rounded-xl border border-[#E4DFCE] p-4 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-sm">{s.nombre}</p>
                    <Badge tone={s.canal === "En línea" ? "servicio" : "ok"}>{s.canal}</Badge>
                  </div>
                  <p className="text-xs text-[#8A8368] mt-0.5 flex items-center gap-1">
                    <MetodoIcon metodo={s.metodoPago} className="w-3.5 h-3.5" />
                    {s.cantidad} × Q{s.precio} · {s.metodoPago}{s.vendedor ? ` · ${s.vendedor}` : ""}
                  </p>
                  <p className="text-xs text-[#8A8368]">
                    {new Date(s.fecha).toLocaleDateString("es-GT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className="font-serif font-bold text-[#4B6B4F]">Q{s.precio * s.cantidad}</span>
                  <button onClick={() => handleCancelarVenta(s)} className="flex items-center gap-1 text-xs text-[#A6402F] hover:underline">
                    <X className="w-3 h-3" /> Cancelar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "reporte" && (
          <div className="space-y-5">
            {sales.length > 0 && (
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-white rounded-xl border border-[#E4DFCE] p-3">
                  <p className="text-xs text-[#8A8368]">Presencial</p>
                  <p className="font-serif font-bold text-lg text-[#4B6B4F]">Q{totalPresencial}</p>
                </div>
                <div className="bg-white rounded-xl border border-[#E4DFCE] p-3">
                  <p className="text-xs text-[#8A8368]">En línea (Shopify)</p>
                  <p className="font-serif font-bold text-lg text-[#6B4E71]">Q{totalEnLinea}</p>
                </div>
              </div>
            )}

            {/* Selector de vista: por día o por cliente (cuenta) */}
            {sales.length > 0 && (
              <div className="flex gap-2">
                <button onClick={() => setReporteVista("dia")}
                  className={`flex-1 flex items-center justify-center gap-1.5 text-sm font-medium py-2 rounded-lg border transition ${reporteVista === "dia" ? "bg-[#4B6B4F] text-white border-[#4B6B4F]" : "bg-white text-[#2F4A33] border-[#E4DFCE]"}`}>
                  <Calendar className="w-4 h-4" /> Por día
                </button>
                <button onClick={() => setReporteVista("cliente")}
                  className={`flex-1 flex items-center justify-center gap-1.5 text-sm font-medium py-2 rounded-lg border transition ${reporteVista === "cliente" ? "bg-[#4B6B4F] text-white border-[#4B6B4F]" : "bg-white text-[#2F4A33] border-[#E4DFCE]"}`}>
                  <Users className="w-4 h-4" /> Por cliente
                </button>
              </div>
            )}

            {sales.length === 0 && <p className="text-sm text-[#8A8368] text-center py-8">Aún no hay ventas para reportar.</p>}

            {/* Vista por día */}
            {reporteVista === "dia" && Object.entries(porDia).map(([dia, ventasDia]) => {
              const totalDia = ventasDia.reduce((s, v) => s + v.precio * v.cantidad, 0);
              return (
                <div key={dia} className="bg-white rounded-2xl border border-[#E4DFCE] p-4">
                  <div className="flex justify-between items-center mb-2">
                    <h3 className="font-serif font-bold text-[#2F4A33]">{dia}</h3>
                    <span className="font-bold text-[#4B6B4F]">Q{totalDia}</span>
                  </div>
                  <div className="divide-y divide-[#E4DFCE]">
                    {ventasDia.map((v) => (
                      <div key={v.id} className="flex justify-between py-1.5 text-sm">
                        <span className="text-[#2F4A33]">
                          {new Date(v.fecha).toLocaleTimeString("es-GT", { hour: "2-digit", minute: "2-digit" })} · {v.nombre}
                          <span className={`ml-2 text-xs ${v.canal === "En línea" ? "text-[#6B4E71]" : "text-[#4B6B4F]"}`}>({v.canal})</span>
                        </span>
                        <span className="text-[#8A8368]">{v.cantidad} × Q{v.precio} · {v.metodoPago}{v.vendedor ? ` · ${v.vendedor}` : ""}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}

            {/* Vista por cliente: cada cuenta (compra de un cliente) con su TOTAL a cobrar */}
            {reporteVista === "cliente" && cuentasOrdenadas.map((ventasCuenta) => {
              const totalCuenta = ventasCuenta.reduce((s, v) => s + v.precio * v.cantidad, 0);
              const unidades = ventasCuenta.reduce((s, v) => s + v.cantidad, 0);
              const primera = ventasCuenta[0];
              const nombreCliente = (primera.cliente || primera.vendedor || "").trim() || "Cliente";
              const metodo = primera.metodoPago;
              return (
                <div key={primera.ticketId ? `t${primera.ticketId}` : `s${primera.id}`} className="bg-white rounded-2xl border border-[#E4DFCE] p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-9 h-9 rounded-full bg-[#F0EDE1] flex items-center justify-center shrink-0">
                        <Users className="w-4 h-4 text-[#6B4E71]" />
                      </div>
                      <div>
                        <h3 className="font-serif font-bold text-[#2F4A33] leading-tight">{nombreCliente}</h3>
                        <p className="text-xs text-[#8A8368]">
                          {new Date(primera.fecha).toLocaleDateString("es-GT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} · {unidades} {unidades === 1 ? "producto" : "productos"} · {metodo}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs text-[#8A8368]">Total a cobrar</p>
                      <span className="font-serif font-bold text-lg text-[#4B6B4F]">Q{totalCuenta}</span>
                    </div>
                  </div>
                  <div className="divide-y divide-[#E4DFCE]">
                    {ventasCuenta.map((v) => (
                      <div key={v.id} className="flex justify-between py-1.5 text-sm">
                        <span className="text-[#2F4A33]">{v.nombre}</span>
                        <span className="text-[#8A8368]">{v.cantidad} × Q{v.precio}</span>
                      </div>
                    ))}
                  </div>
                  <button onClick={() => setEditarCuentaTarget(ventasCuenta)}
                    className="mt-3 text-xs font-medium border border-[#E4DFCE] text-[#2F4A33] px-3 py-1.5 rounded-lg hover:bg-[#F7F4EC] transition">
                    Editar cuenta
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {confirmacionStock && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-[#2F4A33] text-white rounded-xl shadow-lg px-4 py-3 text-sm max-w-xs">
          <div className="flex items-center gap-2">
            <Package className="w-4 h-4 text-[#C89B3C] shrink-0" />
            <span>
              Cuenta cobrada{confirmacionStock.cliente ? ` — ${confirmacionStock.cliente}` : ""}: {confirmacionStock.items} {confirmacionStock.items === 1 ? "producto" : "productos"}.{" "}
              <strong>Total: Q{confirmacionStock.total}</strong>
            </span>
          </div>
          {(!confirmacionStock.fallos || confirmacionStock.fallos.length === 0) && (
            <p className="text-xs text-[#A8C4A2] mt-1 flex items-center gap-1">
              <Link2 className="w-3 h-3" /> Inventario descontado en Shopify
            </p>
          )}
          {confirmacionStock.fallos && confirmacionStock.fallos.length > 0 && (
            <div className="text-xs text-[#F5C9A8] mt-1.5 space-y-0.5">
              <p className="font-semibold">⚠ El cobro quedó guardado, pero no se pudo bajar el stock en Shopify de:</p>
              {confirmacionStock.fallos.map((f, i) => (
                <p key={i}>• {f.nombre} — avísale a Christine para corregirlo a mano.</p>
              ))}
            </div>
          )}
        </div>
      )}

      {aviso && (
        <div className={`fixed top-20 left-1/2 -translate-x-1/2 z-50 rounded-xl shadow-lg px-4 py-3 text-sm max-w-xs text-white ${aviso.tono === "error" ? "bg-[#A6402F]" : "bg-[#2F4A33]"}`}>
          {aviso.texto}
        </div>
      )}

      {/* Botón + para registrar una venta rápida (ej: paciente nueva): abre
          directo "Cuenta del cliente", con su fecha, nombre y "Cobro libre".
          Solo cuando no hay ya una cuenta abierta (si la hay, la barra de abajo
          hace lo mismo). Para crear un producto NUEVO del catálogo, está el
          botón "Nuevo producto" junto al buscador. */}
      {tab === "inventario" && cuenta.length === 0 && (
        <button onClick={() => setShowCuenta(true)} title="Registrar una venta"
          className="fixed bottom-6 right-6 bg-[#4B6B4F] text-white w-14 h-14 rounded-full shadow-lg flex items-center justify-center hover:bg-[#3A5540] transition">
          <Plus className="w-6 h-6" />
        </button>
      )}

      {/* Barra de la cuenta actual: aparece cuando hay productos agregados */}
      {cuenta.length > 0 && (
        <button
          onClick={() => setShowCuenta(true)}
          className="fixed bottom-4 left-4 right-4 z-40 bg-[#4B6B4F] text-white rounded-2xl shadow-xl px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#3A5540] transition"
        >
          <span className="flex items-center gap-2 font-medium min-w-0">
            <ShoppingCart className="w-5 h-5 shrink-0" />
            <span className="truncate">
              {clienteCuenta.trim() ? clienteCuenta.trim() : "Cuenta sin nombre"}
              <span className="text-white/70 font-normal"> · {cuenta.reduce((s, l) => s + (Number(l.cantidad) || 1), 0)}</span>
            </span>
          </span>
          <span className="flex items-center gap-2">
            <span className="font-serif font-bold text-lg">Q{cuenta.reduce((s, l) => s + (Number(l.precio) || 0) * (Number(l.cantidad) || 1), 0)}</span>
            <span className="bg-white/20 rounded-full px-3 py-1 text-sm font-semibold">Cobrar</span>
          </span>
        </button>
      )}

      {showAdd && <ProductForm title="Nuevo producto o servicio" onClose={() => setShowAdd(false)} onSubmit={handleAddProduct} />}
      {editTarget && <ProductForm title="Editar" initial={editTarget} onClose={() => setEditTarget(null)} onSubmit={handleEditProduct} />}
      {ajustarTarget && <AjustarStockForm target={ajustarTarget} onClose={() => setAjustarTarget(null)} onSubmit={handleAjustarStock} />}
      {editarCuentaTarget && (
        <EditarCuentaForm
          cuenta={editarCuentaTarget}
          productos={products}
          onClose={() => setEditarCuentaTarget(null)}
          onSubmit={(form) => handleGuardarEdicionCuenta(editarCuentaTarget, form)}
        />
      )}
      {showCuenta && <CuentaModal cuenta={cuenta} cliente={clienteCuenta} onCambiarCliente={setClienteCuenta} fecha={fechaCuenta} onCambiarFecha={setFechaCuenta} onClose={() => setShowCuenta(false)} onQuitar={quitarDeCuenta} onCambiar={cambiarLinea} onCobrar={handleCobrar} onAgregarLibre={agregarCobroLibre} />}
      {showResumen && <ResumenInventario products={products} onClose={() => setShowResumen(false)} />}
      {showQR && <HojaQR products={products} onClose={() => setShowQR(false)} />}
      {showScanner && <ScannerModal onScan={handleScan} cuenta={cuenta} cliente={clienteCuenta} onCobrar={() => { setShowScanner(false); setShowCuenta(true); }} onClose={() => setShowScanner(false)} />}
      {cantidadTarget && <CantidadForm target={cantidadTarget} onClose={() => setCantidadTarget(null)} onSubmit={handlePonerPendiente} />}
      {pedidoTarget && <PedidoForm target={pedidoTarget} onClose={() => setPedidoTarget(null)} onSubmit={handleMarcarPedido} />}
      {recibirTarget && <RecibirForm target={recibirTarget} onClose={() => setRecibirTarget(null)} onSubmit={handleRecibir} />}
      {backorderTarget && <BackorderForm target={backorderTarget} onClose={() => setBackorderTarget(null)} onSubmit={handleBackorder} />}
    </div>
  );
}

function ResumenInventario({ products, onClose }) {
  const productos = products.filter((p) => p.tipo === "producto");
  const servicios = products.filter((p) => p.tipo === "servicio");
  const totalUnidades = productos.reduce((sum, p) => sum + (p.stock || 0), 0);

  return (
    <Modal title="Inventario completo" onClose={onClose}>
      <div className="space-y-4">
        <div className="flex gap-3">
          <div className="flex-1 bg-white rounded-xl border border-[#E4DFCE] p-3">
            <p className="text-xs text-[#8A8368]">Productos</p>
            <p className="font-serif font-bold text-lg text-[#4B6B4F]">{productos.length}</p>
          </div>
          <div className="flex-1 bg-white rounded-xl border border-[#E4DFCE] p-3">
            <p className="text-xs text-[#8A8368]">Unidades totales</p>
            <p className="font-serif font-bold text-lg text-[#4B6B4F]">{totalUnidades}</p>
          </div>
          <div className="flex-1 bg-white rounded-xl border border-[#E4DFCE] p-3">
            <p className="text-xs text-[#8A8368]">Servicios</p>
            <p className="font-serif font-bold text-lg text-[#6B4E71]">{servicios.length}</p>
          </div>
        </div>

        <div>
          <p className="text-xs font-medium text-[#2F4A33] mb-2 uppercase tracking-wide">Productos</p>
          <div className="bg-white rounded-xl border border-[#E4DFCE] divide-y divide-[#E4DFCE]">
            {productos.map((p) => (
              <div key={p.id} className="flex items-center justify-between px-3 py-2 text-sm">
                <span className="text-[#2F4A33] truncate pr-2">{p.nombre}</span>
                <span className={`font-medium shrink-0 ${p.stock <= 3 ? "text-[#A6402F]" : "text-[#4B6B4F]"}`}>
                  {p.stock} en stock
                </span>
              </div>
            ))}
            {productos.length === 0 && <p className="text-xs text-[#8A8368] px-3 py-3">Sin productos aún.</p>}
          </div>
        </div>

        {servicios.length > 0 && (
          <div>
            <p className="text-xs font-medium text-[#2F4A33] mb-2 uppercase tracking-wide">Servicios</p>
            <div className="bg-white rounded-xl border border-[#E4DFCE] divide-y divide-[#E4DFCE]">
              {servicios.map((s) => (
                <div key={s.id} className="flex items-center justify-between px-3 py-2 text-sm">
                  <span className="text-[#2F4A33] truncate pr-2">{s.nombre}</span>
                  <span className="font-medium text-[#6B4E71] shrink-0">Q{s.precio}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

function FotoMini({ p }) {
  return (
    <div className="w-11 h-11 rounded-lg bg-[#F7F4EC] border border-[#E4DFCE] flex items-center justify-center overflow-hidden shrink-0">
      {p.foto ? <img src={p.foto} alt={p.nombre} className="w-full h-full object-cover" /> : <Camera className="w-4 h-4 text-[#4B6B4F]/40" />}
    </div>
  );
}

// La fecha de HOY en el calendario del celular (YYYY-MM-DD), no en UTC —
// para que el selector de fecha de la venta empiece en el día correcto sin
// importar la hora o la zona horaria del navegador.
function fechaLocalHoy() {
  const d = new Date();
  const mes = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mes}-${dia}`;
}

function formatearFecha(iso) {
  if (!iso) return "";
  // Las fechas "solo día" (2026-09-15) se interpretan a mediodía para que no
  // se corran un día hacia atrás por la zona horaria de Guatemala.
  const valor = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso}T12:00:00` : iso;
  const fecha = new Date(valor);
  const opciones = { day: "numeric", month: "short" };
  if (fecha.getFullYear() !== new Date().getFullYear()) opciones.year = "numeric";
  return fecha.toLocaleDateString("es-GT", opciones);
}

// Pestaña de reabastecimiento. La lista "Por pedir" se arma SOLA con los productos
// bajo el umbral — nadie tiene que revisar el inventario a mano. El flujo es:
// Por pedir → "Ya lo pedí" (con cantidad) → En camino → "Llegó" → la cantidad
// recibida se SUMA automáticamente al stock en Shopify.
function PedidosTab({ porPedir, pendientesAprob, aprobados, enCamino, backOrders, productos, cargando, onRefrescar, onMarcarPorPedir, onPonerCantidad, onAprobarTodo, onAprobarUno, onQuitar, onDescartar, onAbrirPedido, onAbrirRecibir, onAbrirBackorder }) {
  const [busca, setBusca] = useState("");
  const [copiadoId, setCopiadoId] = useState(null);

  const mensajeProveedor = (p) => `Hola, necesitaríamos ${p.pedido?.cantidad ?? ""} ${p.nombre}. ¡Muchas gracias!`.replace("  ", " ");

  async function copiarMensaje(p) {
    const texto = mensajeProveedor(p);
    try {
      await navigator.clipboard.writeText(texto);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = texto;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopiadoId(p.id);
    setTimeout(() => setCopiadoId(null), 2500);
  }

  const yaListados = new Set([...porPedir, ...pendientesAprob, ...aprobados, ...enCamino, ...backOrders].map((p) => p.id));
  const candidatos = busca.trim()
    ? productos.filter((p) => !yaListados.has(p.id) && p.nombre.toLowerCase().includes(busca.toLowerCase())).slice(0, 5)
    : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-[#8A8368]">
          Yeimi pone las cantidades en "Por pedir" → la Dra. aprueba uno por uno o todos juntos → se pide.
        </p>
        <button onClick={onRefrescar} className="flex items-center gap-1.5 text-xs bg-white border border-[#E4DFCE] px-2.5 py-1.5 rounded-full text-[#2F4A33] shrink-0">
          <RefreshCw className={`w-3.5 h-3.5 ${cargando ? "animate-spin" : ""}`} /> Actualizar
        </button>
      </div>

      <section>
        <h3 className="flex items-center gap-2 font-serif font-bold text-[#A6402F] mb-2">
          <ClipboardList className="w-4 h-4" /> Por pedir ({porPedir.length})
        </h3>
        {porPedir.length === 0 && (
          <p className="text-sm text-[#8A8368] bg-white border border-[#E4DFCE] rounded-xl px-3 py-3">Nada por pedir — todo tiene stock suficiente ✓</p>
        )}
        <div className="space-y-2">
          {porPedir.map((p) => (
            <div key={p.id} className="bg-white rounded-xl border border-[#E4DFCE] p-3 flex items-center gap-3">
              <FotoMini p={p} />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm text-[#2F4A33] truncate">{p.esAtma && <span className="text-[#C89B3C]" title="ATMA: pedir con prioridad">★ </span>}{p.nombre}</p>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <Badge tone="low">Quedan {p.stock}</Badge>
                  {p.pedido?.estado === "por_pedir" && <Badge>Marcado a mano</Badge>}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button onClick={() => onPonerCantidad(p)} className="flex items-center gap-1 text-xs font-medium bg-[#C89B3C] text-white px-3 py-1.5 rounded-lg hover:opacity-90 transition">
                  <Plus className="w-3.5 h-3.5" /> Agregar al pedido
                </button>
                <button onClick={() => onAbrirBackorder(p)} className="text-[#6B4E71] border border-[#6B4E71]/30 p-1.5 rounded-lg hover:bg-[#6B4E71]/5 transition" title="Agotado con proveedor (back order)">
                  <Hourglass className="w-4 h-4" />
                </button>
                <button onClick={() => onDescartar(p)} className="text-[#8A8368] p-1.5 hover:text-[#A6402F]" title="Quitar de la lista">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between gap-2 mb-2">
          <h3 className="flex items-center gap-2 font-serif font-bold text-[#6B4E71]">
            <ClipboardList className="w-4 h-4" /> Pendiente de aprobación ({pendientesAprob.length})
          </h3>
          {pendientesAprob.length > 0 && (
            <button onClick={onAprobarTodo} className="flex items-center gap-1.5 text-sm font-semibold bg-[#4B6B4F] text-white px-3.5 py-2 rounded-lg shadow-sm hover:bg-[#3A5540] transition shrink-0">
              <PackageCheck className="w-4 h-4" /> Aprobar pedido ({pendientesAprob.length})
            </button>
          )}
        </div>
        {pendientesAprob.length === 0 && (
          <p className="text-sm text-[#8A8368] bg-white border border-[#E4DFCE] rounded-xl px-3 py-3">Nada pendiente. Agrega productos desde "Por pedir" con su cantidad, y aquí la Dra. aprueba todo de una.</p>
        )}
        <div className="space-y-2">
          {pendientesAprob.map((p) => (
            <div key={p.id} className="bg-white rounded-xl border border-[#6B4E71]/35 p-3 flex items-center gap-3">
              <FotoMini p={p} />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm text-[#2F4A33] truncate">{p.esAtma && <span className="text-[#C89B3C]" title="ATMA: pedir con prioridad">★ </span>}{p.nombre}</p>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <Badge tone="pedido">Pedir: {p.pedido?.cantidad ?? "—"}</Badge>
                  <span className="text-xs text-[#8A8368]">quedan {p.stock}</span>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button onClick={() => onAprobarUno(p)} className="flex items-center gap-1 text-xs font-medium bg-[#4B6B4F] text-white px-2.5 py-1.5 rounded-lg hover:bg-[#3A5540] transition">
                  <PackageCheck className="w-3.5 h-3.5" /> Aprobar
                </button>
                <button onClick={() => onPonerCantidad(p)} className="text-xs font-medium border border-[#E4DFCE] text-[#2F4A33] px-2.5 py-1.5 rounded-lg hover:bg-[#F7F4EC] transition">
                  Cambiar
                </button>
                <button onClick={() => onQuitar(p)} className="text-[#8A8368] p-1.5 hover:text-[#A6402F]" title="Quitar del pedido">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3 className="flex items-center gap-2 font-serif font-bold text-[#4B6B4F] mb-2">
          <PackageCheck className="w-4 h-4" /> Aprobados — listos para pedir ({aprobados.length})
        </h3>
        {aprobados.length === 0 && (
          <p className="text-sm text-[#8A8368] bg-white border border-[#E4DFCE] rounded-xl px-3 py-3">Nada aprobado todavía. La Dra. aprueba desde "Pendiente de aprobación".</p>
        )}
        <div className="space-y-2">
          {aprobados.map((p) => (
            <div key={p.id} className="bg-white rounded-xl border border-[#4B6B4F]/35 p-3 flex items-center gap-3">
              <FotoMini p={p} />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm text-[#2F4A33] truncate">{p.esAtma && <span className="text-[#C89B3C]" title="ATMA: pedir con prioridad">★ </span>}{p.nombre}</p>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <Badge tone="ok">✓ Aprobado: pedir {p.pedido?.cantidad ?? "—"}</Badge>
                  <span className="text-xs text-[#8A8368]">quedan {p.stock}</span>
                </div>
                <p className="text-xs italic text-[#8A8368] mt-1.5">"{mensajeProveedor(p)}"</p>
                <button onClick={() => copiarMensaje(p)} className="mt-1 text-xs font-medium text-[#4B6B4F] underline underline-offset-2 hover:opacity-80">
                  {copiadoId === p.id ? "✓ Copiado" : "Copiar mensaje"}
                </button>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button onClick={() => onAbrirPedido(p)} className="text-xs font-medium bg-[#C89B3C] text-white px-3 py-1.5 rounded-lg hover:opacity-90 transition">
                  Ya lo pedí
                </button>
                <button onClick={() => onDescartar(p)} className="text-[#8A8368] p-1.5 hover:text-[#A6402F]" title="Quitar de la lista">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3 className="flex items-center gap-2 font-serif font-bold text-[#7A5B14] mb-2">
          <Truck className="w-4 h-4" /> En camino ({enCamino.length})
        </h3>
        {enCamino.length === 0 && (
          <p className="text-sm text-[#8A8368] bg-white border border-[#E4DFCE] rounded-xl px-3 py-3">Ningún pedido en camino.</p>
        )}
        <div className="space-y-2">
          {enCamino.map((p) => (
            <div key={p.id} className="bg-white rounded-xl border border-[#E4DFCE] p-3 flex items-center gap-3">
              <FotoMini p={p} />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm text-[#2F4A33] truncate">{p.esAtma && <span className="text-[#C89B3C]" title="ATMA: pedir con prioridad">★ </span>}{p.nombre}</p>
                <p className="text-xs text-[#8A8368] mt-0.5">
                  Pedidas: {p.pedido?.cantidad ?? "?"}{p.pedido?.fecha ? ` · ${formatearFecha(p.pedido.fecha)}` : ""} · stock {p.stock}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button onClick={() => onAbrirRecibir(p)} className="flex items-center gap-1 text-xs font-medium bg-[#4B6B4F] text-white px-3 py-1.5 rounded-lg hover:bg-[#3A5540] transition">
                  <PackageCheck className="w-3.5 h-3.5" /> Llegó
                </button>
                <button onClick={() => onQuitar(p)} className="text-[#8A8368] p-1.5 hover:text-[#A6402F]" title="Cancelar pedido">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3 className="flex items-center gap-2 font-serif font-bold text-[#6B4E71] mb-2">
          <Hourglass className="w-4 h-4" /> Agotado con proveedor ({backOrders.length})
        </h3>
        {backOrders.length === 0 && (
          <p className="text-sm text-[#8A8368] bg-white border border-[#E4DFCE] rounded-xl px-3 py-3">Nada en back order.</p>
        )}
        <div className="space-y-2">
          {backOrders.map((p) => (
            <div key={p.id} className="bg-white rounded-xl border border-[#E4DFCE] p-3 flex items-center gap-3">
              <FotoMini p={p} />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm text-[#2F4A33] truncate">{p.esAtma && <span className="text-[#C89B3C]" title="ATMA: pedir con prioridad">★ </span>}{p.nombre}</p>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <Badge tone="servicio">
                    {p.pedido?.hastaFecha ? `Regresa: ${formatearFecha(p.pedido.hastaFecha)}` : "Hasta confirmación"}
                  </Badge>
                  <span className="text-xs text-[#8A8368]">stock {p.stock}</span>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button onClick={() => onAbrirPedido(p)} className="text-xs font-medium bg-[#C89B3C] text-white px-3 py-1.5 rounded-lg hover:opacity-90 transition">
                  Ya lo pedí
                </button>
                <button onClick={() => onQuitar(p)} className="text-[#8A8368] p-1.5 hover:text-[#A6402F]" title="Quitar de back order">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3 className="font-serif font-bold text-[#2F4A33] mb-2">¿Falta algo más?</h3>
        <div className="relative">
          <Search className="w-4 h-4 text-[#8A8368] absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar producto para agregarlo a la lista..."
            className="w-full bg-white border border-[#E4DFCE] rounded-xl pl-9 pr-3 py-2.5 text-sm placeholder:text-[#8A8368] focus:outline-none focus:ring-2 focus:ring-[#4B6B4F]/30" />
        </div>
        {candidatos.length > 0 && (
          <div className="bg-white rounded-xl border border-[#E4DFCE] divide-y divide-[#E4DFCE] mt-2">
            {candidatos.map((p) => (
              <div key={p.id} className="flex items-center gap-3 px-3 py-2">
                <FotoMini p={p} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-[#2F4A33] truncate">{p.nombre}</p>
                  <p className="text-xs text-[#8A8368]">Stock: {p.stock}</p>
                </div>
                <button onClick={() => { onMarcarPorPedir(p); setBusca(""); }}
                  className="text-xs font-medium border border-[#4B6B4F] text-[#4B6B4F] px-3 py-1.5 rounded-lg hover:bg-[#4B6B4F]/5 transition shrink-0">
                  + Por pedir
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

// El proveedor no tiene el producto: se anota cuándo regresa (o sin fecha,
// "hasta confirmación") para que nadie lo siga intentando pedir.
function BackorderForm({ target, onClose, onSubmit }) {
  const [hastaFecha, setHastaFecha] = useState(target.pedido?.hastaFecha || "");
  return (
    <Modal title={`Agotado con proveedor: ${target.nombre}`} onClose={onClose}>
      <div className="space-y-3">
        <p className="text-sm text-[#8A8368]">
          El producto pasa a la sección "Back order" y sale de "Por pedir". Anota la fecha en que el proveedor dice que regresa, o guárdalo sin fecha.
        </p>
        <label className="block">
          <span className="text-xs font-medium text-[#2F4A33]">Fecha estimada de regreso</span>
          <input type="date" value={hastaFecha} onChange={(e) => setHastaFecha(e.target.value)}
            className="w-full mt-1 bg-white border border-[#E4DFCE] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#4B6B4F]/30" />
        </label>
        <button onClick={() => onSubmit({ hastaFecha })} disabled={!hastaFecha}
          className="w-full bg-[#6B4E71] text-white py-2.5 rounded-lg font-medium text-sm disabled:opacity-40">
          Guardar con fecha
        </button>
        <button onClick={() => onSubmit({ hastaFecha: null })}
          className="w-full border border-[#6B4E71] text-[#6B4E71] py-2.5 rounded-lg font-medium text-sm hover:bg-[#6B4E71]/5 transition">
          Hasta confirmación (sin fecha)
        </button>
      </div>
    </Modal>
  );
}

// La Dra. corrige el stock de un producto a mano (ej: hizo un conteo físico y
// el número real es distinto al del sistema). Escribe el stock CORRECTO, no la
// diferencia — la app calcula el ajuste solita.
function AjustarStockForm({ target, onClose, onSubmit }) {
  const [stock, setStock] = useState(String(target.stock ?? 0));
  const diferencia = Number(stock) - (target.stock || 0);
  return (
    <Modal title={`Corregir stock: ${target.nombre}`} onClose={onClose}>
      <div className="space-y-3">
        <p className="text-sm text-[#8A8368]">El sistema dice {target.stock}. Escribe la cantidad real (después de contar) y se corrige en Shopify.</p>
        <label className="block">
          <span className="text-xs font-medium text-[#2F4A33]">Stock real</span>
          <input type="number" min="0" value={stock} onChange={(e) => setStock(e.target.value)} autoFocus
            className="w-full mt-1 bg-white border border-[#E4DFCE] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#4B6B4F]/30" />
        </label>
        {diferencia !== 0 && (
          <p className={`text-xs font-medium ${diferencia > 0 ? "text-[#4B6B4F]" : "text-[#A6402F]"}`}>
            {diferencia > 0 ? `Sube ${diferencia}` : `Baja ${Math.abs(diferencia)}`} respecto al stock actual.
          </p>
        )}
        <button onClick={() => onSubmit(stock)} disabled={stock === "" || Number(stock) < 0 || diferencia === 0}
          className="w-full bg-[#4B6B4F] text-white py-2.5 rounded-lg font-semibold text-sm disabled:opacity-40">
          Corregir a {stock || 0}
        </button>
      </div>
    </Modal>
  );
}

// Yeimi pone cuántas unidades pedir de un producto. Pasa a "Pendiente de
// aprobación" para que la Dra. lo apruebe con el resto del pedido, de una vez.
function CantidadForm({ target, onClose, onSubmit }) {
  const sugerida = target.pedido?.cantidad || Math.max(1, 10 - (target.stock || 0));
  const [cantidad, setCantidad] = useState(String(sugerida));
  return (
    <Modal title={`¿Cuánto pedir?: ${target.nombre}`} onClose={onClose}>
      <div className="space-y-3">
        <p className="text-sm text-[#8A8368]">Quedan {target.stock}. Pon cuántas unidades pedir. Después la Dra. lo aprueba junto con todo el pedido.</p>
        <label className="block">
          <span className="text-xs font-medium text-[#2F4A33]">Cantidad a pedir</span>
          <input type="number" min="1" value={cantidad} onChange={(e) => setCantidad(e.target.value)} autoFocus
            className="w-full mt-1 bg-white border border-[#E4DFCE] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#4B6B4F]/30" />
          <span className="text-xs text-[#8A8368]">Sugerido: {Math.max(1, 10 - (target.stock || 0))} (para llegar a ~10). Cámbialo según el mínimo del proveedor.</span>
        </label>
        <button onClick={() => onSubmit({ cantidad })} disabled={!(Number(cantidad) > 0)}
          className="w-full bg-[#C89B3C] text-white py-2.5 rounded-lg font-semibold text-sm disabled:opacity-40">
          Agregar al pedido
        </button>
      </div>
    </Modal>
  );
}

// La persona que ordena anota cuántas unidades pidió al proveedor.
function PedidoForm({ target, onClose, onSubmit }) {
  const [cantidad, setCantidad] = useState(target.pedido?.cantidad ? String(target.pedido.cantidad) : "");
  return (
    <Modal title={`Ya lo pedí: ${target.nombre}`} onClose={onClose}>
      <div className="space-y-3">
        <p className="text-sm text-[#8A8368]">Stock actual: {target.stock}. Anota cuántas unidades ordenaste — todo el equipo verá que ya está pedido.</p>
        <label className="block">
          <span className="text-xs font-medium text-[#2F4A33]">Cantidad pedida</span>
          <input type="number" min="1" value={cantidad} onChange={(e) => setCantidad(e.target.value)} autoFocus
            className="w-full mt-1 bg-white border border-[#E4DFCE] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#4B6B4F]/30" placeholder="Ej: 6" />
        </label>
        <button onClick={() => onSubmit({ cantidad })} disabled={!(Number(cantidad) > 0)}
          className="w-full bg-[#C89B3C] text-white py-2.5 rounded-lg font-medium text-sm disabled:opacity-40">
          Guardar pedido
        </button>
      </div>
    </Modal>
  );
}

// Llegó el pedido: se confirma la cantidad recibida y Shopify la SUMA al stock.
// Nadie tiene que contar el total ni escribirlo — cero errores de dedo.
function RecibirForm({ target, onClose, onSubmit }) {
  const [cantidad, setCantidad] = useState(target.pedido?.cantidad || "");
  const stockNuevo = target.stock + (Number(cantidad) || 0);
  return (
    <Modal title={`Recibir: ${target.nombre}`} onClose={onClose}>
      <div className="space-y-3">
        {target.pedido?.cantidad != null && (
          <p className="text-sm text-[#8A8368]">
            Se pidieron {target.pedido.cantidad} unidades{target.pedido.fecha ? ` el ${formatearFecha(target.pedido.fecha)}` : ""}.
          </p>
        )}
        <label className="block">
          <span className="text-xs font-medium text-[#2F4A33]">Cantidad recibida</span>
          <input type="number" min="1" value={cantidad} onChange={(e) => setCantidad(e.target.value)} autoFocus
            className="w-full mt-1 bg-white border border-[#E4DFCE] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#4B6B4F]/30" />
        </label>
        <div className="bg-[#F7F4EC] rounded-lg p-3 text-sm flex justify-between">
          <span className="text-[#2F4A33]">Stock en Shopify</span>
          <span className="font-serif font-bold text-[#4B6B4F]">{target.stock} → {stockNuevo}</span>
        </div>
        <p className="text-xs text-[#8A8368]">La cantidad se suma sola al stock actual — no hay que contar ni escribir el total.</p>
        <button onClick={() => onSubmit({ cantidad })} disabled={!(Number(cantidad) > 0)}
          className="w-full bg-[#4B6B4F] text-white py-2.5 rounded-lg font-medium text-sm disabled:opacity-40">
          Confirmar recepción
        </button>
      </div>
    </Modal>
  );
}

function ProductForm({ title, initial, onClose, onSubmit }) {
  const [form, setForm] = useState(initial || { nombre: "", tipo: "producto", precio: "", metodoPago: "Efectivo", stock: "", foto: null });
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);
  const esNuevo = !initial;

  async function guardar() {
    if (!form.nombre || form.precio === "") return;
    setGuardando(true);
    setError(null);
    const r = await onSubmit(form);
    setGuardando(false);
    if (r && r.ok === false) {
      setError(r.error || "No se pudo guardar.");
      return;
    }
    onClose();
  }

  function handleFoto(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setForm((f) => ({ ...f, foto: reader.result }));
    reader.readAsDataURL(file);
  }

  return (
    <Modal title={title} onClose={onClose}>
      <div className="space-y-3">
        <label className="block">
          <span className="text-xs font-medium text-[#2F4A33]">Foto</span>
          <div className="mt-1 w-full h-32 rounded-xl border border-dashed border-[#E4DFCE] bg-white flex items-center justify-center overflow-hidden">
            {form.foto ? <img src={form.foto} className="w-full h-full object-cover" /> : (
              <div className="flex flex-col items-center text-[#8A8368]">
                <Camera className="w-6 h-6 mb-1" />
                <span className="text-xs">Toca para subir foto</span>
              </div>
            )}
            <input type="file" accept="image/*" onChange={handleFoto} className="hidden" id="foto-input" />
          </div>
          <label htmlFor="foto-input" className="text-xs text-[#6B4E71] font-medium block mt-1 cursor-pointer">
            {form.foto ? "Cambiar foto" : "Subir foto"}
          </label>
        </label>

        <label className="block">
          <span className="text-xs font-medium text-[#2F4A33]">Nombre</span>
          <input value={form.nombre} onChange={(e) => setForm((f) => ({ ...f, nombre: e.target.value }))}
            className="w-full mt-1 bg-white border border-[#E4DFCE] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#4B6B4F]/30"
            placeholder="Ej: Ghee, Consulta de Ayurveda..." />
        </label>

        <div className="flex gap-2">
          <button onClick={() => setForm((f) => ({ ...f, tipo: "producto" }))}
            className={`flex-1 text-sm py-2 rounded-lg border transition ${form.tipo === "producto" ? "bg-[#4B6B4F] text-white border-[#4B6B4F]" : "border-[#E4DFCE] text-[#2F4A33]"}`}>
            Producto
          </button>
          <button onClick={() => setForm((f) => ({ ...f, tipo: "servicio" }))}
            className={`flex-1 text-sm py-2 rounded-lg border transition ${form.tipo === "servicio" ? "bg-[#6B4E71] text-white border-[#6B4E71]" : "border-[#E4DFCE] text-[#2F4A33]"}`}>
            Servicio
          </button>
        </div>

        <label className="block">
          <span className="text-xs font-medium text-[#2F4A33]">Precio (Q)</span>
          <input type="number" value={form.precio} onChange={(e) => setForm((f) => ({ ...f, precio: e.target.value }))}
            className="w-full mt-1 bg-white border border-[#E4DFCE] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#4B6B4F]/30" placeholder="0" />
        </label>

        {form.tipo === "producto" && (
          <label className="block">
            <span className="text-xs font-medium text-[#2F4A33]">Cantidad en stock</span>
            <input type="number" value={form.stock} onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))}
              className="w-full mt-1 bg-white border border-[#E4DFCE] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#4B6B4F]/30" placeholder="0" />
          </label>
        )}

        <label className="block">
          <span className="text-xs font-medium text-[#2F4A33]">Método de pago habitual</span>
          <div className="flex gap-2 mt-1">
            {metodosPago.map(({ key, icon: Icon }) => (
              <button key={key} onClick={() => setForm((f) => ({ ...f, metodoPago: key }))}
                className={`flex-1 flex flex-col items-center gap-1 text-xs py-2 rounded-lg border transition ${form.metodoPago === key ? "bg-[#4B6B4F] text-white border-[#4B6B4F]" : "border-[#E4DFCE] text-[#2F4A33]"}`}>
                <Icon className="w-4 h-4" />
                {key}
              </button>
            ))}
          </div>
        </label>

        {esNuevo && (
          <p className="text-xs text-[#8A8368]">Se creará en Shopify y aparecerá en todos los aparatos. La foto se agrega después en Shopify.</p>
        )}
        {error && <p className="text-xs text-[#A6402F]">{error}</p>}

        <button onClick={guardar} disabled={!form.nombre || form.precio === "" || guardando}
          className="w-full bg-[#4B6B4F] text-white py-2.5 rounded-lg font-medium text-sm mt-2 disabled:opacity-40">
          {guardando ? "Creando..." : (esNuevo ? "Crear producto" : "Guardar")}
        </button>
      </div>
    </Modal>
  );
}

// Hoja imprimible de códigos QR: uno por producto. Al escanear un QR con la
// cámara del celular, se abre la app directo en "Registrar venta" de ese producto.
function HojaQR({ products, onClose }) {
  const productos = products.filter((p) => p.tipo === "producto" && p.shopifyVariantId);
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  return (
    <div className="qr-overlay fixed inset-0 bg-white z-50 overflow-y-auto">
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          .qr-hoja, .qr-hoja * { visibility: visible !important; }
          .qr-hoja { position: absolute; left: 0; top: 0; width: 100%; }
          .no-print { display: none !important; }
        }
      `}</style>
      <div className="no-print sticky top-0 bg-[#F7F4EC] border-b border-[#E4DFCE] px-5 py-3 flex items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-lg font-bold text-[#2F4A33]">Códigos QR de productos</h2>
          <p className="text-xs text-[#8A8368] max-w-md">Imprime, recorta y pega cada QR en su producto. Al escanearlo con la cámara del celular se abre la venta.</p>
        </div>
        <div className="flex gap-2 shrink-0">
          <button onClick={() => window.print()} className="flex items-center gap-1.5 text-sm font-medium bg-[#4B6B4F] text-white px-3 py-2 rounded-lg hover:bg-[#3A5540] transition">
            <Printer className="w-4 h-4" /> Imprimir
          </button>
          <button onClick={onClose} className="text-sm font-medium border border-[#E4DFCE] text-[#2F4A33] px-3 py-2 rounded-lg">Cerrar</button>
        </div>
      </div>
      <div className="qr-hoja px-5 py-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {productos.map((p) => {
            const numericId = p.shopifyVariantId.split("/").pop();
            const url = `${origin}/?vender=${numericId}`;
            return (
              <div key={p.id} className="border border-[#E4DFCE] rounded-xl p-3 flex flex-col items-center text-center" style={{ breakInside: "avoid" }}>
                <QRCodeSVG value={url} size={128} level="M" />
                <p className="text-xs font-medium text-[#2F4A33] mt-2 leading-snug">{p.nombre}</p>
                <p className="text-xs text-[#8A8368]">Q{p.precio}</p>
              </div>
            );
          })}
        </div>
        {productos.length === 0 && <p className="text-sm text-[#8A8368] text-center py-8">No hay productos con inventario para generar códigos QR.</p>}
      </div>
    </div>
  );
}

// Escáner de códigos QR usando la cámara del celular/iPad, DENTRO de la app.
// Al leer un QR de producto (…?vender=IDVARIANTE) llama a onScan, que abre la
// venta. La librería html5-qrcode se carga solo cuando se abre el escáner.
// Escáner que permite escanear VARIOS productos seguidos para una misma cuenta.
// Cada lectura llama a onScan(texto) que devuelve { ok, msg }; el escáner muestra
// ese mensaje y se re-arma solo (con una pausa corta para no leer dos veces el
// mismo código). Abajo muestra la cuenta que se va armando y un botón "Cobrar".
function ScannerModal({ onScan, cuenta, cliente, onCobrar, onClose }) {
  const [error, setError] = useState(null);
  const [listo, setListo] = useState(false);
  const [flash, setFlash] = useState(null); // { ok, msg }
  const ultimo = useRef({ texto: "", t: 0 });

  useEffect(() => {
    let scanner;
    let cancelado = false;
    import("html5-qrcode")
      .then(({ Html5Qrcode }) => {
        if (cancelado) return;
        scanner = new Html5Qrcode("qr-reader-region", { verbose: false });
        return scanner
          .start(
            { facingMode: "environment" },
            { fps: 10, qrbox: { width: 240, height: 240 } },
            (texto) => {
              const ahora = Date.now();
              // Pausa corta entre lecturas + ignora el mismo código repetido.
              if (ahora - ultimo.current.t < 1600) return;
              if (texto === ultimo.current.texto && ahora - ultimo.current.t < 3500) return;
              ultimo.current = { texto, t: ahora };
              const res = onScan(texto);
              if (res) {
                setFlash(res);
                setTimeout(() => setFlash(null), 1500);
              }
            },
            () => {}
          )
          .then(() => { if (!cancelado) setListo(true); });
      })
      .catch(() => {
        if (!cancelado) setError("No pude abrir la cámara. Revisa que le hayas dado permiso de cámara a la app.");
      });

    return () => {
      cancelado = true;
      // Al cerrar, apagamos la cámara. Si el escáner nunca llegó a encender
      // (permiso denegado), stop() puede lanzar error: lo envolvemos para que
      // nunca tumbe la app.
      if (scanner) {
        try {
          const estado = scanner.getState ? scanner.getState() : 0;
          if (estado === 2) {
            scanner.stop().then(() => { try { scanner.clear(); } catch (e) {} }).catch(() => {});
          } else {
            try { scanner.clear(); } catch (e) {}
          }
        } catch (e) {}
      }
    };
  }, []);

  const items = cuenta.reduce((s, l) => s + (Number(l.cantidad) || 1), 0);
  const total = cuenta.reduce((s, l) => s + (Number(l.precio) || 0) * (Number(l.cantidad) || 1), 0);

  return (
    <div className="fixed inset-0 bg-black z-50 flex flex-col">
      <div className="bg-[#2F4A33] text-white px-5 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <ScanLine className="w-5 h-5" />
          <span className="font-serif text-lg font-bold">Escanear productos</span>
        </div>
        <button onClick={onClose} className="p-1 rounded-full hover:bg-white/10">
          <X className="w-6 h-6" />
        </button>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center p-4 gap-4">
        <div id="qr-reader-region" className="w-full max-w-sm rounded-2xl overflow-hidden bg-black" />
        {!listo && !error && (
          <p className="text-white/80 text-sm text-center">Preparando la cámara…</p>
        )}
        {listo && !error && !flash && (
          <p className="text-white/90 text-sm text-center max-w-xs">
            Apunta al código QR de cada producto. Se van sumando a la cuenta. 📷
          </p>
        )}
        {flash && (
          <p className={`text-sm text-center max-w-xs font-semibold px-4 py-2 rounded-lg ${flash.ok ? "bg-[#4B6B4F] text-white" : "bg-[#A6402F] text-white"}`}>
            {flash.msg}
          </p>
        )}
        {error && (
          <div className="bg-white rounded-xl p-4 max-w-xs text-center">
            <p className="text-sm text-[#A6402F]">{error}</p>
            <button onClick={onClose} className="mt-3 text-sm font-medium text-[#4B6B4F]">Cerrar</button>
          </div>
        )}
      </div>

      {/* Barra de la cuenta que se va armando */}
      {cuenta.length > 0 && (
        <div className="shrink-0 bg-[#2F4A33] px-4 py-3 flex items-center justify-between gap-3">
          <span className="text-white/90 text-sm flex items-center gap-2 min-w-0">
            <ShoppingCart className="w-4 h-4 shrink-0" />
            <span className="truncate">
              {cliente && cliente.trim() ? `${cliente.trim()} · ` : ""}{items} {items === 1 ? "producto" : "productos"} · <span className="font-serif font-bold">Q{total}</span>
            </span>
          </span>
          <button onClick={onCobrar} className="bg-white text-[#2F4A33] font-semibold text-sm px-4 py-2 rounded-lg">
            Cobrar
          </button>
        </div>
      )}
    </div>
  );
}

// Pantalla de COBRO de la cuenta: muestra todos los productos que un cliente
// compró juntos, deja ajustar cantidad y precio, elegir el método de pago,
// escribir el nombre del cliente (opcional) y ver el TOTAL a cobrar.
// Edita una cuenta YA COBRADA: nombre del cliente, cantidades, precios, y
// permite agregar o quitar productos. Al guardar, ajusta el stock en Shopify
// solo por la diferencia y reemplaza el registro de esa cuenta.
function EditarCuentaForm({ cuenta, productos, onClose, onSubmit }) {
  const primera = cuenta[0];
  const [cliente, setCliente] = useState((primera.cliente || primera.vendedor || "").trim());
  const [lineas, setLineas] = useState(
    cuenta.map((v) => ({
      ventaId: v.id, productoId: v.productoId, nombre: v.nombre, cantidad: v.cantidad, precio: v.precio,
      tipo: v.tipo, shopifyVariantId: v.shopifyVariantId, inventoryItemId: v.inventoryItemId,
    }))
  );
  const [busca, setBusca] = useState("");
  const [enviando, setEnviando] = useState(false);

  const yaEnLista = new Set(lineas.map((l) => l.productoId));
  const candidatos = busca.trim()
    ? productos.filter((p) => !yaEnLista.has(p.id) && p.nombre.toLowerCase().includes(busca.toLowerCase())).slice(0, 5)
    : [];

  function cambiar(i, campo, valor) {
    setLineas((prev) => prev.map((l, idx) => (idx === i ? { ...l, [campo]: valor } : l)));
  }
  function quitar(i) {
    setLineas((prev) => prev.filter((_, idx) => idx !== i));
  }
  function agregarProducto(p) {
    setLineas((prev) => [...prev, {
      ventaId: null, productoId: p.id, nombre: p.nombre, cantidad: 1, precio: p.precio,
      tipo: p.tipo, shopifyVariantId: p.shopifyVariantId || null, inventoryItemId: p.inventoryItemId || null,
    }]);
    setBusca("");
  }

  const total = lineas.reduce((s, l) => s + (Number(l.precio) || 0) * (Number(l.cantidad) || 1), 0);
  const puedeGuardar = lineas.length > 0 && !enviando;

  return (
    <Modal title="Editar cuenta" onClose={onClose}>
      <div className="space-y-3">
        <label className="block">
          <span className="text-xs font-medium text-[#2F4A33]">Nombre del cliente</span>
          <input type="text" value={cliente} onChange={(e) => setCliente(e.target.value)}
            className="w-full mt-1 bg-white border border-[#E4DFCE] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#4B6B4F]/30"
            placeholder="¿A nombre de quién es esta cuenta?" />
        </label>

        <div className="space-y-2">
          {lineas.map((l, i) => {
            const subtotal = (Number(l.precio) || 0) * (Number(l.cantidad) || 1);
            return (
              <div key={l.ventaId ?? `nueva-${i}`} className="bg-white border border-[#E4DFCE] rounded-xl p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium text-sm text-[#2F4A33] leading-snug">{l.nombre}</p>
                  <button onClick={() => quitar(i)} className="text-[#A6402F] shrink-0 p-0.5" aria-label="Quitar">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex items-center justify-between gap-3 mt-2">
                  <div className="flex items-center gap-2">
                    <button onClick={() => cambiar(i, "cantidad", Math.max(1, (Number(l.cantidad) || 1) - 1))}
                      className="w-8 h-8 rounded-lg border border-[#E4DFCE] text-[#2F4A33] text-lg leading-none flex items-center justify-center">−</button>
                    <span className="w-6 text-center font-medium text-sm">{l.cantidad}</span>
                    <button onClick={() => cambiar(i, "cantidad", (Number(l.cantidad) || 1) + 1)}
                      className="w-8 h-8 rounded-lg border border-[#E4DFCE] text-[#2F4A33] text-lg leading-none flex items-center justify-center">+</button>
                  </div>
                  <label className="flex items-center gap-1 text-sm">
                    <span className="text-[#8A8368] text-xs">Q</span>
                    <input type="number" min="0" value={l.precio}
                      onChange={(e) => cambiar(i, "precio", e.target.value)}
                      className="w-20 bg-white border border-[#E4DFCE] rounded-lg px-2 py-1.5 text-sm text-right focus:outline-none focus:ring-2 focus:ring-[#4B6B4F]/30" />
                  </label>
                  <span className="font-serif font-bold text-[#4B6B4F] text-sm w-16 text-right">Q{subtotal}</span>
                </div>
              </div>
            );
          })}
          {lineas.length === 0 && (
            <p className="text-sm text-[#8A8368] text-center py-4">Sin productos. Agrega uno abajo.</p>
          )}
        </div>

        <label className="block">
          <span className="text-xs font-medium text-[#2F4A33]">Agregar producto a esta cuenta</span>
          <div className="relative mt-1">
            <Search className="w-4 h-4 text-[#8A8368] absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar producto o servicio..."
              className="w-full bg-white border border-[#E4DFCE] rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#4B6B4F]/30" />
          </div>
          {candidatos.length > 0 && (
            <div className="bg-white rounded-lg border border-[#E4DFCE] divide-y divide-[#E4DFCE] mt-1">
              {candidatos.map((p) => (
                <button key={p.id} onClick={() => agregarProducto(p)}
                  className="w-full text-left flex items-center justify-between gap-2 px-3 py-2 hover:bg-[#F7F4EC] transition">
                  <span className="text-sm text-[#2F4A33]">{p.nombre}</span>
                  <span className="text-xs text-[#8A8368]">Q{p.precio}</span>
                </button>
              ))}
            </div>
          )}
        </label>

        <div className="bg-[#F7F4EC] rounded-lg p-3 flex justify-between items-center">
          <span className="text-[#2F4A33] font-medium">Total</span>
          <span className="font-serif font-bold text-2xl text-[#4B6B4F]">Q{total}</span>
        </div>

        <button onClick={() => { if (!puedeGuardar) return; setEnviando(true); onSubmit({ cliente, lineas }); }} disabled={!puedeGuardar}
          className="w-full bg-[#4B6B4F] text-white py-3 rounded-lg font-semibold text-sm disabled:opacity-50">
          {enviando ? "Guardando..." : "Guardar cambios"}
        </button>
      </div>
    </Modal>
  );
}

function CuentaModal({ cuenta, cliente, onCambiarCliente, fecha, onCambiarFecha, onClose, onQuitar, onCambiar, onCobrar, onAgregarLibre }) {
  const [metodoPago, setMetodoPago] = useState(cuenta[0]?.producto?.metodoPago || "Efectivo");
  const [enviando, setEnviando] = useState(false);
  const [mostrarLibre, setMostrarLibre] = useState(false);
  const [libreNombre, setLibreNombre] = useState("");
  const [librePrecio, setLibrePrecio] = useState("");

  const hoy = fechaLocalHoy();
  const esOtroDia = fecha && fecha !== hoy;

  const total = cuenta.reduce((s, l) => s + (Number(l.precio) || 0) * (Number(l.cantidad) || 1), 0);
  const puedeCobrar = cuenta.length > 0 && !enviando;

  return (
    <Modal title="Cuenta del cliente" onClose={onClose}>
      <div className="space-y-3">
        {/* Nombre del cliente — arriba del todo, para ponerlo desde el principio */}
        <label className="block">
          <span className="text-xs font-medium text-[#2F4A33]">Nombre del cliente (opcional)</span>
          <input type="text" value={cliente} onChange={(e) => onCambiarCliente(e.target.value)} autoFocus
            className="w-full mt-1 bg-white border border-[#E4DFCE] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#4B6B4F]/30"
            placeholder="¿A nombre de quién es esta cuenta?" />
        </label>

        {/* Fecha de la venta — por si es de hace unos días y se registra tarde */}
        <label className="block">
          <span className="text-xs font-medium text-[#2F4A33]">¿Cuándo fue esta venta?</span>
          <input type="date" value={fecha} max={hoy} onChange={(e) => onCambiarFecha(e.target.value)}
            className="w-full mt-1 bg-white border border-[#E4DFCE] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#4B6B4F]/30" />
          {esOtroDia && (
            <span className="text-xs text-[#C89B3C] font-medium">⚠ Se va a registrar como del {formatearFecha(fecha)}, no de hoy.</span>
          )}
        </label>

        {cuenta.length === 0 && (
          <p className="text-sm text-[#8A8368] text-center py-6">La cuenta está vacía. Agrega o escanea productos.</p>
        )}

        {/* Lista de productos de la cuenta */}
        <div className="space-y-2">
          {cuenta.map((l) => {
            const tope = l.producto.tipo === "producto" ? (l.producto.stock ?? 9999) : 9999;
            const subtotal = (Number(l.precio) || 0) * (Number(l.cantidad) || 1);
            return (
              <div key={l.lineId} className="bg-white border border-[#E4DFCE] rounded-xl p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium text-sm text-[#2F4A33] leading-snug">{l.producto.nombre}</p>
                  <button onClick={() => onQuitar(l.lineId)} className="text-[#A6402F] shrink-0 p-0.5" aria-label="Quitar">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex items-center justify-between gap-3 mt-2">
                  {/* Cantidad con − y + */}
                  <div className="flex items-center gap-2">
                    <button onClick={() => onCambiar(l.lineId, "cantidad", Math.max(1, (Number(l.cantidad) || 1) - 1))}
                      className="w-8 h-8 rounded-lg border border-[#E4DFCE] text-[#2F4A33] text-lg leading-none flex items-center justify-center">−</button>
                    <span className="w-6 text-center font-medium text-sm">{l.cantidad}</span>
                    <button onClick={() => onCambiar(l.lineId, "cantidad", Math.min(tope, (Number(l.cantidad) || 1) + 1))}
                      className="w-8 h-8 rounded-lg border border-[#E4DFCE] text-[#2F4A33] text-lg leading-none flex items-center justify-center">+</button>
                  </div>
                  {/* Precio unitario editable */}
                  <label className="flex items-center gap-1 text-sm">
                    <span className="text-[#8A8368] text-xs">Q</span>
                    <input type="number" min="0" value={l.precio}
                      onChange={(e) => onCambiar(l.lineId, "precio", e.target.value)}
                      className="w-20 bg-white border border-[#E4DFCE] rounded-lg px-2 py-1.5 text-sm text-right focus:outline-none focus:ring-2 focus:ring-[#4B6B4F]/30" />
                  </label>
                  <span className="font-serif font-bold text-[#4B6B4F] text-sm w-16 text-right">Q{subtotal}</span>
                </div>
                {l.producto.tipo === "producto" && (
                  <p className="text-xs text-[#8A8368] mt-1">Disponible: {l.producto.stock}</p>
                )}
              </div>
            );
          })}
        </div>

        {/* Cobro libre: algo que no está en la lista de productos. No toca
            Shopify ni el inventario, solo queda en el registro de ventas. */}
        {!mostrarLibre && (
          <button onClick={() => setMostrarLibre(true)}
            className="w-full flex items-center justify-center gap-1.5 text-sm font-medium text-[#6B4E71] border border-dashed border-[#6B4E71]/40 py-2 rounded-lg hover:bg-[#6B4E71]/5 transition">
            <Plus className="w-3.5 h-3.5" /> Cobro libre (algo que no está en la lista)
          </button>
        )}
        {mostrarLibre && (
          <div className="bg-[#F7F4EC] border border-[#E4DFCE] rounded-xl p-3 space-y-2">
            <p className="text-xs font-medium text-[#2F4A33]">Cobro libre</p>
            <input type="text" value={libreNombre} onChange={(e) => setLibreNombre(e.target.value)} autoFocus
              placeholder="¿Qué es? (ej: Consulta especial)"
              className="w-full bg-white border border-[#E4DFCE] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#4B6B4F]/30" />
            <div className="flex gap-2">
              <label className="flex items-center gap-1 flex-1 bg-white border border-[#E4DFCE] rounded-lg px-3 py-2">
                <span className="text-xs text-[#8A8368]">Q</span>
                <input type="number" min="0" value={librePrecio} onChange={(e) => setLibrePrecio(e.target.value)}
                  placeholder="Precio" className="w-full text-sm focus:outline-none" />
              </label>
              <button
                onClick={() => {
                  if (!libreNombre.trim() || !(Number(librePrecio) > 0)) return;
                  onAgregarLibre(libreNombre.trim(), librePrecio);
                  setLibreNombre(""); setLibrePrecio(""); setMostrarLibre(false);
                }}
                disabled={!libreNombre.trim() || !(Number(librePrecio) > 0)}
                className="bg-[#6B4E71] text-white text-sm font-medium px-4 rounded-lg disabled:opacity-40">
                Agregar
              </button>
              <button onClick={() => { setMostrarLibre(false); setLibreNombre(""); setLibrePrecio(""); }}
                className="text-[#8A8368] px-2" aria-label="Cancelar">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Método de pago (uno para toda la cuenta) */}
        <label className="block">
          <span className="text-xs font-medium text-[#2F4A33]">Método de pago</span>
          <div className="flex gap-2 mt-1">
            {metodosPago.map(({ key, icon: Icon }) => (
              <button key={key} onClick={() => setMetodoPago(key)}
                className={`flex-1 flex flex-col items-center gap-1 text-xs py-2 rounded-lg border transition ${metodoPago === key ? "bg-[#4B6B4F] text-white border-[#4B6B4F]" : "border-[#E4DFCE] text-[#2F4A33]"}`}>
                <Icon className="w-4 h-4" />
                {key}
              </button>
            ))}
          </div>
        </label>

        {/* Total a cobrar */}
        <div className="bg-[#F7F4EC] rounded-lg p-3 flex justify-between items-center">
          <span className="text-[#2F4A33] font-medium">Total a cobrar</span>
          <span className="font-serif font-bold text-2xl text-[#4B6B4F]">Q{total}</span>
        </div>

        <button onClick={() => { if (!puedeCobrar) return; setEnviando(true); onCobrar({ metodoPago }); }} disabled={!puedeCobrar}
          className="w-full bg-[#4B6B4F] text-white py-3 rounded-lg font-semibold text-sm disabled:opacity-50">
          {enviando ? "Cobrando..." : `Cobrar Q${total}`}
        </button>
      </div>
    </Modal>
  );
}

import React, { useEffect, useState } from "react";

const LLAVE = "app_codigo";

function leerCodigo() {
  try {
    return localStorage.getItem(LLAVE) || "";
  } catch (err) {
    return "";
  }
}

// Todas las llamadas a /api llevan el código guardado en este aparato.
const fetchOriginal = window.fetch.bind(window);
window.fetch = async (url, opciones = {}) => {
  if (typeof url !== "string" || !url.startsWith("/api/")) return fetchOriginal(url, opciones);
  const headers = { ...opciones.headers, "x-app-codigo": encodeURIComponent(leerCodigo()) };
  const respuesta = await fetchOriginal(url, { ...opciones, headers });
  if (respuesta.status === 401) window.dispatchEvent(new Event("sin-acceso"));
  return respuesta;
};

export default function Acceso({ children }) {
  const [estado, setEstado] = useState("revisando");
  const [codigo, setCodigo] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const pedir = () => setEstado("pedir");
    window.addEventListener("sin-acceso", pedir);
    // Sin conexión dejamos entrar: la app muestra lo que ya está en el aparato.
    fetch("/api/acceso")
      .then((r) => setEstado(r.status === 401 ? "pedir" : "dentro"))
      .catch(() => setEstado("dentro"));
    return () => window.removeEventListener("sin-acceso", pedir);
  }, []);

  async function entrar(e) {
    e.preventDefault();
    setError("");
    try {
      localStorage.setItem(LLAVE, codigo.trim());
    } catch (err) {}
    try {
      const r = await fetch("/api/acceso");
      if (r.status === 401) setError("Ese código no es correcto.");
      else setEstado("dentro");
    } catch (err) {
      setError("No hay conexión. Inténtalo de nuevo.");
    }
  }

  if (estado === "dentro") return children;
  if (estado === "revisando") return null;

  return (
    <div className="min-h-screen bg-[#F7F4EA] flex items-center justify-center p-6">
      <form onSubmit={entrar} className="w-full max-w-xs bg-white border border-[#E4DFCE] rounded-2xl p-6 space-y-3">
        <h1 className="font-serif font-bold text-lg text-[#2F4A33]">Inventario · Clínica</h1>
        <label htmlFor="codigo" className="block text-sm text-[#8A8368]">Escribe el código de acceso</label>
        <input
          id="codigo"
          type="password"
          autoFocus
          value={codigo}
          onChange={(e) => setCodigo(e.target.value)}
          className="w-full border border-[#E4DFCE] rounded-lg px-3 py-2 text-base"
        />
        {error && <p className="text-sm text-[#A6402F]">{error}</p>}
        <button type="submit" disabled={!codigo.trim()} className="w-full bg-[#4B6B4F] text-white rounded-lg py-2 font-medium disabled:opacity-50">
          Entrar
        </button>
      </form>
    </div>
  );
}

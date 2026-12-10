import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Rimai Labs · Portal de clientes",
    short_name: "Rimai Labs",
    description: "Avance, aprobaciones, archivos y pagos de tu proyecto con Rimai Labs.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    lang: "es",
    categories: ["business", "productivity"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Aprobaciones", url: "/portal/approvals" },
      { name: "Archivos", url: "/portal/files" },
      { name: "Diagnóstico gratis", url: "/diagnostico" },
    ],
  };
}

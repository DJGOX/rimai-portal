import type { Metadata } from "next";
import { Diagnosis } from "./diagnosis";

export const metadata: Metadata = {
  title: "Diagnóstico gratis",
  description: "Responde 9 preguntas y descubre qué le falta a tu negocio para que te encuentren en Google, Maps y WhatsApp.",
  robots: { index: true, follow: true },
};

export default function Page() {
  return <Diagnosis />;
}

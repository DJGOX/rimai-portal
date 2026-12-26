import type { Metadata } from "next";
import { DeleteAccount } from "./delete-account";

export const metadata: Metadata = {
  title: "Borrar cuenta",
  description: "Cómo borrar tu cuenta de Rimai Labs y qué datos se eliminan.",
  robots: { index: true, follow: true },
};

export default function Page() {
  return <DeleteAccount />;
}

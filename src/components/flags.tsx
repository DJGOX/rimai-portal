import type { Lang } from "@/lib/types";

const stripes = Array.from({ length: 6 }, (_, k) => <rect key={k} y={((2 * k + 1) * 20) / 13} width="30" height={20 / 13} fill="#fff" />);
const stars = Array.from({ length: 5 }, (_, y) =>
  Array.from({ length: 5 - (y % 2) }, (_, x) => <circle key={`${y}-${x}`} cx={1.4 + x * 2.2 + (y % 2) * 1.1} cy={1.3 + y * 1.9} r=".45" fill="#fff" />),
);

const FLAGS: Record<Lang, React.ReactNode> = {
  es: (
    <>
      <rect width="30" height="20" fill="#AA151B" />
      <rect y="5" width="30" height="10" fill="#F1BF00" />
    </>
  ),
  en: (
    <>
      <rect width="30" height="20" fill="#B22234" />
      {stripes}
      <rect width="12" height={(7 * 20) / 13} fill="#3C3B6E" />
      {stars}
    </>
  ),
  pt: (
    <>
      <rect width="30" height="20" fill="#009C3B" />
      <path d="M15 2.2 27.6 10 15 17.8 2.4 10z" fill="#FFDF00" />
      <circle cx="15" cy="10" r="5" fill="#002776" />
      <path d="M10.2 8.9c3.3-.6 6.9.1 9.7 2" stroke="#fff" strokeWidth=".9" fill="none" />
    </>
  ),
};

export const FLAG_EMOJI: Record<Lang, string> = { es: "🇪🇸", en: "🇺🇸", pt: "🇧🇷" };
export const LANG_NAMES: Record<Lang, string> = { es: "Español", en: "English", pt: "Português" };

export function Flag({ lang, className }: { lang: Lang; className?: string }) {
  return (
    <svg viewBox="0 0 30 20" aria-hidden="true" className={className} style={{ borderRadius: 4, boxShadow: "0 0 0 1px rgba(11,18,32,.12)" }}>
      {FLAGS[lang]}
    </svg>
  );
}

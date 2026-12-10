/* eslint-disable @next/next/no-img-element */
import { cx } from "./ui";

export function Logo({ dark = false, className }: { dark?: boolean; className?: string }) {
  return <img src={dark ? "/brand/logo-dark.svg" : "/brand/logo-light.svg"} alt="Rimai Labs" width={160} height={29} className={cx("h-7 w-auto", className)} />;
}

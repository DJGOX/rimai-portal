"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/data";
import { money, uid } from "@/lib/domain";
import { LOCALES, useI18n } from "@/lib/i18n";
import type { CatalogItem } from "@/lib/types";
import { IconPlus, IconTrash } from "../icons";
import { useToast } from "../toast";
import { Badge, Button, Card, cx, Empty, Field, Input, Spinner, Textarea } from "../ui";

type Draft = Omit<CatalogItem, "updatedAt">;

function ItemForm({ draft, onSave, onCancel }: { draft: Draft; onSave: (d: Draft) => Promise<void>; onCancel: () => void }) {
  const { t } = useI18n();
  const [d, setD] = useState(draft);
  const [price, setPrice] = useState(draft.priceCents === null ? "" : (draft.priceCents / 100).toFixed(2));
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const n = parseFloat(price.replace(",", "."));
    await onSave({ ...d, priceCents: price.trim() === "" || isNaN(n) ? null : Math.round(n * 100) });
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <Field label={t.catalog.name}>
        <Input required maxLength={120} value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} />
      </Field>
      <Field label={t.catalog.category} hint={t.common.optional}>
        <Input maxLength={60} value={d.category} onChange={(e) => setD({ ...d, category: e.target.value })} />
      </Field>
      <div className="sm:col-span-2">
        <Field label={t.catalog.description} hint={t.common.optional}>
          <Textarea maxLength={500} value={d.description} onChange={(e) => setD({ ...d, description: e.target.value })} className="min-h-20" />
        </Field>
      </div>
      <Field label={t.catalog.price} hint={t.common.optional}>
        <Input inputMode="decimal" value={price} placeholder="0.00" onChange={(e) => setPrice(e.target.value.replace(/[^\d.,]/g, ""))} />
      </Field>
      <label className="flex items-center gap-3 self-end pb-3">
        <input type="checkbox" className="size-5 accent-teal" checked={d.available} onChange={(e) => setD({ ...d, available: e.target.checked })} />
        <span className="font-medium">{t.catalog.available}</span>
      </label>
      <div className="flex gap-2 sm:col-span-2">
        <Button disabled={busy}>{busy ? t.common.saving : t.common.save}</Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          {t.common.cancel}
        </Button>
      </div>
    </form>
  );
}

export function CatalogEditor({ clientId }: { clientId: string }) {
  const { t, lang, fmtDate } = useI18n();
  const toast = useToast();
  const [items, setItems] = useState<CatalogItem[] | null>(null);
  const [editing, setEditing] = useState<Draft | null>(null);

  const load = useCallback(async () => setItems(await api.listCatalog(clientId)), [clientId]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch
    load();
  }, [load]);

  async function save(d: Draft) {
    try {
      await api.saveCatalogItem(d);
      toast(t.common.saved);
      setEditing(null);
      load();
    } catch {
      toast(t.common.error, "error");
    }
  }

  async function toggle(i: CatalogItem) {
    await api.saveCatalogItem({ ...i, available: !i.available });
    load();
  }

  async function remove(i: CatalogItem) {
    if (!confirm(t.catalog.confirmDelete)) return;
    await api.deleteCatalogItem(i.id);
    load();
  }

  if (!items) return <Spinner label={t.common.loading} />;

  const groups = items.reduce<Record<string, CatalogItem[]>>((acc, i) => {
    (acc[i.category || "—"] ??= []).push(i);
    return acc;
  }, {});
  const blank: Draft = { id: uid(), clientId, name: "", description: "", category: "", priceCents: null, available: true };

  return (
    <div className="grid gap-6">
      {editing && !items.some((i) => i.id === editing.id) ? (
        <Card>
          <ItemForm draft={editing} onSave={save} onCancel={() => setEditing(null)} />
        </Card>
      ) : (
        <Button onClick={() => setEditing(blank)} className="justify-self-start">
          <IconPlus className="size-5" /> {t.catalog.add}
        </Button>
      )}

      {!items.length && !editing && <Empty>{t.catalog.empty}</Empty>}

      {Object.entries(groups).map(([cat, list]) => (
        <section key={cat}>
          <h2 className="mb-3 text-sm font-semibold tracking-wide text-mute uppercase">{cat}</h2>
          <ul className="grid gap-3 xl:grid-cols-2">
            {list.map((i) => (
              <li key={i.id}>
                <Card className={cx("transition", !i.available && "opacity-70")}>
                  {editing?.id === i.id ? (
                    <ItemForm draft={editing} onSave={save} onCancel={() => setEditing(null)} />
                  ) : (
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                      <button className="min-w-0 flex-1 text-left" onClick={() => setEditing(i)}>
                        <p className="font-semibold">{i.name}</p>
                        {i.description && <p className="truncate text-sm text-mute">{i.description}</p>}
                        <p className="mt-1 text-xs text-mute">
                          {t.catalog.updated} {fmtDate(i.updatedAt)}
                        </p>
                      </button>
                      <div className="flex items-center justify-between gap-3 sm:justify-end">
                        <span className="text-lg font-semibold">{i.priceCents === null ? t.catalog.noPrice : money(i.priceCents, LOCALES[lang])}</span>
                        <button onClick={() => toggle(i)} aria-pressed={i.available}>
                          <Badge tone={i.available ? "teal" : "rose"}>{i.available ? t.catalog.available : t.catalog.soldOut}</Badge>
                        </button>
                        <button onClick={() => remove(i)} aria-label={t.common.delete} className="text-mute hover:text-rose">
                          <IconTrash className="size-5" />
                        </button>
                      </div>
                    </div>
                  )}
                </Card>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

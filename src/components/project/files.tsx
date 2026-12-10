"use client";

/* eslint-disable @next/next/no-img-element */
import { useRef, useState } from "react";
import { api, isDemo } from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import type { FileKind, ProjectFile, Role } from "@/lib/types";
import { IconFile, IconTrash, IconUpload } from "../icons";
import { useToast } from "../toast";
import { Badge, Button, Card, cx, Empty, Field, Input, Select } from "../ui";

const MAX = 25 * 1024 * 1024;
const KINDS: FileKind[] = ["photo", "logo", "document", "other"];

function sizeOf(b: number) {
  return b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`;
}

export function FileManager({ projectId, files, by, onChange }: { projectId: string; files: ProjectFile[]; by: Role; onChange: () => void }) {
  const { t, fmtDate } = useI18n();
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<File[]>([]);
  const [kind, setKind] = useState<FileKind>("photo");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);

  function pick(list: FileList | null) {
    const arr = Array.from(list ?? []);
    if (arr.some((f) => f.size > MAX)) toast(t.files.tooBig, "error");
    setPicked(arr.filter((f) => f.size <= MAX));
  }

  async function send() {
    setBusy(true);
    try {
      for (const f of picked) await api.uploadFile(projectId, f, kind, note.trim(), by);
      toast(t.files.uploaded);
      setPicked([]);
      setNote("");
      if (input.current) input.current.value = "";
      onChange();
    } catch {
      toast(t.common.error, "error");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!confirm(t.common.delete + "?")) return;
    await api.deleteFile(id);
    onChange();
  }

  return (
    <div className="grid gap-6">
      <Card>
        <button
          type="button"
          onClick={() => input.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            pick(e.dataTransfer.files);
          }}
          className={cx(
            "flex w-full flex-col items-center gap-3 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition",
            drag ? "border-teal bg-mint/10" : "border-line hover:border-teal/50 hover:bg-paper",
          )}
        >
          <span className="grid size-14 place-items-center rounded-full bg-mint/15 text-teal">
            <IconUpload className="size-7" />
          </span>
          <span className="font-medium">{t.files.drop}</span>
          <span className="text-xs text-mute">JPG, PNG, HEIC, PDF · 25 MB</span>
        </button>
        <input ref={input} type="file" multiple className="sr-only" accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.zip,.txt" onChange={(e) => pick(e.target.files)} />

        {!!picked.length && (
          <div className="mt-5 grid gap-4">
            <ul className="flex flex-wrap gap-2">
              {picked.map((f) => (
                <li key={f.name + f.size}>
                  <Badge>
                    {f.name} · {sizeOf(f.size)}
                  </Badge>
                </li>
              ))}
            </ul>
            <div className="grid gap-4 sm:grid-cols-[180px_1fr]">
              <Field label={t.files.kind}>
                <Select value={kind} onChange={(e) => setKind(e.target.value as FileKind)}>
                  {KINDS.map((k) => (
                    <option key={k} value={k}>
                      {t.files.kinds[k]}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={t.files.note} hint={t.common.optional}>
                <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder={t.files.notePlaceholder} />
              </Field>
            </div>
            <Button onClick={send} disabled={busy} className="sm:self-start">
              <IconUpload className="size-5" /> {busy ? t.files.uploading : `${t.files.upload} (${picked.length})`}
            </Button>
          </div>
        )}
        {isDemo && <p className="mt-4 text-xs text-mute">{t.files.demoLimit}</p>}
      </Card>

      {files.length ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4 2xl:grid-cols-6">
          {files.map((f) => {
            const isImg = f.url && (f.kind === "photo" || f.kind === "logo" || /\.(jpe?g|png|webp|gif|heic)$/i.test(f.name));
            const canDelete = by === "admin" || f.uploadedBy === "client";
            return (
              <li key={f.id} className="group overflow-hidden rounded-2xl border border-line bg-white shadow-[var(--shadow-card)]">
                <a href={f.url || undefined} target="_blank" rel="noopener" className="block aspect-square bg-paper">
                  {isImg ? (
                    <img src={f.url} alt={f.name} loading="lazy" className="size-full object-cover transition duration-500 group-hover:scale-[1.03]" />
                  ) : (
                    <span className="grid size-full place-items-center text-mute">
                      <IconFile className="size-10" />
                    </span>
                  )}
                </a>
                <div className="p-3">
                  <p className="truncate text-sm font-medium" title={f.name}>
                    {f.name}
                  </p>
                  {f.note && <p className="mt-0.5 line-clamp-2 text-xs text-mute">{f.note}</p>}
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="truncate text-xs text-mute">
                      {f.uploadedBy === "admin" ? t.files.fromUs : by === "client" ? t.files.fromYou : t.files.fromClient} · {fmtDate(f.createdAt)}
                    </span>
                    {canDelete && (
                      <button onClick={() => remove(f.id)} aria-label={t.common.delete} className="text-mute hover:text-rose">
                        <IconTrash className="size-4" />
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty>{t.files.empty}</Empty>
      )}
    </div>
  );
}

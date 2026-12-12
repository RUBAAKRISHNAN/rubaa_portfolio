"use client";

import { ArrowDown, ArrowUp, Eye, EyeOff, Loader2, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { deleteCollectionItem, moveItem, saveCollectionItem, setCollectionVisibility } from "@/app/admin/actions";
import { useFeedback, useResultToast } from "@/components/admin/feedback";
import { SelectField, TagsField, TextField, Toggle } from "@/components/admin/fields";
import { TechGlyph } from "@/components/icons";
import { COLLECTIONS, type CollectionKey, type FieldDef } from "@/lib/admin/collections";
import { cn } from "@/lib/utils";

type Row = Record<string, unknown> & { id: string; is_visible: boolean; sort_order: number };

export function CollectionManager({ collection, items }: { collection: CollectionKey; items: Row[] }) {
  const def = COLLECTIONS[collection];
  const router = useRouter();
  const { confirm } = useFeedback();
  const showResult = useResultToast();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [editing, setEditing] = useState<{ id: string | null; values: Record<string, unknown> } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [, start] = useTransition();

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (def.filter && filter !== "all" && item[def.filter.field] !== filter) return false;
      if (!q) return true;
      return def.fields.some((f) => String(item[f.name] ?? "").toLowerCase().includes(q));
    });
  }, [items, query, filter, def]);

  const run = (id: string, fn: () => Promise<{ ok: boolean; message?: string; error?: string }>, quiet = false) => {
    setBusyId(id);
    start(async () => {
      const res = await fn();
      if (!quiet || !res.ok) showResult(res);
      setBusyId(null);
      router.refresh();
    });
  };

  const canReorder = !query && (filter === "all" || collection === "skills");

  return (
    <>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search size={16} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-fg-subtle" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Search ${def.title.toLowerCase()}…`} className="input pl-10" aria-label={`Search ${def.title}`} />
        </div>
        {def.filter && (
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className="input sm:w-48" aria-label={`Filter by ${def.filter.label}`}>
            <option value="all">All {def.filter.label.toLowerCase()}s</option>
            {def.filter.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        )}
        <button type="button" className="btn btn-primary btn-sm h-11" onClick={() => setEditing({ id: null, values: { ...def.defaults, ...(def.filter && filter !== "all" ? { [def.filter.field]: filter } : {}) } })}>
          <Plus size={16} /> Add {def.singular}
        </button>
      </div>

      <div className="panel overflow-hidden">
        {visible.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-sm text-fg-muted">{items.length === 0 ? `No ${def.title.toLowerCase()} yet.` : "Nothing matches your search."}</p>
            {items.length === 0 && (
              <button type="button" className="btn btn-ghost btn-sm mt-4" onClick={() => setEditing({ id: null, values: { ...def.defaults } })}>
                <Plus size={15} /> Add the first one
              </button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-white/[0.06]">
            {visible.map((item, i) => {
              const busy = busyId === item.id;
              return (
                <li key={item.id} className={cn("flex items-center gap-3 px-4 py-3 sm:px-5", !item.is_visible && "opacity-60")}>
                  {collection === "skills" && <TechGlyph name={String(item.name)} icon={String(item.icon ?? "")} size={20} colored className="shrink-0 text-white/80" />}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-white">{String(item[def.primary] || item.platform || "Untitled")}</p>
                    <p className="truncate text-xs text-fg-subtle">{def.secondary(item)}</p>
                  </div>
                  {!item.is_visible && <span className="chip hidden text-[0.65rem] sm:inline-flex">Hidden</span>}
                  <div className="flex shrink-0 items-center gap-1">
                    {busy && <Loader2 size={15} className="mr-1 animate-spin text-fg-muted" />}
                    {canReorder && (
                      <>
                        <IconButton label="Move up" disabled={i === 0 || busy} onClick={() => run(item.id, () => moveItem(collection, item.id, "up"), true)}>
                          <ArrowUp size={15} />
                        </IconButton>
                        <IconButton label="Move down" disabled={i === visible.length - 1 || busy} onClick={() => run(item.id, () => moveItem(collection, item.id, "down"), true)}>
                          <ArrowDown size={15} />
                        </IconButton>
                      </>
                    )}
                    <IconButton
                      label={item.is_visible ? "Hide from site" : "Show on site"}
                      disabled={busy}
                      onClick={() => run(item.id, () => setCollectionVisibility(collection, item.id, !item.is_visible))}
                    >
                      {item.is_visible ? <Eye size={15} /> : <EyeOff size={15} />}
                    </IconButton>
                    <IconButton label="Edit" onClick={() => setEditing({ id: item.id, values: { ...item } })}>
                      <Pencil size={15} />
                    </IconButton>
                    <IconButton
                      label="Delete"
                      danger
                      disabled={busy}
                      onClick={async () => {
                        const name = String(item[def.primary] || "this item");
                        if (await confirm({ title: `Delete ${def.singular}?`, body: `"${name}" will be permanently removed from your portfolio.`, confirmLabel: "Delete", destructive: true })) {
                          run(item.id, () => deleteCollectionItem(collection, item.id));
                        }
                      }}
                    >
                      <Trash2 size={15} />
                    </IconButton>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {!canReorder && items.length > 1 && <p className="mt-3 text-xs text-fg-subtle">Clear search and filters to reorder.</p>}

      {editing && (
        <EditorDialog
          title={`${editing.id ? "Edit" : "Add"} ${def.singular}`}
          fields={def.fields}
          initial={editing.values}
          onClose={() => setEditing(null)}
          onSave={async (values) => {
            const res = await saveCollectionItem(collection, editing.id, values);
            if (showResult(res)) {
              setEditing(null);
              router.refresh();
              return {};
            }
            return res.ok ? {} : res.fieldErrors ?? {};
          }}
        />
      )}
    </>
  );
}

export function IconButton({
  label,
  onClick,
  children,
  disabled,
  danger,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className={cn(
        "grid h-8 w-8 place-items-center rounded-lg text-fg-muted transition-colors hover:bg-white/[0.07] hover:text-white disabled:pointer-events-none disabled:opacity-30",
        danger && "hover:bg-red-500/15 hover:text-red-300",
      )}
    >
      {children}
    </button>
  );
}

function EditorDialog({
  title,
  fields,
  initial,
  onClose,
  onSave,
}: {
  title: string;
  fields: FieldDef[];
  initial: Record<string, unknown>;
  onClose: () => void;
  onSave: (values: Record<string, unknown>) => Promise<Record<string, string>>;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [values, setValues] = useState<Record<string, unknown>>(() => Object.fromEntries(fields.map((f) => [f.name, initial[f.name] ?? (f.type === "tags" ? [] : f.type === "checkbox" ? true : "")])));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  const set = (name: string, v: unknown) => setValues((prev) => ({ ...prev, [name]: v }));

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      className="m-auto max-h-[90dvh] w-[min(94vw,640px)] overflow-hidden rounded-2xl border border-white/10 bg-[#120e0b] p-0 text-fg shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm"
      aria-labelledby="editor-title"
    >
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setSaving(true);
          setErrors(await onSave(values));
          setSaving(false);
        }}
        className="flex max-h-[90dvh] flex-col"
      >
        <header className="flex items-center justify-between border-b border-white/[0.06] px-6 py-4">
          <h2 id="editor-title" className="font-display text-lg font-semibold text-white">
            {title}
          </h2>
          <button type="button" onClick={() => ref.current?.close()} className="grid h-8 w-8 place-items-center rounded-lg text-fg-muted hover:bg-white/[0.07] hover:text-white" aria-label="Close">
            <X size={16} />
          </button>
        </header>
        <div className="grid flex-1 gap-5 overflow-y-auto px-6 py-6 sm:grid-cols-2">
          {fields.map((f) => {
            const common = { label: f.label, error: errors[f.name], className: f.full ? "sm:col-span-2" : undefined };
            if (f.type === "checkbox") {
              return <Toggle key={f.name} label={f.label} checked={Boolean(values[f.name])} onChange={(v) => set(f.name, v)} className="sm:col-span-2" />;
            }
            if (f.type === "select") {
              return <SelectField key={f.name} {...common} value={String(values[f.name] ?? "")} onChange={(v) => set(f.name, v)} options={f.options ?? []} />;
            }
            if (f.type === "tags") {
              return <TagsField key={f.name} {...common} help={f.help} value={(values[f.name] as string[]) ?? []} onChange={(v) => set(f.name, v)} />;
            }
            return (
              <div key={f.name} className={common.className}>
                <TextField
                  label={f.label}
                  error={errors[f.name]}
                  help={f.help}
                  required={f.required}
                  placeholder={f.placeholder}
                  type={f.type === "url" ? "url" : "text"}
                  multiline={f.type === "textarea"}
                  value={String(values[f.name] ?? "")}
                  onChange={(v) => set(f.name, v)}
                  list={f.datalist ? `${f.name}-options` : undefined}
                />
                {f.datalist && (
                  <datalist id={`${f.name}-options`}>
                    {f.datalist.map((o) => (
                      <option key={o} value={o} />
                    ))}
                  </datalist>
                )}
              </div>
            );
          })}
          {errors._form && <p className="field-error sm:col-span-2">{errors._form}</p>}
        </div>
        <footer className="flex justify-end gap-2 border-t border-white/[0.06] px-6 py-4">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => ref.current?.close()}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
            {saving && <Loader2 size={15} className="animate-spin" />}
            {saving ? "Saving…" : "Save"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}

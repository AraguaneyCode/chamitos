import { ImagePlus, Loader2, X } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { presignUpload } from "@/server/fns/admin-uploads";
import type { ImageRef } from "@/shared/content";
import { occurrenceIds } from "./ids";
import { resizeImage } from "./image";
import { SortableList } from "./SortableList";

export type UploadedImage = ImageRef & { alt?: string };
type Folder = "products" | "categories" | "content" | "instagram";

/** Resize in the browser, ask the server for a presigned URL, PUT the file straight to storage. */
export async function uploadImage(file: File, folder: Folder): Promise<ImageRef> {
  const { blob, type } = await resizeImage(file);
  const { key, uploadUrl, publicUrl } = await presignUpload({
    data: { folder, contentType: type, size: blob.size },
  });
  const res = await fetch(uploadUrl, {
    method: "PUT",
    body: blob,
    headers: { "content-type": type },
  });
  if (!res.ok) throw new Error(`upload failed: ${res.status}`);
  return { url: publicUrl, key };
}

/** Multi-image picker with drag-to-reorder and optional alt text. First image = cover. */
export function ImageUploader({
  folder,
  value,
  max = 1,
  withAlt = false,
  onChange,
}: {
  folder: Folder;
  value: UploadedImage[];
  max?: number;
  withAlt?: boolean;
  onChange: (next: UploadedImage[]) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0);

  async function addFiles(files: FileList | File[]) {
    const room = Math.max(0, max - value.length);
    const list = [...files].filter((f) => f.type.startsWith("image/")).slice(0, room);
    if (!list.length) return;
    setBusy(list.length);
    const added: UploadedImage[] = [];
    for (const f of list) {
      try {
        added.push(await uploadImage(f, folder));
      } catch {
        toast.error(`No se pudo subir ${f.name}`);
      } finally {
        setBusy((n) => n - 1);
      }
    }
    if (added.length) onChange(max === 1 ? added.slice(0, 1) : [...value, ...added]);
  }

  const thumb = (img: UploadedImage, i: number) => (
    <div className="flex items-center gap-3 py-2 pr-3">
      <img src={img.url} alt="" className="h-14 w-14 shrink-0 rounded-lg object-cover" />
      {withAlt ? (
        <input
          aria-label={`Descripción de la foto ${i + 1}`}
          placeholder="Descripción (opcional)"
          value={img.alt ?? ""}
          onChange={(e) =>
            onChange(value.map((v, j) => (j === i ? { ...v, alt: e.target.value } : v)))
          }
          className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-a-secondary"
        />
      ) : (
        <span className="flex-1 truncate text-[13px] text-a-secondary">
          {i === 0 && max > 1 ? "Portada" : ""}
        </span>
      )}
      <button
        type="button"
        aria-label="Quitar foto"
        onClick={() => onChange(value.filter((_, j) => j !== i))}
        className="grid h-11 w-11 place-items-center rounded-full text-a-secondary hover:bg-a-fill"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );

  return (
    <div
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        void addFiles(e.dataTransfer.files);
      }}
    >
      {value.length > 0 &&
        (max > 1 ? (
          <div className="divide-y divide-a-separator">
            <SortableList
              items={value.map((img, i) => ({
                img,
                id: occurrenceIds(value.map((v) => v.url))[i]!,
              }))}
              getId={(x) => x.id}
              onReorder={(next) => onChange(next.map((x) => x.img))}
              renderItem={(x, i) => thumb(x.img, i)}
            />
          </div>
        ) : (
          <div className="pl-4">{thumb(value[0]!, 0)}</div>
        ))}
      {(value.length < max || max === 1) && (
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy > 0}
          className="flex min-h-11 w-full items-center gap-2 px-4 py-2.5 text-[15px] text-a-accent-text disabled:opacity-60"
        >
          {busy > 0 ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <ImagePlus className="h-4 w-4" />
          )}
          {busy > 0
            ? "Subiendo…"
            : value.length && max === 1
              ? "Cambiar foto"
              : max > 1
                ? "Agregar fotos"
                : "Elegir foto"}
        </button>
      )}
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple={max > 1}
        hidden
        onChange={(e) => {
          if (e.target.files) void addFiles(e.target.files);
          e.target.value = "";
        }}
      />
    </div>
  );
}

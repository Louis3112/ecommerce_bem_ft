import { useState, type ChangeEvent, type FormEvent } from "react";
import { imageUrl } from "../../../lib/api/images";
import { cn } from "../../../lib/utils";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { LABEL, PANEL, SectionTitle } from "./shared";
import { swapItems, type DraftPhoto } from "./draft";

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const ALLOWED_PHOTO_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

export function DraftPhotosSection({
  photos,
  onChange,
  onDeleteExisting,
  disabled,
}: {
  photos: readonly DraftPhoto[];
  onChange: (next: DraftPhoto[]) => void;
  onDeleteExisting?: (id: string) => void;
  disabled?: boolean;
}) {
  const [showUrlForm, setShowUrlForm] = useState(false);
  const [urlText, setUrlText] = useState("");
  const [urlAlt, setUrlAlt] = useState("");
  const [photoError, setPhotoError] = useState<string | null>(null);

  const onFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (selected.length === 0) return;

    const staged: DraftPhoto[] = [];
    for (const file of selected) {
      if (!ALLOWED_PHOTO_TYPES.has(file.type)) {
        setPhotoError("Pakai foto format JPG, PNG, WebP, atau AVIF aja ya");
        return;
      }
      if (file.size > MAX_PHOTO_BYTES) {
        setPhotoError(
          `Ukuran ${file.name} lebih dari 5 MB, pilih foto yang lebih kecil ya`,
        );
        return;
      }
      staged.push({
        kind: "file",
        clientId: crypto.randomUUID(),
        file,
        previewUrl: URL.createObjectURL(file),
        alt: "",
      });
    }

    setPhotoError(null);
    onChange([...photos, ...staged]);
  };

  const addUrl = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const url = urlText.trim();
    if (url === "") {
      setPhotoError("Isi URL gambar dulu ya");
      return;
    }
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      setPhotoError("URL-nya kelihatan kurang tepat, coba cek lagi ya");
      return;
    }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      setPhotoError("URL harus diawali http:// atau https://");
      return;
    }

    setPhotoError(null);
    onChange([
      ...photos,
      {
        kind: "url",
        clientId: crypto.randomUUID(),
        url,
        alt: urlAlt.trim(),
      },
    ]);
    setShowUrlForm(false);
    setUrlText("");
    setUrlAlt("");
  };

  const updateAlt = (clientId: string, alt: string) => {
    onChange(
      photos.map((photo) =>
        photo.clientId === clientId ? { ...photo, alt } : photo,
      ),
    );
  };

  const removePhoto = (photo: DraftPhoto) => {
    if (photo.kind === "file") {
      URL.revokeObjectURL(photo.previewUrl);
    } else if (photo.kind === "existing") {
      onDeleteExisting?.(photo.id);
    }
    onChange(photos.filter((item) => item.clientId !== photo.clientId));
  };

  return (
    <div className={PANEL}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionTitle>Foto ({photos.length})</SectionTitle>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={disabled}
            onClick={() => {
              setShowUrlForm((value) => !value);
              setPhotoError(null);
            }}
            className="rounded-none text-xs font-bold tracking-widest uppercase"
          >
            {showUrlForm ? "Tutup URL" : "Tambah via URL"}
          </Button>
          <label
            className={cn(
              "cursor-pointer bg-volt px-4 py-2 text-xs font-bold tracking-widest text-volt-foreground uppercase transition-transform hover:-translate-y-0.5",
              disabled && "pointer-events-none opacity-60",
            )}
          >
            Pilih foto
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/avif"
              className="hidden"
              disabled={disabled}
              onChange={onFiles}
            />
          </label>
        </div>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        Format JPG, PNG, WebP, atau AVIF maks 5 MB, atur urutan pakai ↑ ↓, dan
        foto baru diunggah saat klik Simpan
      </p>

      {photoError && <p className="mt-2 text-sm text-danger">{photoError}</p>}

      {showUrlForm && (
        <form
          onSubmit={addUrl}
          className="mt-3 border border-dashed border-border p-4"
        >
          <p className="text-[11px] font-bold tracking-[0.2em] text-muted-foreground uppercase">
            Tambah foto dari URL ke draft
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
            <div>
              <label className={LABEL} htmlFor="draft-img-url">
                URL gambar
              </label>
              <Input
                id="draft-img-url"
                className="rounded-none"
                value={urlText}
                onChange={(event) => setUrlText(event.target.value)}
                placeholder="https://cdn.example.com/foto.webp"
              />
            </div>
            <div>
              <label className={LABEL} htmlFor="draft-img-alt">
                Teks alternatif (opsional)
              </label>
              <Input
                id="draft-img-alt"
                className="rounded-none"
                value={urlAlt}
                onChange={(event) => setUrlAlt(event.target.value)}
                placeholder="Hoodie, tampak depan"
              />
            </div>
            <div className="flex items-end">
              <Button
                type="submit"
                size="sm"
                className="rounded-none bg-volt font-bold tracking-widest text-volt-foreground uppercase hover:bg-volt/90"
              >
                Tambahkan
              </Button>
            </div>
          </div>
        </form>
      )}

      {photos.length === 0 ? (
        <p className="mt-3 border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          Belum ada foto untuk produk ini
        </p>
      ) : (
        <ul className="mt-3 flex flex-col gap-2">
          {photos.map((photo, index) => {
            const src =
              photo.kind === "file" ? photo.previewUrl : imageUrl(photo.url);

            return (
              <li
                key={photo.clientId}
                className="grid grid-cols-[56px_auto_1fr_auto] items-center gap-3 border border-border bg-background px-3 py-2.5 sm:grid-cols-[64px_104px_1fr_auto]"
              >
                <div className="h-14 w-14 border border-border sm:h-16 sm:w-16">
                  {src ? (
                    <img
                      src={src}
                      alt=""
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[10px] text-muted-foreground">
                      Rusak
                    </div>
                  )}
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-[11px] font-bold tracking-[0.15em] text-muted-foreground uppercase">
                    Urutan {index + 1}/{photos.length}
                  </span>
                  {photo.kind !== "existing" && (
                    <Badge
                      variant="outline"
                      className="w-fit rounded-none border-volt text-[10px] font-bold tracking-[0.15em] text-volt uppercase"
                    >
                      Baru
                    </Badge>
                  )}
                </div>
                <Input
                  aria-label={`Teks alternatif foto ${index + 1}`}
                  className="h-8 min-w-0 flex-1 rounded-none"
                  disabled={disabled}
                  value={photo.alt}
                  onChange={(event) =>
                    updateAlt(photo.clientId, event.target.value)
                  }
                  placeholder="Teks alternatif (alt)"
                />
                <span className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onChange(swapItems(photos, index, -1))}
                    disabled={index === 0 || disabled}
                    aria-label="Naikkan posisi foto"
                    className="border border-border px-2.5 py-1.5 text-xs leading-none font-bold text-muted-foreground transition-colors hover:border-volt hover:text-volt disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => onChange(swapItems(photos, index, 1))}
                    disabled={index === photos.length - 1 || disabled}
                    aria-label="Turunkan posisi foto"
                    className="border border-border px-2.5 py-1.5 text-xs leading-none font-bold text-muted-foreground transition-colors hover:border-volt hover:text-volt disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    ↓
                  </button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={disabled}
                    onClick={() => removePhoto(photo)}
                    className="rounded-none text-xs font-bold tracking-widest text-danger uppercase"
                  >
                    Hapus
                  </Button>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

import { useMemo, useState, type FormEvent } from "react";
import { Button } from "../../ui/button";
import { confirmAction } from "../../ui/confirm";
import { Input } from "../../ui/input";
import { QueryState } from "../../ui/QueryState";
import { useToasts } from "../../ui/Toasts";
import {
  useAdminCategories,
  useCreateCategory,
  useDeleteCategory,
  useUpdateCategory,
} from "../../../lib/api/hooks";
import { friendlyError } from "../../../lib/errors";
import {
  BTN_OUTLINE,
  BTN_VOLT,
  LABEL,
  parseIntText,
  type Category,
} from "./shared";

const CATEGORY_GONE = "Kategori ini sudah tidak ada, coba muat ulang daftarnya";

function categoryRowError(err: unknown): string {
  return friendlyError(err, { 404: CATEGORY_GONE });
}

function CategoryRow({ category }: { category: Category }) {
  const { push } = useToasts();
  const updateMut = useUpdateCategory(category.id);
  const deleteMut = useDeleteCategory(category.id);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(category.name);
  const [sortText, setSortText] = useState(String(category.sortOrder));

  const remove = async () => {
    const ok = await confirmAction({
      title: `Hapus kategori ${category.name}?`,
      message: "Tindakan ini tidak bisa dibatalkan",
      confirmLabel: "Ya, hapus kategori",
    });
    if (!ok) {
      return;
    }
    deleteMut.mutate(undefined, {
      onSuccess: () =>
        push({
          kind: "success",
          message: `Kategori ${category.name} dihapus`,
        }),
      onError: (err) => push({ kind: "error", message: categoryRowError(err) }),
    });
  };

  const dirty =
    name !== category.name || sortText !== String(category.sortOrder);

  const cancel = () => {
    setName(category.name);
    setSortText(String(category.sortOrder));
    setEditing(false);
  };

  const save = () => {
    const cleanName = name.trim();
    if (cleanName.length === 0) {
      push({ kind: "error", message: "Nama kategori tidak boleh kosong" });
      return;
    }
    const sortOrder = parseIntText(sortText);
    if (sortOrder === null) {
      push({ kind: "error", message: "Urutan harus angka 0 atau lebih" });
      return;
    }
    updateMut.mutate(
      { name: cleanName, sortOrder },
      {
        onSuccess: () => {
          setEditing(false);
          push({
            kind: "success",
            message: `Kategori ${cleanName} diperbarui`,
          });
        },
        onError: (err) =>
          push({ kind: "error", message: categoryRowError(err) }),
      },
    );
  };

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 border border-border bg-background px-4 py-3">
      <div className="min-w-0 flex-1">
        {editing ? (
          <div className="grid gap-3 sm:grid-cols-[1fr_140px]">
            <div>
              <label className={LABEL} htmlFor={`kategori-nama-${category.id}`}>
                Nama kategori
              </label>
              <Input
                id={`kategori-nama-${category.id}`}
                className="rounded-none"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </div>
            <div>
              <label
                className={LABEL}
                htmlFor={`kategori-urutan-${category.id}`}
              >
                Urutan
              </label>
              <Input
                id={`kategori-urutan-${category.id}`}
                className="rounded-none"
                inputMode="numeric"
                value={sortText}
                onChange={(event) => setSortText(event.target.value)}
              />
            </div>
          </div>
        ) : (
          <>
            <p className="truncate text-sm font-bold">{category.name}</p>
            <p className="mt-0.5 font-mono text-xs text-muted-foreground">
              /{category.slug}
            </p>
          </>
        )}
      </div>
      {!editing && (
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="whitespace-nowrap">Urutan {category.sortOrder}</span>
          <span className="whitespace-nowrap">
            {category.productCount} produk
          </span>
        </div>
      )}
      <div className="flex gap-2">
        {editing ? (
          <>
            <Button
              type="button"
              size="sm"
              disabled={updateMut.isPending || !dirty}
              onClick={save}
              className={BTN_VOLT}
            >
              {updateMut.isPending ? "Menyimpan…" : "Simpan"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={cancel}
              className={BTN_OUTLINE}
            >
              Batal
            </Button>
          </>
        ) : (
          <>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setEditing(true)}
              className={BTN_OUTLINE}
            >
              Ubah
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={remove}
              disabled={deleteMut.isPending}
              className={`${BTN_OUTLINE} text-danger hover:text-danger`}
            >
              {deleteMut.isPending ? "Menghapus…" : "Hapus"}
            </Button>
          </>
        )}
      </div>
    </li>
  );
}

export function CategorySection({ isAdmin }: { isAdmin: boolean }) {
  const { push } = useToasts();
  const { data, isLoading, isError, error, refetch } =
    useAdminCategories(isAdmin);
  const createMut = useCreateCategory();
  const [name, setName] = useState("");
  const [sortText, setSortText] = useState("0");
  const [formError, setFormError] = useState<string | null>(null);

  const categories = useMemo(
    () => [...(data ?? [])].sort((a, b) => a.sortOrder - b.sortOrder),
    [data],
  );

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanName = name.trim();
    if (cleanName.length === 0) {
      setFormError("Isi nama kategori dulu ya");
      return;
    }
    const sortOrder = parseIntText(sortText);
    if (sortOrder === null) {
      setFormError("Urutan harus angka 0 atau lebih");
      return;
    }
    setFormError(null);
    createMut.mutate(
      { name: cleanName, sortOrder },
      {
        onSuccess: () => {
          setName("");
          setSortText("0");
          push({
            kind: "success",
            message: `Kategori ${cleanName} tersimpan`,
          });
        },
        onError: (err) => push({ kind: "error", message: friendlyError(err) }),
      },
    );
  };

  return (
    <div>
      <form
        onSubmit={submit}
        className="grid gap-4 border border-border bg-background p-4 sm:grid-cols-[1fr_140px_auto] sm:items-end"
      >
        <div>
          <label className={LABEL} htmlFor="kategori-baru-nama">
            Nama kategori baru
          </label>
          <Input
            id="kategori-baru-nama"
            className="rounded-none"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Aksesoris"
          />
        </div>
        <div>
          <label className={LABEL} htmlFor="kategori-baru-urutan">
            Urutan
          </label>
          <Input
            id="kategori-baru-urutan"
            className="rounded-none"
            inputMode="numeric"
            value={sortText}
            onChange={(event) => setSortText(event.target.value)}
            placeholder="0"
          />
        </div>
        <Button
          type="submit"
          disabled={createMut.isPending}
          className={BTN_VOLT}
        >
          {createMut.isPending ? "Menyimpan…" : "Tambah"}
        </Button>
      </form>
      {formError && <p className="mt-2 text-sm text-danger">{formError}</p>}

      <QueryState
        isLoading={isLoading}
        isError={isError}
        error={error}
        isEmpty={categories.length === 0}
        onRetry={() => void refetch()}
        emptyMessage="Belum ada kategori"
        skeleton="list"
      >
        <ul className="mt-4 flex flex-col gap-2">
          {categories.map((category) => (
            <CategoryRow key={category.id} category={category} />
          ))}
        </ul>
      </QueryState>
    </div>
  );
}

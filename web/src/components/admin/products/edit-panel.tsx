import { useAdminProduct } from "../../../lib/api/hooks";
import { useIsAdmin } from "../../../lib/auth/guard";
import { QueryState } from "../../ui/QueryState";
import { ProductEditor } from "./product-editor";

export function EditPanel({ productId }: { productId: string }) {
  const isAdmin = useIsAdmin();
  const { data, isLoading, isError, error, refetch } = useAdminProduct(
    productId,
    isAdmin,
  );

  return (
    <QueryState
      isLoading={isLoading}
      isError={isError}
      error={error}
      isEmpty={!data}
      onRetry={() => void refetch()}
      emptyMessage="Produk tidak ditemukan."
      skeleton="form"
    >
      {data ? <ProductEditor key={data.id} detail={data} /> : null}
    </QueryState>
  );
}

import { useRouter } from "@tanstack/react-router";
import { PageContainer } from "../../components/ui/PageContainer";
import { QueryState } from "../../components/ui/QueryState";

export function GuestSessionError({ error }: { error: unknown }) {
  const router = useRouter();

  return (
    <PageContainer>
      <QueryState
        isLoading={false}
        isError
        error={error}
        isEmpty={false}
        emptyMessage=""
        onRetry={() => void router.invalidate()}
      >
        {null}
      </QueryState>
    </PageContainer>
  );
}

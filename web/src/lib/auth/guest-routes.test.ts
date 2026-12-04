import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Route as LoginRoute } from "../../routes/login";
import { Route as RegisterRoute } from "../../routes/register";
import { useSession } from "../session/store";

const initialSession = useSession.getInitialState();
const stored = { accessToken: null, refreshToken: "stored", restored: false };
const renewed = {
  accessToken: "renewed-access",
  refreshToken: "renewed-refresh",
};
const redirectHome = { options: { to: "/", replace: true } };
const fetchMock = vi.fn<typeof fetch>();

function refreshSuccess() {
  return Response.json({ data: { tokens: renewed } });
}

function expectRefreshRequests(count: number) {
  expect(fetchMock).toHaveBeenCalledTimes(count);
  for (const [url, init] of fetchMock.mock.calls) {
    expect(url).toEqual(expect.stringMatching(/\/auth\/refresh$/));
    expect(init?.method).toBe("POST");
  }
}

beforeEach(() => {
  useSession.setState(stored);
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  useSession.setState(initialSession, true);
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

describe.each([
  ["/login", LoginRoute],
  ["/register", RegisterRoute],
] as const)("%s", (_path, route) => {
  async function runGuard() {
    const beforeLoad = route.options.beforeLoad;
    expect(beforeLoad).toBeDefined();
    if (beforeLoad) {
      return Reflect.apply(beforeLoad, undefined, []);
    }
  }

  it("redirects a warm session without refreshing", async () => {
    const warm = { ...stored, accessToken: "warm-access", restored: true };
    useSession.setState(warm);

    await expect(runGuard()).rejects.toMatchObject(redirectHome);
    expectRefreshRequests(0);
    expect(useSession.getState()).toMatchObject(warm);
  });

  it("waits for refresh before deciding on a cold entry", async () => {
    let release = (_response: Response) => {};
    fetchMock.mockReturnValueOnce(
      new Promise((resolve) => {
        release = resolve;
      }),
    );
    const result = runGuard();
    const redirected = expect(result).rejects.toMatchObject(redirectHome);
    const pending = Symbol("pending");

    const outcome = await Promise.race([
      result.catch((error: unknown) => error),
      new Promise((resolve) => setTimeout(() => resolve(pending), 0)),
    ]);
    release(refreshSuccess());
    await redirected;

    expect(outcome).toBe(pending);
    expect(useSession.getState()).toMatchObject(renewed);
    expectRefreshRequests(1);
  });

  it("allows a guest with no session", async () => {
    useSession.setState({ refreshToken: null });

    await expect(runGuard()).resolves.toBeUndefined();
    expectRefreshRequests(0);
  });

  it("allows a guest after refresh rejects the session", async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 401 }));

    await expect(runGuard()).resolves.toBeUndefined();
    expect(useSession.getState()).toMatchObject({
      accessToken: null,
      refreshToken: null,
      restored: true,
    });
    expectRefreshRequests(1);
  });

  it.each([
    ["503", "success"],
    ["503", "401"],
    ["offline", "success"],
    ["offline", "401"],
  ])("keeps the session after %s and retries with %s", async (first, retry) => {
    if (first === "offline") {
      fetchMock.mockRejectedValueOnce(new TypeError("Offline"));
    } else {
      fetchMock.mockResolvedValueOnce(new Response(null, { status: 503 }));
    }

    await expect(runGuard()).rejects.toMatchObject({ kind: "transient" });
    expect(useSession.getState()).toMatchObject({ ...stored, restored: true });

    if (retry === "success") {
      fetchMock.mockResolvedValueOnce(refreshSuccess());
      await expect(runGuard()).rejects.toMatchObject(redirectHome);
      expect(useSession.getState()).toMatchObject(renewed);
    } else {
      fetchMock.mockResolvedValueOnce(new Response(null, { status: 401 }));
      await expect(runGuard()).resolves.toBeUndefined();
      expect(useSession.getState()).toMatchObject({
        accessToken: null,
        refreshToken: null,
        restored: true,
      });
    }
    expectRefreshRequests(2);
  });
});

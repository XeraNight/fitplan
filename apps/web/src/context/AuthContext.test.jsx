import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { request } from "../api/client.js";
import { getToken, setToken } from "../api/tokenStorage.js";
import { AuthProvider, useAuth } from "./AuthContext.jsx";

const alex = { id: "google-123", name: "Alex" };
const answer = (status, body) => new Response(body && JSON.stringify(body), { status });

function Screen() {
  const { user, logout } = useAuth();
  return user ? (
    <button type="button" onClick={logout}>
      Sign out {user.name}
    </button>
  ) : (
    <p>signed out</p>
  );
}

// what the app sent: "POST /api/auth/logout Bearer t1"
const sent = () =>
  fetch.mock.calls.map(([url, { method, headers }]) => `${method} ${url} ${headers.authorization}`);

describe("Signing out (manual test D-3)", () => {
  beforeEach(async () => {
    localStorage.clear();
    setToken("t1");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(answer(200, { user: alex })));
    render(
      <AuthProvider>
        <Screen />
      </AuthProvider>,
    );
    await screen.findByRole("button", { name: "Sign out Alex" });
    fetch.mockClear();
  });

  it("ends the token on the server and forgets it", async () => {
    fetch.mockResolvedValue(answer(204));
    await userEvent.click(screen.getByRole("button"));
    expect(sent()).toEqual(["POST /api/auth/logout Bearer t1"]);
    expect(screen.getByText("signed out")).toBeInTheDocument();
    expect(getToken()).toBeNull();
  });

  it("works without a connection too", async () => {
    fetch.mockRejectedValue(new TypeError("offline"));
    await userEvent.click(screen.getByRole("button"));
    expect(screen.getByText("signed out")).toBeInTheDocument();
    expect(getToken()).toBeNull();
  });

  it("a token refused by the server is only forgotten, no second request", async () => {
    fetch.mockResolvedValue(answer(401, { error: { code: "TOKEN_REVOKED" } }));
    await expect(request("GET", "/routines")).rejects.toMatchObject({ code: "TOKEN_REVOKED" });
    await waitFor(() => expect(screen.getByText("signed out")).toBeInTheDocument());
    expect(sent()).toEqual(["GET /api/routines Bearer t1"]);
    expect(getToken()).toBeNull();
  });
});

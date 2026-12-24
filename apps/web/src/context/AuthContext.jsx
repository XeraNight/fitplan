import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import * as authApi from "../api/authApi.js";
import { setOnUnauthorized } from "../api/client.js";
import { clearToken, getToken, setToken } from "../api/tokenStorage.js";

// The only global state: who is signed in.
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!getToken());

  const forget = useCallback(() => {
    clearToken();
    setUser(null);
  }, []);

  // Sign out: the request leaves with the token, then the browser forgets it at once.
  // Nobody waits for the answer, so signing out works also without a connection.
  const logout = useCallback(() => {
    authApi.logout().catch(() => {});
    forget();
  }, [forget]);

  const login = useCallback(async (credential) => {
    const { token, user: signedIn } = await authApi.loginWithGoogle(credential);
    setToken(token);
    setUser(signedIn);
  }, []);

  useEffect(() => {
    setOnUnauthorized(forget); // the server refused the token, there is nothing to end
    if (!getToken()) return;
    // restore the user from a token saved by an earlier visit
    authApi
      .getMe()
      .then(({ user: restored }) => setUser(restored))
      .catch(forget)
      .finally(() => setReady(true));
  }, [forget]);

  const value = useMemo(() => ({ user, ready, login, logout }), [user, ready, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}

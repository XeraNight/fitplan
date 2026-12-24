import { request } from "./client.js";

export const loginWithGoogle = (credential) => request("POST", "/auth/google", { credential });
export const getMe = () => request("GET", "/auth/me");
// ends the token on the server, so a copy of it stops working too
export const logout = () => request("POST", "/auth/logout");
// starts the gateway and the services in parallel before the first real request
export const wakeUpServices = () => request("GET", "/health/services");

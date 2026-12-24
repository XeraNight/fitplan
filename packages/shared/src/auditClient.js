import { waitUntil } from "@vercel/functions";

// An audit service that does not answer must not keep the calling function running.
const TIMEOUT_MS = 15_000;

// Fire-and-forget audit events (Technical Design §6.4): the user never waits for the audit log
// and never gets an error because of it. Without a url (tests) send() does nothing.
export function createAuditClient({ url, key, service }) {
  return {
    send(eventType, { userId, entityType, entityId, payload = {} }) {
      if (!url) return;
      const sending = fetch(`${url}/events`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-internal-key": key, "x-user-id": userId },
        body: JSON.stringify({ eventType, service, entityType, entityId, payload }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      })
        .then((res) => {
          if (!res.ok) throw new Error(`audit service answered ${res.status}`);
        })
        .catch((err) => console.error(`audit event ${eventType} not sent:`, err.message));
      // Vercel may pause a function as soon as it has answered; waitUntil keeps it running until
      // the event is sent. Outside Vercel it does nothing.
      waitUntil(sending);
    },
  };
}

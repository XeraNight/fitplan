import * as sessionAbl from "../abl/sessionAbl.js";
import * as historyAbl from "../abl/historyAbl.js";

// HTTP in, status code out. req.userId comes from the gateway (internalAuth).

export async function start(req, res) {
  res.status(201).json(await sessionAbl.start(req.userId, req.body?.routineId));
}

export async function getActive(req, res) {
  const session = await sessionAbl.getActive(req.userId);
  if (!session) return res.status(204).end();
  res.json(session);
}

export async function logSet(req, res) {
  res.status(201).json(await sessionAbl.logSet(req.userId, req.params.id, req.body));
}

export async function finish(req, res) {
  res.json(await sessionAbl.finish(req.userId, req.params.id));
}

export async function discard(req, res) {
  res.json(await sessionAbl.discard(req.userId, req.params.id));
}

export async function list(req, res) {
  res.json(await historyAbl.list(req.userId, { page: req.query.page, limit: req.query.limit }));
}

export async function detail(req, res) {
  res.json(await historyAbl.detail(req.userId, req.params.id));
}

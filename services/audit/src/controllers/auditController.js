import * as auditAbl from "../abl/auditAbl.js";

export async function record(req, res) {
  res.status(201).json(await auditAbl.record(req.userId, req.body));
}

export async function listMine(req, res) {
  res.json(await auditAbl.listMine(req.userId, req.query));
}

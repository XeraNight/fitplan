import * as prAbl from "../abl/prAbl.js";

export async function listPRs(req, res) {
  res.json(await prAbl.listPRs(req.userId));
}

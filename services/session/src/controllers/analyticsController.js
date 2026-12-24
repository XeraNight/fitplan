import * as analyticsAbl from "../abl/analyticsAbl.js";

export async function exerciseProgress(req, res) {
  res.json(await analyticsAbl.exerciseProgress(req.userId, req.params.exerciseId, req.query));
}

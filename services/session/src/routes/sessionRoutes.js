import { Router } from "express";
import * as sessionController from "../controllers/sessionController.js";

const router = Router();
router.post("/sessions", sessionController.start);
router.get("/sessions/active", sessionController.getActive); // before /sessions/:id
router.post("/sessions/:id/sets", sessionController.logSet);
router.post("/sessions/:id/finish", sessionController.finish);
router.post("/sessions/:id/discard", sessionController.discard);
router.get("/sessions", sessionController.list);
router.get("/sessions/:id", sessionController.detail);

export default router;

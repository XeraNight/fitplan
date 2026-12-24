import { Router } from "express";
import * as auditController from "../controllers/auditController.js";

const router = Router();
router.post("/events", auditController.record); // only from our services: the gateway does not route it
router.get("/audit", auditController.listMine); // via the gateway: GET /api/audit

export default router;

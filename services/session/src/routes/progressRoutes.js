import { Router } from "express";
import * as progressController from "../controllers/progressController.js";

const router = Router();
router.get("/progress/prs", progressController.listPRs);

export default router;

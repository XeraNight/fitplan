import { Router } from "express";
import * as analyticsController from "../controllers/analyticsController.js";

const router = Router();
router.get("/analytics/exercises/:exerciseId", analyticsController.exerciseProgress);

export default router;

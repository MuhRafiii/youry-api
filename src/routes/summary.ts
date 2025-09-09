import express from "express";
import { generateVideoSummary } from "../controllers/summary";

const router = express.Router();

router.post("/:channelId", generateVideoSummary);

export default router;

import express from "express";
import { addChannel, deleteChannel, getChannelsByUser } from "../controllers/channels";
import { authenticate } from "../middleware/auth";

const router = express.Router();

router.get("/", authenticate, getChannelsByUser);
router.post("/add", authenticate, addChannel);
router.delete("/delete/:channelId", authenticate, deleteChannel)

export default router;

import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import express from "express";
import { corsMiddleware } from "./middleware/cors";
import authRoute from "./routes/auth";
import channelRoute from "./routes/channels";
import summaryRoute from "./routes/summary";

dotenv.config();

const app = express();

app.use(cookieParser());
app.use(express.json());
app.use(corsMiddleware);

app.use("/auth", authRoute);
app.use("/channels", channelRoute);
app.use("/summary", summaryRoute);

app.listen(process.env.PORT, () => {
  console.log("Server is running on port " + process.env.PORT);
});

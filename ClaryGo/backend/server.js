import "dotenv/config";
import express from "express";
import cors from "cors";
import routes from "./routes/aiRoutes.js";

const app = express();
app.use(cors());
app.use(express.json({ limit: "100kb" }));
app.use("/api", routes);
app.get("/", (req, res) => res.send("CLARY GO Backend Running"));

const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`Server running on port ${port}`));

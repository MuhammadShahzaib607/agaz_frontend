import express from "express"
import dotenv from "dotenv"
import cors from "cors"
import { sendRes } from "./utils/responseHanlder.js"
import authRoutes from "./routes/authRoutes.js"
import propertyRoutes from "./routes/propertyRoutes.js"
import webRoutes from "./web/webRoutes.js"
import connectDB from "./utils/connectDB.js"
import dns from "node:dns"
import Fruit from "./models/Fruit.js"

if (process.env.NODE_ENV !== 'production') {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
}

dotenv.config()
const app = express()

app.use(cors())
app.use(express.json())

// Database routes wait for the connection. GET / and /health-check do not.
app.use(["/api", "/check-db"], async (req, res, next) => {
    try {
        await connectDB()
    } catch (error) {
        console.error("Database connection failed:", error.name, error.message)
        return res.status(503).json({ success: false, message: "Service temporarily unavailable" })
    }
    next()
})

app.use("/api/auth", authRoutes);
app.use("/api/property", propertyRoutes)
app.use("/api/web", webRoutes)

app.get("/", (req, res)=> {
    sendRes(res, 200, true, "API hit successfully")
});

app.get("/health-check", (req, res)=> {
    sendRes(res, 200, true, "ok")
})

app.get("/check-db", async (req, res)=> {
   try {
    const fruits = await Fruit.find()

    res.status(200).json({
      success: true,
      count: fruits.length,
      fruits,
    })
  } catch (error) {
    res.status(500).json({
      success: false,

      error: error.message,
    })
  }
});

if (process.env.NODE_ENV !== 'production') {
    const port = process.env.PORT || 5000;
    app.listen(port, () => {
        console.log(`Server is running on port ${port}`);
    });
};

export default app;
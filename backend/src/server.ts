import "dotenv/config";
import app from "./app";
import { ConnectDb } from "./config/db";

const port = process.env.PORT || 8000;

async function startServer() {
  try {
    await ConnectDb();
    console.log("Connected to MongoDB");

    app.listen(port, () => {
      console.log(`Server is running at ${port}`);
    });
  } catch (err) {
    console.error("Failed to start server:", err);
    process.exit(1);
  }
}

startServer();





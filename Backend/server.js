// server.js (ESM)
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

const app = express();

// --- Middleware
app.use(cors({ origin: "http://localhost:3000" }));
app.use(express.json());

// --- DB Connection
mongoose
  .connect("mongodb://127.0.0.1:27017/truckApp")
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => console.error("Mongo error:", err));

// --- Schemas & Models
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    phonenumber: { type: String, required: true },
    email: { type: String, unique: true, required: true, index: true },
    password: { type: String, required: true },
    role: { type: String, enum: ["customer", "driver"], required: true },
    vehicle_number: { type: String },
    vehicle_type: { type: String },
  },
  { timestamps: true }
);

const User = mongoose.model("User", userSchema);

// --- Helpers
const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-change-me";

// --- Routes

// Health check
app.get("/health", (_req, res) => res.json({ ok: true }));

// Register CUSTOMER
app.post("/api/register", async (req, res) => {
  try {
    const { name, phonenumber, email, password, role } = req.body;

    if (!name || !phonenumber || !email || !password || !role) {
      return res.status(400).json({ error: "All fields are required" });
    }
    if (role !== "customer") {
      return res.status(400).json({ error: "Invalid role for this endpoint" });
    }

    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ error: "Email already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);
    await User.create({ name, phonenumber, email, password: hashedPassword, role: "customer" });

    res.json({ message: "User registered successfully!" });
  } catch (err) {
    if (err?.code === 11000) return res.status(400).json({ error: "Email already exists" });
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// Register DRIVER
app.post("/api/Driver", async (req, res) => {
  try {
    const { name, phonenumber, email, password, vehicle_number, vehicle_type } = req.body;

    if (!name || !phonenumber || !email || !password || !vehicle_number || !vehicle_type) {
      return res.status(400).json({ error: "All fields are required" });
    }

    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ error: "Email already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);
    await User.create({
      name,
      phonenumber,
      email,
      password: hashedPassword,
      role: "driver", // ✅ lowercase to match schema enum
      vehicle_number,
      vehicle_type,
    });

    res.json({ message: "Driver registered successfully" });
  } catch (err) {
    if (err?.code === 11000) return res.status(400).json({ error: "Email already exists" });
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// List CUSTOMERS
app.get("/api/customers", async (_req, res) => {
  try {
    const customers = await User.find({ role: "customer" }).select("-password");
    res.json(customers);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// List DRIVERS
app.get("/api/Drivers", async (_req, res) => {
  try {
    const drivers = await User.find({ role: "driver" }).select("-password");
    res.json(drivers);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// Login
app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: "Email and password required" });

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ error: "User not found" });

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(400).json({ error: "Invalid credentials" });

    const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: "1h" });
    res.json({ token, role: user.role });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// --- Start server
app.listen(5000, () => console.log("🚀 Server running on http://localhost:5000"));

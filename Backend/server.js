// server.js
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import axios from "axios";


dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ limit: "10mb", extended: true }));

// --- Middleware
app.use(cors({ origin: "http://localhost:3000" }));
app.use(express.json());

// --- DB Connection
mongoose
  .connect("mongodb://127.0.0.1:27017/truckApp")
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => console.error("Mongo error:", err));

// --- Models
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

// 🔹 Booking Schema
const BookingSchema = new mongoose.Schema({
  customerName: String,
  customerPhone: String,
  pickup: String,
  drop: String,
  pickupCoords: {
    lat: Number,
    lng: Number,
  },
  dropCoords: {
    lat: Number,
    lng: Number,
  },
  distance_km: Number,
  estimated_cost: Number,
  duration_min: Number,
  status: { type: String, default: "pending" },

  // driver & tracking fields
  driverName: String,
  driverPhone: String,
  driverVehicle: String,
  currentCoords: {
    lat: Number,
    lng: Number,
  },
  route_polyline: Array,
});

// ----- IMPORTANT: create model -----
// Add this line so Booking is defined for all routes below
const Booking = mongoose.model("Booking", BookingSchema);

// ----- GET single booking (for CustomerRide page) -----
// (Move this after the `Booking` model so Booking is defined)
app.get("/api/bookings/:id", async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ error: "Booking not found" });
    res.json(booking);
  } catch (err) {
    console.error("❌ Get booking error:", err.message);
    res.status(500).json({ error: "Failed to fetch booking" });
  }
});

// Accept booking (store driver details & update status)
app.post("/api/bookings/:id/accept", async (req, res) => {
  try {
    // Accept driver info from frontend (driverName, driverPhone, driverVehicle)
    const { driverName, driverPhone, driverVehicle } = req.body || {};

    // Build the update object
    const update = {
      status: "Accepted",
    };
    if (driverName) update.driverName = driverName;
    if (driverPhone) update.driverPhone = driverPhone;
    if (driverVehicle) update.driverVehicle = driverVehicle;

    // Optionally set currentCoords to pickup coords if present
    const bookingBefore = await Booking.findById(req.params.id);
    if (!bookingBefore) return res.status(404).json({ error: "Booking not found" });
    if (!bookingBefore.currentCoords && bookingBefore.pickupCoords) {
      update.currentCoords = {
        lat: bookingBefore.pickupCoords.lat,
        lng: bookingBefore.pickupCoords.lng,
      };
    }

    const updated = await Booking.findByIdAndUpdate(req.params.id, update, { new: true });
    res.json(updated);
  } catch (err) {
    console.error("❌ Accept booking error:", err.message);
    res.status(500).json({ error: "Failed to accept booking" });
  }
});

// Example route: driver accepts booking
app.post("/api/booking/accept", async (req, res) => {
  const { bookingId, driverName, driverPhone, driverVehicle } = req.body;

  try {
    const updatedBooking = await Booking.findByIdAndUpdate(
      bookingId,
      {
        status: "accepted",
        driverName,
        driverPhone,
        driverVehicle,     
      },
      { new: true }
    );

    res.json(updatedBooking);
  } catch (err) {
    console.error("Error updating booking:", err);
    res.status(500).json({ message: "Error updating booking" });
  }
});







// --- Helpers
const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-change-me";

// --- Routes

// Health check
app.get("/health", (_req, res) => res.json({ ok: true }));



const ORS_API_KEY = process.env.ORS_API_KEY || "eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6ImZmYjg5M2FlNGUyMTQwZTVhZDViNWU4NzBjMzUzYjc4IiwiaCI6Im11cm11cjY0In0";

// ---- Booking endpoint ----
app.post("/api/book", async (req, res) => {
  try {
    const { pickup, drop } = req.body;
    if (!pickup || !drop) {
      return res.status(400).json({ error: "Pickup and drop are required" });
    }

    const ORS_API_KEY ="eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6ImZmYjg5M2FlNGUyMTQwZTVhZDViNWU4NzBjMzUzYjc4IiwiaCI6Im11cm11cjY0In0=";
    if (!ORS_API_KEY) {
      return res.status(500).json({ error: "ORS_API_KEY missing in backend .env" });
    }

    // 1️⃣ Get coordinates for pickup
    const pickupRes = await axios.get(
      "https://api.openrouteservice.org/geocode/search",
      {
        params: { api_key: ORS_API_KEY, text: pickup },
      }
    );
    if (!pickupRes.data.features.length)
      return res.status(400).json({ error: "Pickup not found" });
    const pickupCoords = pickupRes.data.features[0].geometry.coordinates;

    // 2️⃣ Get coordinates for drop
    const dropRes = await axios.get(
      "https://api.openrouteservice.org/geocode/search",
      {
        params: { api_key: ORS_API_KEY, text: drop },
      }
    );
    if (!dropRes.data.features.length)
      return res.status(400).json({ error: "Drop not found" });
    const dropCoords = dropRes.data.features[0].geometry.coordinates;

    // 3️⃣ Get route (directions)
    const routeRes = await axios.post(
      "https://api.openrouteservice.org/v2/directions/driving-car/geojson",
      { coordinates: [pickupCoords, dropCoords] },
      {
        headers: {
          Authorization: ORS_API_KEY,
          "Content-Type": "application/json",
        },
      }
    );
` `
    const routeData = routeRes.data.features[0];
    const distMeters = routeData.properties.segments[0].distance;
    const distKm = (distMeters / 1000).toFixed(2);
    const durationMin = Math.round(
      routeData.properties.segments[0].duration / 60
    );
    const estCost = (distKm * 5).toFixed(2);

   const booking = {
  pickup,
  drop,
  date: new Date().toISOString().split("T")[0], // e.g. "2025-09-18"
  distance_km: distKm,
  duration_min: durationMin,
  estimated_cost: estCost,
  route_polyline: routeData.geometry.coordinates,
  timestamp: new Date().toISOString(),
};

    res.json(booking);
  } catch (err) {
    console.error("Booking error:", err.response?.data || err.message);
    res.status(500).json({
      error: err.response?.data?.error || err.response?.data || err.message,
    });
  }
});


// ---- Booking endpoint ----
app.post("/api/book", async (req, res) => {
  try {
    const { pickup, drop } = req.body;
    if (!pickup || !drop) {
      return res.status(400).json({ error: "Pickup and drop are required" });
    }

    const ORS_API_KEY = process.env.ORS_API_KEY || "eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6ImZmYjg5M2FlNGUyMTQwZTVhZDViNWU4NzBjMzUzYjc4IiwiaCI6Im11cm11cjY0In0";
    if (!ORS_API_KEY) {
      return res.status(500).json({ error: "ORS_API_KEY missing in backend" });
    }

    // 1️⃣ Get coordinates for pickup
    const pickupRes = await axios.get(
      "https://api.openrouteservice.org/geocode/search",
      { params: { api_key: ORS_API_KEY, text: pickup } }
    );
    if (!pickupRes.data.features.length)
      return res.status(400).json({ error: "Pickup not found" });
    const pickupCoords = pickupRes.data.features[0].geometry.coordinates;

    // 2️⃣ Get coordinates for drop
    const dropRes = await axios.get(
      "https://api.openrouteservice.org/geocode/search",
      { params: { api_key: ORS_API_KEY, text: drop } }
    );
    if (!dropRes.data.features.length)
      return res.status(400).json({ error: "Drop not found" });
    const dropCoords = dropRes.data.features[0].geometry.coordinates;

    // 3️⃣ Get route
    const routeRes = await axios.post(
      "https://api.openrouteservice.org/v2/directions/driving-car/geojson",
      { coordinates: [pickupCoords, dropCoords] },
      { headers: { Authorization: ORS_API_KEY, "Content-Type": "application/json" } }
    );

    const routeData = routeRes.data.features[0];
    const distMeters = routeData.properties.segments[0].distance;
    const distKm = (distMeters / 1000).toFixed(2);
    const durationMin = Math.round(routeData.properties.segments[0].duration / 60);
    const estCost = (distKm * 5).toFixed(2);

    // 🔹 Save booking to DB
    const booking = new Booking({
      customerName: req.body.name,
      phonenumber,
      email,
      pickup,
      drop,
      distance_km: distKm,
      duration_min: durationMin,
      estimated_cost: estCost,
      route_polyline: routeData.geometry.coordinates,
    });

    await booking.save();

    res.json(booking);
  } catch (err) {
    console.error("Booking error:", err.response?.data || err.message);
    res.status(500).json({
      error: err.response?.data?.error || err.message,
    });
  }
});

app.post("/api/confirm-booking", async (req, res) => {
  try {
    const { pickup, drop, distance, cost, time, route } = req.body;

    if (!pickup || !drop) {
      return res.status(400).json({ error: "Pickup and Drop are required" });
    }

    // ✅ Map request body fields to schema fields
    const newBooking = new Booking({
      pickup,
      drop,
      distance_km: distance,       // schema expects distance_km
      duration_min: time,          // schema expects duration_min
      estimated_cost: cost,        // schema expects estimated_cost
      route_polyline: route,       // schema expects route_polyline
      status: "pending",           // lowercase as per schema default
    });

    await newBooking.save();

    res.json({ success: true, booking: newBooking });
  } catch (err) {
    console.error("❌ Booking save error:", err.message);
    res.status(500).json({ error: "Failed to save booking" });
  }
});


// Get all pending bookings
app.get("/api/bookings", async (req, res) => {
  try {
    const bookings = await Booking.find({ status: "pending" });
    res.json(bookings);
  } catch (err) {
    console.error("❌ Fetch bookings error:", err.message);
    res.status(500).json({ error: "Failed to fetch bookings" });
  }
});

// Accept booking
app.post("/api/bookings/:id/accept", async (req, res) => {
  try {
    const booking = await Booking.findByIdAndUpdate(
      req.params.id,
      { status: "Accepted" },
      { new: true }
      );
    res.json(booking);
  } catch (err) {
    console.error("❌ Accept booking error:", err.message);
    res.status(500).json({ error: "Failed to accept booking" });
  }
});


// Routes
app.post("/api/register", async (req, res) => {
  try {
    const { name, phonenumber, email, password, role } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: "User already exists!" });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Save new user
    const newUser = new User({
      name,
      phonenumber,
      email,
      password: hashedPassword,
      role,
    });

    await newUser.save();

    res.status(201).json({ message: "Customer registered successfully!" });
  } catch (err) {
    console.error("Error in /register:", err);
    res.status(500).json({ error: "Server error" });
  }
});


// --- Register DRIVER
app.post("/api/driver", async (req, res) => {
  try {
    const { name, phonenumber, email, password, vehicle_number, vehicle_type } =
      req.body;
    if (
      !name ||
      !phonenumber ||
      !email ||
      !password ||
      !vehicle_number ||
      !vehicle_type
    ) {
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
      role: "driver",
      vehicle_number,
      vehicle_type,
    });

    res.json({ message: "Driver registered successfully" });
  } catch (err) {
    if (err?.code === 11000)
      return res.status(400).json({ error: "Email already exists" });
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// --- List CUSTOMERS
app.get("/api/customers", async (_req, res) => {
  try {
    const customers = await User.find({ role: "customer" }).select("-password");
    res.json(customers);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// --- List DRIVERS
app.get("/api/drivers", async (_req, res) => {
  try {
    const drivers = await User.find({ role: "driver" }).select("-password");
    res.json(drivers);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// --- Middleware to verify JWT
const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
};

// --- Get logged-in user's profile
app.get("/api/profile", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// --- Login
app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ error: "Email and password required" });

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ error: "User not found" });

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(400).json({ error: "Invalid credentials" });

    const token = jwt.sign(
      { id: user._id, role: user.role },
      JWT_SECRET,
      { expiresIn: "1h" }
    );
    res.json({ token, role: user.role });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// ✅ Driver accepts booking
app.post("/api/bookings/accept", async (req, res) => {
  const { bookingId, name, phonenumber, vehicle_number,vehicle_type } = req.body;

  try {
    const updatedBooking = await Booking.findByIdAndUpdate(
      bookingId,
      {
        status: "accepted",
        name,
        phonenumber,
        vehicle_number,
        vehicle_type
      },
      { new: true }
    );

    if (!updatedBooking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    res.json(updatedBooking);
  } catch (err) {
    console.error("Error accepting booking:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ---- ACCEPT BOOKING ----
app.post("/api/bookings/:id/accept", async (req, res) => {
  try {
    const { id } = req.params;
    const { driverName, driverPhone, vehicleNumber } = req.body;

    const booking = await Booking.findById(id);

    if (!booking) {
      return res.status(404).json({ error: "Booking not found" });
    }

    // update booking fields
    booking.status = "accepted";
    booking.driverName = driverName;
    booking.driverPhone = driverPhone;
    booking.vehicleNumber = vehicleNumber;

    await booking.save();

    // ⭐ Critical: return full booking object for redirect
    res.json({
      _id: booking._id,
      pickup: booking.pickup,
      drop: booking.drop,
      pickupCoords: booking.pickupCoords,
      dropCoords: booking.dropCoords,
      customerName: booking.customerName,
      customerPhone: booking.customerPhone,
      status: booking.status,
      driverName: booking.driverName,
      driverPhone: booking.driverPhone,
      vehicleNumber: booking.vehicleNumber,
    });

    // ⭐ Emit to customer side
    req.app.get("io").emit("booking-accepted", {
      bookingId: booking._id,
      driverName,
      driverPhone,
      vehicleNumber,
    });

  } catch (err) {
    console.error("❌ Accept booking error:", err.message);
    res.status(500).json({ error: "Failed to accept booking" });
  }
});


// ---- Get single booking ----

app.get("/api/bookings/:id", async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }
    res.json(booking);
  } catch (err) {
    console.error("Error fetching booking:", err);
    res.status(500).json({ message: "Error fetching booking" });
  }
});
// ---- Driver Accept Booking ----
app.post("/api/driver/accept", async (req, res) => {
  try {
    const { driverId, bookingId } = req.body;

    const booking = await Booking.findById(bookingId);
    if (!booking) return res.status(404).json({ error: "Booking not found" });

    // Update booking
    booking.status = "accepted";
    booking.driver = driverId;
    await booking.save();

    // Notify the CUSTOMER in real-time
    io.to(booking.customer.toString()).emit("bookingAccepted", {
      bookingId: booking._id,
      driverId,
      message: "Driver accepted your booking"
    });

    res.json({ success: true, message: "Booking accepted" });

  } catch (err) {
    console.error("Driver accept error:", err);
    res.status(500).json({ error: "Internal error" });
  }
});





// --- Start server
app.listen(PORT, () =>
  console.log(`🚀 Server running on http://localhost:${PORT}`)
);

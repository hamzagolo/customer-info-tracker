const express = require("express");
const { Pool } = require("pg");
const bodyParser = require("body-parser");
const path = require("path");
const dotenv = require("dotenv");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

/* =========================
   POSTGRESQL CONNECTION
========================= */

// Render uses DATABASE_URL.
// Local development uses the PG_* variables from .env.

const pool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: {
        rejectUnauthorized: false,
      },
    })
  : new Pool({
      user: process.env.PG_USER,
      host: process.env.PG_HOST,
      database: process.env.PG_DATABASE,
      password: process.env.PG_PASSWORD,
      port: process.env.PG_PORT,
    });

/* =========================
   TEST DATABASE CONNECTION
========================= */

pool
  .connect()
  .then((client) => {
    console.log("PostgreSQL connected successfully.");
    client.release();
  })
  .catch((error) => {
    console.error("=================================");
    console.error("PostgreSQL connection failed:");
    console.error(error);
    console.error("=================================");
  });

/* =========================
   MIDDLEWARE
========================= */

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.use(express.static(path.join(__dirname, "public")));

/* =========================
   HOME PAGE
========================= */

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

/* =========================
   HEALTH CHECK
========================= */

app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Backend is running",
  });
});

/* =========================
   FORM SUBMISSION
========================= */

app.post("/submit", async (req, res) => {
  console.log("=================================");
  console.log("Received form submission:");
  console.log(req.body);
  console.log("=================================");

  const { "PHONE NUMBER": phoneNumber, EMAIL: email } = req.body;

  /* =========================
     VALIDATION
  ========================= */

  if (!phoneNumber || !email) {
    return res.status(400).json({
      success: false,
      message: "Please fill out both fields.",
    });
  }

  if (!email.includes("@")) {
    return res.status(400).json({
      success: false,
      message: "Please enter a valid email.",
    });
  }

  /* =========================
     INSERT INTO DATABASE
  ========================= */

  try {
    const query = `
      INSERT INTO customers (phone_number, email)
      VALUES ($1, $2)
      RETURNING *
    `;

    const values = [phoneNumber, email];

    const result = await pool.query(query, values);

    console.log("Customer successfully stored:");
    console.log(result.rows[0]);

    res.status(200).json({
      success: true,
      message: "Customer info has been successfully stored. Thank you!",
    });
  } catch (error) {
    console.error("=================================");
    console.error("DATABASE ERROR:");
    console.error(error);
    console.error("=================================");

    res.status(500).json({
      success: false,
      message: "Error storing customer information.",
    });
  }
});

/* =========================
   404 HANDLER
========================= */

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

/* =========================
   START SERVER
========================= */

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});

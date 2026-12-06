
const express = require("express");
const axios = require("axios");
const multer = require("multer");
const cors = require("cors");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;

const AI_SERVICE_URL =
  process.env.AI_SERVICE_URL || "http://127.0.0.1:8000";

app.use(cors());
app.use(express.json());

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
});

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "HydroSense Node.js API aktif",
  });
});

app.get("/health", async (req, res) => {
  try {
    const response = await axios.get(
      `${AI_SERVICE_URL}/`
    );

    res.json({
      success: true,
      node_api: "online",
      ai_service: response.data,
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      node_api: "online",
      ai_service: "offline",
      message: error.message,
    });
  }
});

app.post("/predict", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Gambar belum diunggah",
      });
    }

    const FormData = require("form-data");
    const form = new FormData();

    form.append("file", req.file.buffer, {
      filename: req.file.originalname || "water.jpg",
      contentType: req.file.mimetype,
    });

    const response = await axios.post(
      `${AI_SERVICE_URL}/predict`,
      form,
      {
        headers: form.getHeaders(),
        maxBodyLength: Infinity,
        timeout: 60000,
      }
    );

    res.json(response.data);

  } catch (error) {
    console.error("Prediction error:", error.message);

    res.status(500).json({
      success: false,
      message: "Gagal melakukan klasifikasi air",
      detail: error.response?.data || error.message,
    });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`HydroSense API berjalan di port ${PORT}`);
  console.log(`AI Service: ${AI_SERVICE_URL}`);
});

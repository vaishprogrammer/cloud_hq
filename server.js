
import express from "express";
import multer from "multer";
import nodemailer from "nodemailer";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.use(express.json({ limit: "10kb" }));
app.use(express.static(path.join(__dirname, "public")));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (allowed.includes(file.mimetype)) callback(null, true);
    else callback(new Error("Please upload a JPG, PNG, WEBP, or GIF image."));
  }
});

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_APP_PASSWORD
  }
});

const recipient = "vaipaw2001@gmail.com";

function validEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

// Questionnaire answers
app.post("/api/answer", upload.single("picture"), async (req, res) => {
  try {
    if (!process.env.SMTP_USER || !process.env.SMTP_APP_PASSWORD) {
      return res.status(500).json({
        error: "Email is not configured. Check your .env file."
      });
    }

    const question = String(req.body.question || "").trim();
    const answer = String(req.body.answer || "").trim();

    if (!question || (!answer && !req.file)) {
      return res.status(400).json({
        error: "Please provide an answer or upload a picture."
      });
    }

    await transporter.sendMail({
      from: process.env.SMTP_USER,
      to: recipient,
      subject: `Website - ${question}`,
      text: `Question:\n${question}\n\nAnswer:\n${answer || "(Picture attached)"}\n`,
      attachments: req.file ? [{
        filename: req.file.originalname,
        content: req.file.buffer,
        contentType: req.file.mimetype
      }] : []
    });

    res.json({ success: true });
  } catch (error) {
    console.error("Answer email error:", error);
    res.status(500).json({
      error: "The email could not be sent. Please try again."
    });
  }
});

// Newsletter signup notification
app.post("/api/newsletter", async (req, res) => {
  try {
    if (!process.env.SMTP_USER || !process.env.SMTP_APP_PASSWORD) {
      return res.status(500).json({
        error: "Email is not configured. Check your .env file."
      });
    }

    const email = String(req.body.email || "").trim().toLowerCase();

    if (!validEmail(email)) {
      return res.status(400).json({
        error: "Please enter a valid email address."
      });
    }

    await transporter.sendMail({
      from: process.env.SMTP_USER,
      to: recipient,
      replyTo: email,
      subject: "Cloud HQ - Newsletter signup",
      text:
        `Someone has requested to sign up for Saluu's newsletter.\n\n` +
        `Newsletter email address: ${email}\n\n` +
        `Please add this address to the newsletter list if appropriate.`
    });

    res.json({ success: true });
  } catch (error) {
    console.error("Newsletter email error:", error);
    res.status(500).json({
      error: "The newsletter request could not be sent. Please try again."
    });
  }
});

app.use((error, _req, res, _next) => {
  if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({
      error: "Please choose an image smaller than 8 MB."
    });
  }

  res.status(400).json({
    error: error.message || "Something went wrong."
  });
});

app.listen(PORT, () => {
  console.log(`Cloud HQ is running at http://localhost:${PORT}`);
});

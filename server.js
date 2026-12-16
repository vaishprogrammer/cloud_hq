
import express from "express";
import multer from "multer";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { Resend } from "resend";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.use(express.static(path.join(__dirname, "public")));
app.use(express.json({ limit: "1mb" }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 8 * 1024 * 1024,
    files: 1
  },
  fileFilter: (_req, file, callback) => {
    const allowed = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif"
    ];

    if (allowed.includes(file.mimetype)) {
      callback(null, true);
    } else {
      callback(
        new Error("Please upload a JPG, PNG, WEBP, or GIF image.")
      );
    }
  }
});

// Email configuration
const EMAIL_FROM =
  process.env.EMAIL_FROM || "Cloud HQ <onboarding@resend.dev>";

function getResend() {
  if (!process.env.RESEND_API_KEY) {
    throw new Error("Resend API key is not configured.");
  }

  if (!process.env.EMAIL_TO) {
    throw new Error("Recipient email is not configured.");
  }

  return new Resend(process.env.RESEND_API_KEY);
}

// Send an email through Resend
async function sendEmail(options) {
  const resend = getResend();

  const { data, error } = await resend.emails.send({
    from: EMAIL_FROM,
    to: [process.env.EMAIL_TO],
    ...options
  });

  if (error) {
    console.error("Resend error:", error);
    throw new Error(error.message || "Email could not be sent.");
  }

  return data;
}


// =====================================
// QUESTIONNAIRE ANSWERS
// =====================================

app.post("/api/answer", upload.single("picture"), async (req, res) => {
  try {
    const question = String(req.body.question || "").trim();
    const answer = String(req.body.answer || "").trim();
    const emailId = String(req.body.emailId || "").trim();
    const newsletterOptIn = String(req.body.newsletterOptIn || "").trim();

    if (!question || (!answer && !req.file)) {
      return res.status(400).json({
        error: "Please provide an answer or upload a picture."
      });
    }

    const attachments = req.file
      ? [{
          filename: req.file.originalname,
          content: req.file.buffer.toString("base64"),
          contentType: req.file.mimetype
        }]
      : [];

    const isFinalFeedback = question.toLowerCase().includes("final feedback");

    let emailText =
      `Question:\n${question}\n\n` +
      `Answer:\n${answer || "(Picture attached)"}\n\n` +
      `Email ID:\n${emailId || "(Not provided)"}\n`;

    if (isFinalFeedback) {
      emailText +=
        `\nNewsletter signup status:\n${newsletterOptIn || "Not specified"}\n`;
    }

    await sendEmail({
      subject: `Website - ${question}`,
      text: emailText,
      attachments
    });

    res.json({ success: true });

  } catch (error) {
    console.error("Answer email error:", error);

    res.status(500).json({
      error: error.message || "The email could not be sent. Please try again."
    });
  }
});


// =====================================
// NEWSLETTER SIGNUP NOTIFICATIONS
// =====================================

app.post("/api/newsletter", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email)) {
      return res.status(400).json({
        error: "Please provide a valid email address."
      });
    }

    await sendEmail({
      subject: "Cloud HQ - New Newsletter Signup",
      text:
        `Someone has signed up for Saluu's newsletter!\n\n` +
        `Newsletter email address: ${email}\n`
    });

    res.json({ success: true });

  } catch (error) {
    console.error("Newsletter email error:", error);

    res.status(500).json({
      error: error.message || "Newsletter signup failed. Please try again."
    });
  }
});


// =====================================
// ERROR HANDLING
// =====================================

app.use((error, _req, res, _next) => {
  if (
    error instanceof multer.MulterError &&
    error.code === "LIMIT_FILE_SIZE"
  ) {
    return res.status(400).json({
      error: "Please choose an image smaller than 8 MB."
    });
  }

  res.status(400).json({
    error: error.message || "Something went wrong."
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});

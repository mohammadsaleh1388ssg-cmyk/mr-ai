require("dotenv").config();
const express = require("express");
const path = require("path");

const app = express();
app.use(express.json({ limit: "2mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.post("/api/chat", async (req, res) => {
  try {
    const { messages } = req.body || {};
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "پیام معتبری دریافت نشد." });
    }
    if (!process.env.OPENAI_API_KEY) {
      return res.status(503).json({
        error: "کلید API تنظیم نشده است. فایل .env را طبق راهنما تکمیل کنید."
      });
    }

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        messages: [
          { role: "system", content: "You are MR AI, a helpful, accurate assistant. Reply in Persian when the user writes Persian. Be clear and honest about uncertainty." },
          ...messages.slice(-20).map(m => ({
            role: m.role === "assistant" ? "assistant" : "user",
            content: String(m.content || "").slice(0, 12000)
          }))
        ],
        temperature: 0.7
      })
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({
        error: data?.error?.message || "ارتباط با سرویس هوش مصنوعی ناموفق بود."
      });
    }
    res.json({ reply: data.choices?.[0]?.message?.content || "پاسخی دریافت نشد." });
  } catch (err) {
    res.status(500).json({ error: "خطای سرور: " + err.message });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`MR AI is running at http://localhost:${port}`));

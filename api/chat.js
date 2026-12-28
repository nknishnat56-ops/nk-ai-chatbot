
module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  try {
    const key = process.env.GEMINI_API_KEY;

    if (!key) {
      return res.status(500).json({
        error: "Gemini API key missing"
      });
    }

    const messages = req.body.messages || [];

    const contents = messages
      .filter(m => m.text && !m.error)
      .map(m => ({
        role: m.role === "model" ? "model" : "user",
        parts: [{ text: String(m.text) }]
      }));

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-Lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": key
          
        },
        body: JSON.stringify({ contents })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(500).json({
        error: data.error?.message || "Gemini API error"
      });
    }

    const reply =
      data.candidates?.[0]?.content?.parts
        ?.map(p => p.text || "").join("") || "";

    return res.status(200).json({ reply });

  } catch (error) {
    return res.status(500).json({
      error: "Backend error"
    });
  }
};


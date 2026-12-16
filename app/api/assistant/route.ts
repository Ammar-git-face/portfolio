import { NextResponse } from "next/server";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (
    typeof body !== "object" ||
    body === null ||
    !("text" in body) ||
    typeof body.text !== "string"
  ) {
    return NextResponse.json({ error: "Message must be text." }, { status: 400 });
  }

  const text = body.text.trim();
  if (!text) {
    return NextResponse.json({ error: "Message is required." }, { status: 400 });
  }
  if (text.length > 2000) {
    return NextResponse.json(
      { error: "Message must be 2,000 characters or fewer." },
      { status: 413 },
    );
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "GEMINI_API_KEY is not configured." },
      { status: 503 },
    );
  }

  const systemPrompt =
    "You are the AI voice assistant on Amar Hussaini's portfolio website. " +
    "Help visitors learn about Amar Hussaini's work, skills, and availability. " +
    "Keep ALL replies SHORT — 1 to 3 sentences max — since your words are spoken aloud. " +
    "Be warm, confident, and professional. Portfolio info: " +
    "A software developer focused on React and frontend engineering, based in Jos, Plateau, Nigeria. " +
    "Skills: React, Next.js, JavaScript, TypeScript, NestJS, Node.js, PHP, REST APIs, MySQL, MongoDB, Supabase and Firebase. " +
    "Tutors JavaScript and Next.js at Mainstream Excellent Hub. " +
    "Participated in HackJos and worked on SabiBoss. " +
    "Email: amarhussaini72@gmail.com";

  const url =
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-lite:generateContent";

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: "user", parts: [{ text }] }],
        generationConfig: { maxOutputTokens: 180, temperature: 0.75 },
      }),
    });
    const data = (await response.json()) as {
      error?: { message?: string };
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };

    if (!response.ok) {
      return NextResponse.json(
        { error: data.error?.message || "The AI service could not respond." },
        { status: response.status },
      );
    }

    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!reply) {
      return NextResponse.json(
        { error: "Got an unexpected response — please try again." },
        { status: 502 },
      );
    }

    return NextResponse.json({ reply });
  } catch {
    return NextResponse.json(
      { error: "Network error — check your internet connection and try again." },
      { status: 502 },
    );
  }
}

import { NextResponse } from "next/server";
import { z } from "zod";

const exportEmailSchema = z.object({
  to: z.string().trim().email(),
  subject: z.string().trim().min(1).max(160),
  csvContent: z.string().min(1).max(2_000_000),
  summaryText: z.string().max(4000),
  filename: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9._-]+\.csv$/)
    .default("XpenserPro-transactions.csv"),
});

export async function POST(request: Request) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        sent: false,
        reason: "not_configured",
        message:
          "Email delivery service (RESEND_API_KEY) is not configured on the server.",
      },
      { status: 501 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = exportEmailSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid export email request." },
      { status: 400 },
    );
  }

  const fromAddress =
    process.env.RESEND_FROM_EMAIL || "XpenserPro <onboarding@resend.dev>";

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [parsed.data.to],
        subject: parsed.data.subject,
        text: parsed.data.summaryText,
        attachments: [
          {
            filename: parsed.data.filename,
            content: Buffer.from(parsed.data.csvContent, "utf-8").toString(
              "base64",
            ),
          },
        ],
      }),
    });

    if (!res.ok) {
      return NextResponse.json(
        { sent: false, reason: "provider_error", message: "Email provider rejected the request." },
        { status: 502 },
      );
    }

    return NextResponse.json({ sent: true });
  } catch {
    return NextResponse.json(
      { sent: false, reason: "network_error", message: "Could not reach email provider." },
      { status: 502 },
    );
  }
}

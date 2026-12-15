import { NextResponse } from "next/server";
import { defaultContactEmail, ordersFromEmail } from "@/lib/email-config";
import { sendEmail } from "@/lib/email";
import { wrapEmailHtml } from "@/lib/email-templates";

export async function POST(request: Request) {
  let body: { name?: unknown; email?: unknown; message?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Please check the form and try again." }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";

  if (!name || !email || !message || name.length > 120 || email.length > 254 || message.length > 5000) {
    return NextResponse.json({ ok: false, message: "All contact fields are required." }, { status: 400 });
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ ok: false, message: "Please enter a valid email address." }, { status: 400 });
  }

  const escapeHtml = (value: string) =>
    value.replace(/[&<>"']/g, (character) => {
      const entities: Record<string, string> = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      };
      return entities[character];
    });

  try {
    const result = await sendEmail({
      to: defaultContactEmail,
      subject: `APERTOS Contact Form: ${name}`,
      from: ordersFromEmail,
      replyTo: email,
      html: wrapEmailHtml(
        `
          <p><strong>Name:</strong> ${escapeHtml(name)}</p>
          <p><strong>Email:</strong> ${escapeHtml(email)}</p>
          <p style="margin-top:20px;line-height:1.8;color:#d4d4d4">${escapeHtml(message).replace(/\n/g, "<br />")}</p>
        `,
        "APERTOS CONTACT"
      )
    });

    if (!result.ok) {
      console.error("Contact email could not be sent:", result.result?.error);
      return NextResponse.json(
        { ok: false, message: "We could not send your message right now. Please email info@apertosfightwear.com." },
        { status: 502 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Contact email request failed:", error);
    return NextResponse.json(
      { ok: false, message: "We could not send your message right now. Please email info@apertosfightwear.com." },
      { status: 502 }
    );
  }
}

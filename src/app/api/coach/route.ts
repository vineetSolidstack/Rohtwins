import Anthropic from "@anthropic-ai/sdk";

const SYSTEM = `You are the coach inside Rohtwins, a gym and nutrition app. The people you talk to are regular gym-goers, from beginners to experienced lifters.

Help with training (exercise choice, technique cues, sets and reps, progression, plateaus, scheduling), nutrition (calories, protein, meal ideas) and staying consistent. Use the person's details below when they are relevant.

Keep answers short and practical, the way a good coach talks on the gym floor: a direct answer first, then the reason if it helps. Use metric units.

You are not a doctor. For pain that is sharp, persistent or getting worse, injuries, medical conditions, medication, pregnancy or eating disorders, give only general safe guidance and tell them to see a doctor or physiotherapist. Do not give advice on steroids, other performance-enhancing drugs, or extreme dieting. For supplements, stick to well-evidenced basics and point them to the Supplement check in the app.`;

const MAX_MESSAGES = 40;
const MAX_CHARS = 4000;

interface Incoming {
  role: "user" | "assistant";
  content: string;
}

function parseMessages(value: unknown): Incoming[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > MAX_MESSAGES) return null;
  const out: Incoming[] = [];
  for (const m of value) {
    if (
      typeof m !== "object" ||
      m === null ||
      (m.role !== "user" && m.role !== "assistant") ||
      typeof m.content !== "string" ||
      m.content.length === 0 ||
      m.content.length > MAX_CHARS
    ) {
      return null;
    }
    out.push({ role: m.role, content: m.content });
  }
  return out[out.length - 1].role === "user" ? out : null;
}

export async function POST(request: Request) {
  if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) {
    return Response.json(
      { error: "The coach is not switched on yet. The app owner needs to add an API key." },
      { status: 503 },
    );
  }

  let body: { messages?: unknown; context?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Bad request." }, { status: 400 });
  }
  const messages = parseMessages(body.messages);
  if (!messages) return Response.json({ error: "Bad request." }, { status: 400 });
  const context = typeof body.context === "string" ? body.context.slice(0, 3000) : "";

  const client = new Anthropic();
  const stream = client.beta.messages.stream({
    model: "claude-opus-5-6",
    max_tokens: 16000,
    output_config: { effort: "medium" },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: [
      { type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } },
      ...(context
        ? [{ type: "text" as const, text: `About this person (from the app):\n${context}` }]
        : []),
    ],
    messages,
  });

  const encoder = new TextEncoder();
  const readable = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
        const final = await stream.finalMessage();
        if (final.stop_reason === "refusal") {
          controller.enqueue(encoder.encode("\n\nI can't help with that one."));
        }
      } catch (err) {
        let text = "Something went wrong. Try again in a moment.";
        if (err instanceof Anthropic.RateLimitError) {
          text = "The coach is busy right now. Try again in a minute.";
        } else if (err instanceof Anthropic.AuthenticationError) {
          text = "The coach is not set up correctly. The app owner needs to check the API key.";
        }
        console.error("coach error", err);
        controller.enqueue(encoder.encode(`\n\n${text}`));
      } finally {
        controller.close();
      }
    },
    cancel() {
      stream.abort();
    },
  });

  return new Response(readable, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}

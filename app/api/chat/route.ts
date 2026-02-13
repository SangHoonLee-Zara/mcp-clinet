import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const MODEL = process.env.LLM_MODEL ?? "gemini-2.5-flash-lite";

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY 환경 변수가 설정되지 않았습니다.");
  }
  return new GoogleGenAI({ apiKey });
}

/** 클라이언트 Message 형식을 Gemini SDK history 형식으로 변환 */
function toGeminiHistory(messages: ChatMessage[]) {
  return messages.map((msg) => ({
    role: msg.role === "assistant" ? "model" : "user",
    parts: [{ text: msg.content }],
  }));
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const messages: ChatMessage[] = body.messages ?? [];

    if (messages.length === 0) {
      return NextResponse.json(
        { error: "메시지가 비어 있습니다." },
        { status: 400 },
      );
    }

    const ai = getClient();

    // 마지막 메시지를 현재 입력으로, 나머지를 히스토리로 분리
    const lastMessage = messages[messages.length - 1];
    const historyMessages = messages.slice(0, -1);

    const chat = ai.chats.create({
      model: MODEL,
      history: historyMessages.length > 0
        ? toGeminiHistory(historyMessages)
        : undefined,
    });

    const stream = await chat.sendMessageStream({
      message: lastMessage.content,
    });

    // ReadableStream으로 변환하여 스트리밍 응답
    const readableStream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();
        try {
          for await (const chunk of stream) {
            const text = chunk.text;
            if (text) {
              controller.enqueue(encoder.encode(text));
            }
          }
        } catch (error) {
          const errorMsg = error instanceof Error
            ? error.message
            : "알 수 없는 오류가 발생했습니다.";
          controller.enqueue(
            encoder.encode(`\n[ERROR] ${errorMsg}`),
          );
        } finally {
          controller.close();
        }
      },
    });

    return new Response(readableStream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache",
        "Transfer-Encoding": "chunked",
      },
    });
  } catch (error) {
    const message = error instanceof Error
      ? error.message
      : "서버 오류가 발생했습니다.";

    const status = message.includes("GEMINI_API_KEY") ? 401 : 500;

    return NextResponse.json({ error: message }, { status });
  }
}

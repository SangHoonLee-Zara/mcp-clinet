#!/usr/bin/env node

/**
 * API Endpoint Test
 * Tests the /api/chat endpoint with a test message
 */

const TEST_MESSAGE = "Browser Automation Test Message";
const API_URL = "http://localhost:3001/api/chat";

async function testChatAPI() {
  console.log("🧪 Testing Chat API...\n");
  console.log(`📤 Sending message: "${TEST_MESSAGE}"\n`);

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messages: [
          {
            role: "user",
            content: TEST_MESSAGE,
          },
        ],
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error("❌ API Error:", errorData);
      console.error(`Status: ${response.status}`);
      return false;
    }

    console.log("✅ API Response received");
    console.log(`Status: ${response.status}`);
    console.log(`Content-Type: ${response.headers.get("content-type")}\n`);

    // Read the streaming response
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let fullResponse = "";

    console.log("📥 Streaming response:\n");
    console.log("─".repeat(50));

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      fullResponse += chunk;
      process.stdout.write(chunk);
    }

    console.log("\n" + "─".repeat(50));
    console.log("\n✅ Chat API test completed successfully!");
    console.log(`\n📊 Total response length: ${fullResponse.length} characters`);

    return true;
  } catch (error) {
    console.error("❌ Test failed:", error.message);
    return false;
  }
}

// Run the test
testChatAPI()
  .then((success) => {
    process.exit(success ? 0 : 1);
  })
  .catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
  });

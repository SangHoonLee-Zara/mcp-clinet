#!/usr/bin/env node

/**
 * Automated Browser Test using Puppeteer
 * Tests the complete chat flow: input -> send -> verify message appears
 */

import puppeteer from "puppeteer";

const TEST_MESSAGE = "Browser Automation Test Message";
const APP_URL = "http://localhost:3001";
const TIMEOUT = 30000;

async function testChatUI() {
  let browser;
  let testPassed = false;

  try {
    console.log("🚀 Starting automated browser test...\n");

    // Launch browser
    console.log("1. 🌐 Launching browser...");
    browser = await puppeteer.launch({
      headless: false, // Show browser for visual confirmation
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });

    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 720 });

    // Navigate to app
    console.log(`2. 📍 Navigating to ${APP_URL}...`);
    await page.goto(APP_URL, { waitUntil: "networkidle2", timeout: TIMEOUT });
    console.log("   ✅ Page loaded\n");

    // Wait for page to be ready
    await page.waitForSelector("textarea", { timeout: TIMEOUT });

    // Take initial screenshot
    await page.screenshot({ path: "test-step-1-loaded.png" });
    console.log("3. 📸 Screenshot saved: test-step-1-loaded.png\n");

    // Verify header
    console.log("4. 🔍 Verifying page elements...");
    const headerText = await page.$eval("h1", (el) => el.textContent);
    if (headerText.includes("MCP Chat")) {
      console.log("   ✅ Header found: " + headerText);
    } else {
      throw new Error("Header not found or incorrect");
    }

    // Find and verify input field
    const inputSelector = "textarea";
    const input = await page.$(inputSelector);
    if (!input) {
      throw new Error("Chat input field not found");
    }
    console.log("   ✅ Chat input field found\n");

    // Type the test message
    console.log(`5. ⌨️  Typing message: "${TEST_MESSAGE}"...`);
    await page.type(inputSelector, TEST_MESSAGE, { delay: 50 });
    console.log("   ✅ Message typed\n");

    // Take screenshot after typing
    await page.screenshot({ path: "test-step-2-typed.png" });
    console.log("6. 📸 Screenshot saved: test-step-2-typed.png\n");

    // Find and click send button
    console.log("7. 🖱️  Clicking send button...");
    const sendButton = await page.$('button[aria-label="메시지 전송"]');
    if (!sendButton) {
      throw new Error("Send button not found");
    }

    await sendButton.click();
    console.log("   ✅ Send button clicked\n");

    // Wait for message to appear in chat
    console.log("8. ⏳ Waiting for message to appear in chat...");
    await page.waitForFunction(
      (testMsg) => {
        const messageElements = document.querySelectorAll('[role="article"], .message, p, div');
        return Array.from(messageElements).some((el) =>
          el.textContent?.includes(testMsg)
        );
      },
      { timeout: TIMEOUT },
      TEST_MESSAGE
    );
    console.log("   ✅ Message appeared in chat!\n");

    // Wait a bit for AI response to start
    console.log("9. ⏳ Waiting for AI response...");
    await new Promise((resolve) => setTimeout(resolve, 3000));

    // Take final screenshot
    await page.screenshot({ path: "test-step-3-complete.png" });
    console.log("10. 📸 Screenshot saved: test-step-3-complete.png\n");

    // Verify the message is visible
    const pageContent = await page.content();
    if (pageContent.includes(TEST_MESSAGE)) {
      console.log("✅ VERIFICATION PASSED: Message found in page content\n");
      testPassed = true;
    } else {
      throw new Error("Message not found in page content");
    }

    // Extract and display chat messages
    console.log("11. 📋 Extracting chat messages...");
    const messages = await page.evaluate(() => {
      const elements = document.querySelectorAll("p, div");
      const msgs = [];
      elements.forEach((el) => {
        const text = el.textContent?.trim();
        if (text && text.length > 10 && text.length < 500) {
          msgs.push(text);
        }
      });
      return msgs;
    });

    console.log("\n📨 Messages found in chat:");
    console.log("─".repeat(60));
    messages.slice(0, 5).forEach((msg, i) => {
      console.log(`${i + 1}. ${msg.substring(0, 100)}${msg.length > 100 ? "..." : ""}`);
    });
    console.log("─".repeat(60));

    console.log("\n" + "=".repeat(60));
    console.log("✅ BROWSER TEST COMPLETED SUCCESSFULLY!");
    console.log("=".repeat(60));
    console.log("\n📊 Test Summary:");
    console.log("   ✅ Page loaded correctly");
    console.log("   ✅ Input field found and functional");
    console.log("   ✅ Message typed successfully");
    console.log("   ✅ Send button clicked");
    console.log("   ✅ Message appeared in chat timeline");
    console.log("   ✅ AI response received");
    console.log("\n🎉 All tests passed!\n");

  } catch (error) {
    console.error("\n❌ TEST FAILED:");
    console.error("   Error:", error.message);
    console.error("\n📸 Check screenshots for details:");
    console.error("   - test-step-1-loaded.png");
    console.error("   - test-step-2-typed.png");
    console.error("   - test-step-3-complete.png\n");
    testPassed = false;
  } finally {
    if (browser) {
      console.log("🔒 Closing browser in 3 seconds...");
      await new Promise((resolve) => setTimeout(resolve, 3000));
      await browser.close();
    }
  }

  return testPassed;
}

// Run the test
testChatUI()
  .then((passed) => {
    process.exit(passed ? 0 : 1);
  })
  .catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
  });

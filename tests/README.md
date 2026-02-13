# Test Suite

This directory contains automated tests for the MCP Chat application.

## Available Tests

### 1. API Test (`test-api.mjs`)

Tests the backend API endpoint directly.

**Run:**
```bash
node tests/test-api.mjs
```

**What it tests:**
- POST request to `/api/chat`
- Streaming response handling
- AI response generation
- Error handling

**Duration:** ~4-5 seconds

---

### 2. Browser Test (`test-browser.mjs`)

Full end-to-end automated browser test using Puppeteer.

**Prerequisites:**
```bash
pnpm add -D puppeteer
npx puppeteer browsers install chrome
```

**Run:**
```bash
node tests/test-browser.mjs
```

**What it tests:**
- Page loading
- UI element presence
- Input field interaction
- Send button functionality
- Message display in timeline
- AI response streaming

**Duration:** ~10-15 seconds

**Features:**
- Visual browser window (headless: false)
- Screenshots at each step
- Detailed console output
- Automatic cleanup

---

## Test Message

All tests use the same test message:
```
Browser Automation Test Message
```

---

## Running All Tests

```bash
# API test (fast)
node tests/test-api.mjs

# Browser test (comprehensive)
node tests/test-browser.mjs
```

---

## CI/CD Integration

For continuous integration, use the API test as it's faster and doesn't require a browser:

```yaml
# Example GitHub Actions
- name: Test Chat API
  run: node tests/test-api.mjs
```

For full UI testing, use the browser test in headless mode:

```javascript
// Modify test-browser.mjs
browser = await puppeteer.launch({
  headless: true,  // Change to true for CI
  args: ["--no-sandbox", "--disable-setuid-sandbox"],
});
```

---

## Test Results

See `TEST-REPORT.md` in the root directory for detailed test results and analysis.

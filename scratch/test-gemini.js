const { GoogleGenerativeAI } = require("@google/generative-ai");

async function main() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("Please set GEMINI_API_KEY in env");
    return;
  }

  console.log("Using API Key:", apiKey.substring(0, 5) + "...");
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

  try {
    console.log("Sending a test message...");
    const result = await model.generateContent("Hello, write a 1-sentence greeting.");
    const response = await result.response;
    console.log("Response text:", response.text());
  } catch (error) {
    console.error("Error during generation:", error);
  }
}

main();

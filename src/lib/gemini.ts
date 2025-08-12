import { GoogleGenerativeAI } from '@google/generative-ai';

// Initialize the Gemini API client
const apiKey = process.env.GEMINI_API_KEY || 'AIzaSyCIfrFUT2Yo_1BV94WFmGLtMUXHryWU3E8';
const modelName = process.env.GEMINI_MODEL || 'gemini-1.5-pro';

// Create a client with the API key
const genAI = new GoogleGenerativeAI(apiKey);

// Get the model
export const model = genAI.getGenerativeModel({ model: modelName });

// Function to generate code explanation
export async function explainCode(code: string): Promise<string> {
  try {
    const prompt = `Explain this code step-by-step like a coding mentor. Keep it simple, conversational, and in a spoken format. No code symbols:\n\n${code}`;
    
    const result = await model.generateContent(prompt);
    const response = result.response;
    return response.text();
  } catch (error) {
    console.error('Error explaining code:', error);
    return 'Sorry, I encountered an error while explaining this code.';
  }
}

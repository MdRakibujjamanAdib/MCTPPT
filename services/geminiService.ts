import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.API_KEY || "";

// Only initialize if key is present
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

export const getSpeakerTip = async (slideContext: string): Promise<string> => {
  if (!ai) return "Please configure your Gemini API Key to receive AI tips.";

  try {
    const model = "gemini-2.5-flash";
    const prompt = `
      You are an expert public speaking coach. 
      The presenter is currently showing a slide with this context/description: "${slideContext}".
      Give a very brief, punchy, 1-sentence tip on how to present this specific slide effectively. 
      Focus on delivery or audience engagement.
    `;

    const response = await ai.models.generateContent({
      model,
      contents: prompt,
    });

    return response.text.trim();
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Focus on your audience and breathe.";
  }
};
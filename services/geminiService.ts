import { GoogleGenAI, Type, Schema } from "@google/genai";
import { AnalysisResult } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const ANALYSIS_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    mood: {
      type: Type.STRING,
      description: "A single word describing the emotional tone of the entry (e.g., 'Grateful', 'Anxious', 'Productive').",
    },
    tags: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Up to 3 short keyword tags summarizing the topics.",
    },
    reflection: {
      type: Type.STRING,
      description: "A 2-3 sentence philosophical or encouraging reflection on the entry. Speak directly to the user.",
    },
  },
  required: ["mood", "tags", "reflection"],
};

export const geminiService = {
  /**
   * Refines the text (grammar, flow) without changing the meaning.
   */
  async refineText(text: string): Promise<string> {
    if (!text.trim()) return "";

    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: `You are an expert editor. Please refine the following journal entry to fix grammar, punctuation, and flow, while preserving the original voice, tone, and meaning. 
        
        IMPORTANT: Output ONLY the refined text. Do not add any introductory or concluding remarks (like "Here is the refined text"). Do not use markdown formatting.

        Entry: "${text}"`,
        config: {
          temperature: 0.3,
        },
      });

      return response.text?.trim() || text;
    } catch (error) {
      console.error("Gemini refine error:", error);
      throw error;
    }
  },

  /**
   * Analyzes the journal entry to extract mood, tags, and a reflection.
   */
  async analyzeEntry(text: string): Promise<AnalysisResult> {
    if (!text.trim()) {
      throw new Error("No text to analyze");
    }

    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: `Analyze this journal entry. Provide a dominant mood, 3 keyword tags, and a brief, thoughtful reflection for the user.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: ANALYSIS_SCHEMA,
          temperature: 0.7,
        },
      });

      const jsonText = response.text;
      if (!jsonText) throw new Error("Empty response from AI");

      return JSON.parse(jsonText) as AnalysisResult;
    } catch (error) {
      console.error("Gemini analysis error:", error);
      throw error;
    }
  },
};
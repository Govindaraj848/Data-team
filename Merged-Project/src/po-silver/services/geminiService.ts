import { GoogleGenAI, Type } from "@google/genai";
import { ParsingResult } from "../types";

const parseOrderText = async (text: string): Promise<ParsingResult> => {
  if (!process.env.API_KEY) {
    throw new Error("API Key is missing. Please set the API_KEY environment variable.");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const prompt = `
    Extract purchase order items from the following text. 
    Map the data to the following fields strictly. 
    If a field is not found, use an empty string for strings and 0 for numbers.
    Infer 'level1' as Category and 'level2' as SubCategory if context allows.
    'set' refers to a set count or set name.
    'comboId' is a grouping identifier if present.
    
    Input Text:
    "${text}"
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  comboId: { type: Type.STRING, description: "Combo Identifier" },
                  designNo: { type: Type.STRING, description: "Design Number or SKU" },
                  level1: { type: Type.STRING, description: "Level 1 Category" },
                  level2: { type: Type.STRING, description: "Level 2 Category" },
                  set: { type: Type.STRING, description: "Set information" },
                  brand: { type: Type.STRING, description: "Brand Name" },
                  color: { type: Type.STRING, description: "Color" },
                  polish: { type: Type.STRING, description: "Polish type" },
                  style: { type: Type.STRING, description: "Style description" },
                  size: { type: Type.STRING, description: "Size" },
                  dummy7: { type: Type.STRING, description: "Extra field 7" },
                  dummy8: { type: Type.STRING, description: "Extra field 8" },
                  mrp: { type: Type.NUMBER, description: "Maximum Retail Price" },
                  purchasePrice: { type: Type.NUMBER, description: "Purchase Price per unit" },
                  quantity: { type: Type.NUMBER, description: "Quantity ordered" },
                },
              },
            },
          },
        },
      },
    });

    const jsonText = response.text;
    if (!jsonText) {
      throw new Error("No data returned from Gemini.");
    }

    return JSON.parse(jsonText) as ParsingResult;
  } catch (error) {
    console.error("Error parsing order text:", error);
    throw error;
  }
};

export { parseOrderText };
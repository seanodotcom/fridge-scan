
import { GoogleGenAI, Type } from "@google/genai";
import { Recipe, Difficulty } from "./types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function analyzeFridgeImage(base64Image: string): Promise<string[]> {
  const model = "gemini-3-pro-preview";
  const response = await ai.models.generateContent({
    model,
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: "image/jpeg",
            data: base64Image,
          },
        },
        {
          text: "Identify all the food ingredients visible in this fridge. Return the names as a simple JSON array of strings. Only return the JSON.",
        },
      ],
    },
    config: {
      responseMimeType: "application/json",
    },
  });

  try {
    return JSON.parse(response.text || "[]");
  } catch (e) {
    console.error("Failed to parse ingredients", e);
    return [];
  }
}

export async function generateRecipes(ingredients: string[], dietaryFilters: string[]): Promise<Recipe[]> {
  const model = "gemini-3-pro-preview";
  const prompt = `Based on these ingredients found in a fridge: ${ingredients.join(", ")}. 
  Suggest 4 delicious recipes. Respect these dietary restrictions: ${dietaryFilters.join(", ") || "None"}.
  Include some essential ingredients that might be missing but are common to have.
  Return the response as a JSON array of objects matching this structure:
  {
    "id": "unique-id",
    "name": "Recipe Title",
    "description": "Short catchy description",
    "difficulty": "Easy/Medium/Hard",
    "prepTime": "20 mins",
    "protein": "15g",
    "calories": 450,
    "ingredients": [{"name": "item", "amount": "1 cup", "isMissing": false}],
    "steps": ["Step 1...", "Step 2..."],
    "dietaryTags": ["Vegetarian", "Keto"]
  }`;

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
    },
  });

  try {
    return JSON.parse(response.text || "[]");
  } catch (e) {
    console.error("Failed to parse recipes", e);
    return [];
  }
}

export async function speakStep(text: string): Promise<void> {
  const model = "gemini-2.5-flash-preview-tts";
  const response = await ai.models.generateContent({
    model,
    contents: [{ parts: [{ text: `Read this cooking instruction clearly: ${text}` }] }],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Kore' },
        },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) return;

  const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
  const audioBuffer = await decodeAudioData(decode(base64Audio), audioCtx, 24000, 1);
  const source = audioCtx.createBufferSource();
  source.buffer = audioBuffer;
  source.connect(audioCtx.destination);
  source.start();
}

// Audio Utilities
function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

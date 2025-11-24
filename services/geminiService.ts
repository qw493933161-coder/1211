import { GoogleGenAI, Type, Modality } from "@google/genai";
import { JLPTLevel, VocabularyWord, Story, ListeningChallenge, GrammarPoint } from "../types";

// Initialize AI Client
// Note: In a real production app, ensure API_KEY is handled securely.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const generateVocabulary = async (level: JLPTLevel): Promise<VocabularyWord[]> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Generate 5 distinct and useful Japanese vocabulary words suitable for JLPT ${level} level. 
      They should be words a student at this level should know.
      Focus on variety (verbs, nouns, adjectives).`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              word: { type: Type.STRING, description: "The Japanese word (Kanji if applicable)" },
              hiragana: { type: Type.STRING, description: "The reading in Hiragana" },
              romaji: { type: Type.STRING, description: "The Romaji reading" },
              meaning: { type: Type.STRING, description: "Chinese meaning" },
              exampleJP: { type: Type.STRING, description: "A simple example sentence in Japanese using the word" },
              exampleCN: { type: Type.STRING, description: "Chinese translation of the example sentence" },
            },
            required: ["word", "hiragana", "romaji", "meaning", "exampleJP", "exampleCN"],
          },
        },
      },
    });

    if (response.text) {
      return JSON.parse(response.text) as VocabularyWord[];
    }
    return [];
  } catch (error) {
    console.error("Error generating vocabulary:", error);
    throw error;
  }
};

export const generateStory = async (level: JLPTLevel, topic?: string): Promise<Story> => {
  const topicPrompt = topic ? `about "${topic}"` : "about a random daily life situation";
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Write a short, engaging story (approx 150-200 characters) ${topicPrompt} suitable for a Japanese learner at JLPT ${level} level.
      
      After writing the story:
      1. Extract 3-5 key vocabulary words used in the text.
      2. Explain 1-2 key grammar points used in the text.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            contentJP: { type: Type.STRING, description: "The story content in Japanese" },
            contentCN: { type: Type.STRING, description: "Full Chinese translation of the story" },
            vocabulary: {
              type: Type.ARRAY,
              description: "List of key words from the story",
              items: {
                type: Type.OBJECT,
                properties: {
                  word: { type: Type.STRING, description: "The word in Kanji/Kana" },
                  reading: { type: Type.STRING, description: "Hiragana reading" },
                  meaning: { type: Type.STRING, description: "Chinese meaning" }
                },
                required: ["word", "reading", "meaning"]
              }
            },
            grammarPoints: {
              type: Type.ARRAY,
              description: "List of grammar points used",
              items: {
                type: Type.OBJECT,
                properties: {
                  pattern: { type: Type.STRING, description: "The grammar structure (e.g. ～てはいけない)" },
                  explanation: { type: Type.STRING, description: "Explanation in Chinese" }
                },
                required: ["pattern", "explanation"]
              }
            }
          },
          required: ["title", "contentJP", "contentCN", "vocabulary", "grammarPoints"],
        },
      },
    });

    if (response.text) {
      return JSON.parse(response.text) as Story;
    }
    throw new Error("No content generated");
  } catch (error) {
    console.error("Error generating story:", error);
    throw error;
  }
};

export const generateListeningChallenge = async (level: JLPTLevel, scenario: string): Promise<ListeningChallenge> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Create a Japanese listening comprehension exercise for JLPT ${level} based on the scenario: "${scenario}".
      1. Write a natural Japanese dialogue or monologue (approx 100-200 characters).
      2. Create ONE multiple-choice question (in Chinese) to test understanding.
      3. Provide 4 options (in Chinese).
      4. Identify the correct option index (0-3).
      5. Provide a brief explanation of the answer.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            scenario: { type: Type.STRING },
            scriptJP: { type: Type.STRING, description: "The Japanese transcript" },
            questionCN: { type: Type.STRING, description: "The question in Chinese" },
            options: { type: Type.ARRAY, items: { type: Type.STRING }, description: "4 possible answers" },
            correctOptionIndex: { type: Type.INTEGER, description: "Index of the correct answer (0-3)" },
            explanation: { type: Type.STRING, description: "Why the answer is correct" }
          },
          required: ["scenario", "scriptJP", "questionCN", "options", "correctOptionIndex", "explanation"],
        },
      },
    });

    if (response.text) {
      return JSON.parse(response.text) as ListeningChallenge;
    }
    throw new Error("No content generated");
  } catch (error) {
    console.error("Error generating listening challenge:", error);
    throw error;
  }
};

export const generateGrammarPoint = async (level: JLPTLevel): Promise<GrammarPoint> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Explain ONE important Japanese grammar point suitable for JLPT ${level}. 
      Return a structured response with the pattern, meaning, explanation, and examples.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            pattern: { type: Type.STRING, description: "The grammar structure (e.g. ～てはいけない)" },
            meaning: { type: Type.STRING, description: "Core meaning in Chinese" },
            explanation: { type: Type.STRING, description: "Detailed explanation of usage in Chinese" },
            exampleJP: { type: Type.STRING, description: "An example sentence in Japanese" },
            exampleCN: { type: Type.STRING, description: "Chinese translation of the example" },
          },
          required: ["pattern", "meaning", "explanation", "exampleJP", "exampleCN"],
        },
      },
    });

    if (response.text) {
      return JSON.parse(response.text) as GrammarPoint;
    }
    throw new Error("No content generated");
  } catch (error) {
    console.error("Error generating grammar point:", error);
    throw error;
  }
};

export const generateSpeech = async (text: string): Promise<string | undefined> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' }, // Female voice, clear for learning
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    return base64Audio;
  } catch (error) {
    console.error("Error generating speech:", error);
    throw error;
  }
};
import {
    GoogleGenerativeAI,
    GenerationConfig,
    HarmCategory,
    HarmBlockThreshold,
} from "@google/generative-ai";
import { LetterQuestion, NikkudQuestion, SentenceQuestion } from "../types";

const API_KEY = process.env.VITE_GEMINI_API_KEY || 'YOUR_GEMINI_API_KEY';

if (!API_KEY || API_KEY === 'YOUR_GEMINI_API_KEY') {
    throw new Error("VITE_GEMINI_API_KEY environment variable not set or is still the default placeholder.");
}

const genAI = new GoogleGenerativeAI(API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

const generationConfig: GenerationConfig = {
    responseMimeType: "application/json",
    temperature: 1,
};

const safetySettings = [
    {
        category: HarmCategory.HARM_CATEGORY_HARASSMENT,
        threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
    },
    {
        category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
        threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
    },
];

async function generate<T>(prompt: string, excludeWords: string[] = []): Promise<T> {
    const fullPrompt = `
        ${prompt}
        ${excludeWords.length > 0 ? `Do NOT use the following words or concepts: ${excludeWords.join(", ")}` : ''}
        (Seed: ${Math.random()})
    `;

    const result = await model.generateContent(fullPrompt, { ...safetySettings, ...generationConfig });
    const jsonString = result.response.text();
    return JSON.parse(jsonString) as T;
}

export const generateLetterQuestion = (excludeWords: string[] = []): Promise<LetterQuestion> => {
    const prompt = `
        Generate a simple Hebrew letter identification question for a young child.
        The JSON response must conform to this schema:
        {
            "type": "object",
            "properties": {
                "options": { "type": "array", "items": { "type": "string" } },
                "correctAnswer": { "type": "string" },
                "imageDescription": { "type": "string" }
            },
            "required": ["options", "correctAnswer", "imageDescription"]
        }
        Provide 4 options, one of which is the correct answer. The imageDescription should be a simple, visually distinct object or animal. Example: "A big red apple". The correct answer is the first letter of the word describing the image.
    `;
    return generate<LetterQuestion>(prompt, excludeWords);
};

export const generateNikkudQuestion = (excludeWords: string[] = []): Promise<NikkudQuestion> => {
    const prompt = `
        Generate a simple Hebrew Nikkud (vowel) identification question for a child.
        The JSON response must conform to this schema:
        {
            "type": "object",
            "properties": {
                "sentence": { "type": "string" },
                "options": { "type": "array", "items": { "type": "string" } },
                "correctAnswer": { "type": "string" },
                "imageDescription": { "type": "string" }
            },
            "required": ["sentence", "options", "correctAnswer", "imageDescription"]
        }
        The 'sentence' should be a short Hebrew phrase with one word presented without Nikkud (e.g., "ילד אכל תפוח").
        The 'options' should be four versions of that word with different Nikkud. One must be correct.
        The 'correctAnswer' is the correctly vocalized word.
        The 'imageDescription' should describe the sentence.
    `;
    return generate<NikkudQuestion>(prompt, excludeWords);
};

export const generateSentenceQuestion = (excludeWords: string[] = []): Promise<SentenceQuestion> => {
    const prompt = `
        Generate a simple Hebrew sentence construction game for a child from 3-4 words.
        The JSON response must conform to this schema:
        {
            "type": "object",
            "properties": {
                "sentenceParts": { "type": "array", "items": { "type": "string" } },
                "correctOrder": { "type": "array", "items": { "type": "string" } },
                "imageDescription": { "type": "string" }
            },
            "required": ["sentenceParts", "correctOrder", "imageDescription"]
        }
        'sentenceParts' is a shuffled array of words. 'correctOrder' is the array of words in the correct order to form a logical sentence.
        The 'imageDescription' should be a simple visual description of the final sentence.
    `;
    return generate<SentenceQuestion>(prompt, excludeWords);
};
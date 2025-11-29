/**
 * @fileoverview Gemini AI Service for Meme Caption Generation
 *
 * This service integrates with Google's Gemini AI API to analyze images
 * and generate contextually relevant, humorous meme captions targeted
 * at Indian tech students, specifically MIT-WPU students in Pune.
 *
 * @module services/geminiService
 */

import { GoogleGenAI } from "@google/genai";
import { MemeResponse } from "../types";

/**
 * Gemini model identifier for image analysis and text generation.
 * Using the flash-image variant for optimal performance with visual content.
 */
const MODEL_NAME = "gemini-2.5-flash-image";

/**
 * Custom Error Class for Meme Generation Failures
 *
 * Extends the native Error class with additional properties to provide
 * detailed error information for better error handling and user feedback.
 *
 * @extends Error
 */
export class MemeGenerationError extends Error {
  /** Indicates if the error is due to API rate limiting */
  public isRateLimited: boolean;

  /** Number of seconds to wait before retrying (if provided by API) */
  public retryAfterSeconds: number | null;

  /** Indicates if the daily quota has been exhausted */
  public isQuotaExceeded: boolean;

  /** Human-readable error message suitable for display to users */
  public userMessage: string;

  /**
   * Creates a new MemeGenerationError instance.
   * @param message - Technical error message for debugging
   * @param options - Additional error metadata
   */
  constructor(
    message: string,
    options: {
      isRateLimited?: boolean;
      retryAfterSeconds?: number | null;
      isQuotaExceeded?: boolean;
      userMessage?: string;
    } = {}
  ) {
    super(message);
    this.name = "MemeGenerationError";
    this.isRateLimited = options.isRateLimited ?? false;
    this.retryAfterSeconds = options.retryAfterSeconds ?? null;
    this.isQuotaExceeded = options.isQuotaExceeded ?? false;
    this.userMessage =
      options.userMessage ?? "Failed to generate meme. Please try again.";
  }
}

/**
 * Parses API errors and converts them to user-friendly MemeGenerationError instances.
 *
 * Analyzes error strings to detect specific error types:
 * - Rate limiting (HTTP 429, RESOURCE_EXHAUSTED)
 * - Authentication failures (HTTP 401, UNAUTHENTICATED)
 * - Network connectivity issues
 *
 * @param error - The raw error object from the API call
 * @returns A MemeGenerationError with appropriate user messaging
 */
const parseApiError = (error: unknown): MemeGenerationError => {
  const errorStr = String(error);

  /** Handle rate limit and quota exceeded errors */
  if (
    errorStr.includes("429") ||
    errorStr.includes("RESOURCE_EXHAUSTED") ||
    errorStr.includes("quota")
  ) {
    /** Attempt to extract retry delay from error response */
    const retryMatch =
      errorStr.match(/retry\s*(?:in|after)?\s*([\d.]+)s/i) ||
      errorStr.match(/retryDelay["']?:\s*["']?([\d.]+)s/i);
    const retrySeconds = retryMatch
      ? Math.ceil(parseFloat(retryMatch[1]))
      : null;

    /** Distinguish between daily quota exhaustion and per-minute rate limits */
    const isDailyQuota =
      errorStr.includes("PerDay") || errorStr.includes("limit: 0");

    let userMessage: string;
    if (isDailyQuota) {
      userMessage =
        "⚠️ API quota exhausted for today. Free tier limit reached. Please try again tomorrow..";
    } else if (retrySeconds) {
      userMessage = `⏳ Rate limited! Too many requests. Please wait ${retrySeconds} seconds and try again.`;
    } else {
      userMessage =
        "⚠️ API quota exceeded. Please wait a moment and try again, or check your API plan.";
    }

    return new MemeGenerationError(errorStr, {
      isRateLimited: true,
      retryAfterSeconds: retrySeconds,
      isQuotaExceeded: isDailyQuota,
      userMessage,
    });
  }

  /** Handle authentication and API key errors */
  if (
    errorStr.includes("API_KEY") ||
    errorStr.includes("401") ||
    errorStr.includes("UNAUTHENTICATED")
  ) {
    return new MemeGenerationError(errorStr, {
      userMessage:
        "🔑 Invalid or missing API key. Please check your API_KEY configuration.",
    });
  }

  /** Handle network connectivity errors */
  if (
    errorStr.includes("fetch") ||
    errorStr.includes("network") ||
    errorStr.includes("ENOTFOUND")
  ) {
    return new MemeGenerationError(errorStr, {
      userMessage:
        "🌐 Network error. Please check your internet connection and try again.",
    });
  }

  /** Return generic error for unrecognized error types */
  return new MemeGenerationError(errorStr, {
    userMessage:
      "❌ Failed to generate meme. Please try again or use a different image.",
  });
};

/**
 * Converts a File object to a Gemini-compatible inline data format.
 *
 * Reads the file as a base64-encoded data URL and extracts the raw
 * base64 data for inclusion in the API request.
 *
 * @param file - The image file to convert
 * @returns Promise resolving to an object with base64 data and MIME type
 */
const fileToGenerativePart = async (
  file: File
): Promise<{ inlineData: { data: string; mimeType: string } }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      /** Extract base64 data by removing the data URL prefix */
      const base64Data = base64String.split(",")[1];
      resolve({
        inlineData: {
          data: base64Data,
          mimeType: file.type,
        },
      });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

/**
 * Generates meme captions for an uploaded image using Google Gemini AI.
 *
 * Sends the image to Gemini with a carefully crafted prompt that generates
 * contextually relevant, humorous captions in the classic meme format
 * (top text + bottom text).
 *
 * The prompt is tailored for Indian tech students, particularly those from
 * MIT-WPU Pune, incorporating themes like attendance struggles, placement
 * season, and developer humor.
 *
 * @param imageFile - The image file to analyze and generate captions for
 * @param previousMeme - Optional previous response to avoid duplicate captions on regeneration
 * @returns Promise resolving to a MemeResponse with topText and bottomText
 * @throws MemeGenerationError on API failures with user-friendly messaging
 *
 * @example
 * const meme = await generateMemeCaption(imageFile);
 * console.log(meme.topText, meme.bottomText);
 */
export const generateMemeCaption = async (
  imageFile: File,
  previousMeme?: MemeResponse | null
): Promise<MemeResponse> => {
  /** Retrieve API key from environment variables */
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API_KEY environment variable is not set.");
  }

  /** Initialize Google Generative AI client */
  const ai = new GoogleGenAI({ apiKey });

  try {
    /** Convert image file to base64 format for API consumption */
    const imagePart = await fileToGenerativePart(imageFile);

    /**
     * AI Prompt Configuration
     *
     * Instructs the model to adopt the persona of an MIT-WPU student
     * and generate meme captions with specific themes and constraints.
     */
    const prompt = `
      You are a cynical, witty engineering student or graduate from **MIT World Peace University (MIT-WPU)** in Pune, India. 
      Analyze the provided image and turn it into a hilarious, relatable meme for Indian tech students.

      **MANDATORY THEMES (Mix & Match):**
      1. **MIT-WPU Specifics**: The irony of "Peace" vs academic stress, the nightmare of **80% mandatory attendance**, and paying premium fees for "campus vibes".
      2. **Placement War**: **B-Tech** students getting all the offers while **MCA/MSc** students get ignored or offered support roles.
      3. **The Struggle**: Mass recruiters ghosting, companies asking for 5 years experience from freshers, and the pressure of the "Package".
      4. **Pune Tech Life**: Hinjewadi traffic jams, surviving on chai/sutta, and coding assignments due at 11:59 PM.
      5. **General Dev Humor**: Bugs in production, Stack Overflow dependency, and Java vs Python wars.

      **Instructions:**
      1. Create a "topText" (setup) and "bottomText" (punchline).
      2. The text MUST be related to the visual content but twisted into the context of a Pune/MIT-WPU student.
      3. **Length Constraints**: Top text ≤ 30 chars. Bottom text ≤ 50 chars. Extremely short, concise, and accurate.
      4. DO NOT provide an explanation.
      5. Return ONLY valid JSON.
      
      ${
        previousMeme
          ? `IMPORTANT: Do NOT use the same joke as the previous attempt: "${previousMeme.topText} ${previousMeme.bottomText}". Generate a completely different angle.`
          : ""
      }

      Output example:
      {
        "topText": "79% ATTENDANCE",
        "bottomText": "YOU SHALL NOT PASS"
      }
    `;

    /** Send request to Gemini API with image and prompt */
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: {
        parts: [imagePart, { text: prompt }],
      },
      config: {
        temperature: 1.0,
      },
    });

    let text = response.text;
    if (!text) throw new Error("No response from Gemini.");

    /** Remove markdown code block formatting if present */
    text = text
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();

    /** Extract JSON object from response using regex for robustness */
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      text = jsonMatch[0];
    }

    /** Parse and return the meme response object */
    return JSON.parse(text) as MemeResponse;
  } catch (error) {
    console.error("Error generating meme:", error);
    throw parseApiError(error);
  }
};

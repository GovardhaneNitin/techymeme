/**
 * @fileoverview Type Definitions for TechyMeme Application
 *
 * Contains all TypeScript interfaces and enums used throughout
 * the application for type safety and code documentation.
 *
 * @module types
 */

/**
 * Response structure from the Gemini AI meme caption generation.
 * Contains the classic meme format with top and bottom text.
 */
export interface MemeResponse {
  /** Setup text displayed at the top of the meme */
  topText: string;

  /** Punchline text displayed at the bottom of the meme */
  bottomText: string;
}

/**
 * Application State Machine States
 *
 * Represents the different stages of the meme generation workflow:
 * - IDLE: Waiting for user input (upload or generate)
 * - ANALYZING: Processing image with AI (loading state)
 * - SUCCESS: Meme generated successfully
 * - ERROR: Generation failed
 */
export enum AppState {
  /** Initial state - waiting for image upload or ready to generate */
  IDLE = "IDLE",

  /** Loading state - AI is analyzing the image */
  ANALYZING = "ANALYZING",

  /** Success state - meme has been generated */
  SUCCESS = "SUCCESS",

  /** Error state - generation failed */
  ERROR = "ERROR",
}

/**
 * Main data structure for meme generation workflow.
 * Tracks the uploaded image and generated caption data.
 */
export interface MemeData {
  /** Original uploaded image file (used for API submission) */
  imageFile: File | null;

  /** Base64 data URL of the image (used for preview and canvas rendering) */
  imageSrc: string | null;

  /** AI-generated meme captions (populated after successful generation) */
  generatedMeme: MemeResponse | null;
}

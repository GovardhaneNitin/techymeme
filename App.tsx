/**
 * @fileoverview TechyMeme - AI-Powered Meme Generator Application
 *
 * Main application component that handles the complete meme generation workflow:
 * - Image upload via drag-and-drop or file selection
 * - AI-powered caption generation using Google Gemini
 * - Canvas-based meme rendering with classic meme styling
 * - Download functionality for generated memes
 *
 * @author Nitin Govardhane
 */

import React, { useState, useRef, useEffect } from "react";
import {
  generateMemeCaption,
  MemeGenerationError,
} from "./services/geminiService";
import { AppState, MemeData } from "./types";
import Button from "./components/Button";

/**
 * Simulated terminal log messages displayed during meme generation.
 * Creates a fun, developer-themed loading experience.
 */
const TERMINAL_LOGS = [
  "> importing humor_module...",
  "> analyzing pixels...",
  "> detecting legacy code in background...",
  "> optimizing punchlines...",
  "> resolving merge conflicts in joke...",
  "> compiling meme.v1.0...",
];

/**
 * Main Application Component
 *
 * Manages the entire meme generation lifecycle through a state machine pattern.
 * States: IDLE (upload/preview) -> ANALYZING (loading) -> SUCCESS/ERROR
 */
const App: React.FC = () => {
  /** Current application state controlling which UI view is rendered */
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);

  /** Stores uploaded image file, base64 source, and generated meme captions */
  const [memeData, setMemeData] = useState<MemeData>({
    imageFile: null,
    imageSrc: null,
    generatedMeme: null,
  });

  /** Terminal-style log messages shown during generation */
  const [logs, setLogs] = useState<string[]>([]);

  /** User-friendly error message displayed on failure */
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  /** Reference to the canvas element for meme rendering and export */
  const canvasRef = useRef<HTMLCanvasElement>(null);

  /**
   * Prevents default browser behavior during drag-over events.
   * Required for custom drop zone functionality.
   * @param e - React drag event
   */
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  /**
   * Handles file drop events on the upload zone.
   * Extracts the first dropped file and passes it for processing.
   * @param e - React drag event containing dropped files
   */
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  /**
   * Handles file selection from the native file input element.
   * @param e - Input change event containing selected files
   */
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  /**
   * Validates and processes the uploaded image file.
   * Converts the file to a base64 data URL for preview and API submission.
   * @param file - The image file to process
   */
  const handleFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setErrorMsg("Error: Invalid file type. Expected mime-type: image/*");
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      setMemeData({
        imageFile: file,
        imageSrc: e.target?.result as string,
        generatedMeme: null,
      });
      setAppState(AppState.IDLE);
      setErrorMsg(null);
    };
    reader.readAsDataURL(file);
  };

  /**
   * Initiates the AI meme caption generation process.
   * Displays animated terminal logs while waiting for the API response.
   * @param regenerate - If true, passes the previous meme to avoid duplicate captions
   */
  const handleGenerate = async (regenerate: boolean = false) => {
    if (!memeData.imageFile) return;

    setAppState(AppState.ANALYZING);
    setLogs([]);
    let logIndex = 0;

    /** Interval timer for displaying sequential terminal log messages */
    const interval = setInterval(() => {
      if (logIndex < TERMINAL_LOGS.length) {
        setLogs((prev) => [...prev, TERMINAL_LOGS[logIndex]]);
        logIndex++;
      } else {
        clearInterval(interval);
      }
    }, 800);

    try {
      const previousMeme = regenerate ? memeData.generatedMeme : null;
      const response = await generateMemeCaption(
        memeData.imageFile,
        previousMeme
      );
      setMemeData((prev) => ({ ...prev, generatedMeme: response }));
      setAppState(AppState.SUCCESS);
    } catch (err) {
      console.error(err);
      setAppState(AppState.ERROR);

      if (err instanceof MemeGenerationError) {
        setErrorMsg(err.userMessage);
      } else {
        setErrorMsg(
          "RuntimeError: Failed to generate meme. Check API quota or network connection."
        );
      }
    } finally {
      clearInterval(interval);
    }
  };

  /**
   * Exports the rendered meme canvas as a PNG file.
   * Creates a temporary download link and triggers the browser download.
   */
  const handleDownload = () => {
    if (canvasRef.current) {
      const link = document.createElement("a");
      link.download = `techymeme-${Date.now()}.png`;
      link.href = canvasRef.current.toDataURL("image/png");
      link.click();
    }
  };

  /**
   * Resets the application to its initial state.
   * Clears all uploaded data, generated content, and error messages.
   */
  const handleReset = () => {
    setAppState(AppState.IDLE);
    setMemeData({ imageFile: null, imageSrc: null, generatedMeme: null });
    setLogs([]);
    setErrorMsg(null);
  };

  /**
   * Canvas Rendering Effect
   *
   * Renders the final meme image when generation succeeds.
   * Uses classic meme styling: Impact font, white text with black stroke,
   * top/bottom text positioning.
   *
   * Dependencies: Triggers when appState or memeData changes
   */
  useEffect(() => {
    if (
      appState === AppState.SUCCESS &&
      memeData.imageSrc &&
      memeData.generatedMeme &&
      canvasRef.current
    ) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      const img = new Image();

      img.onload = () => {
        /** Set canvas dimensions to match the source image */
        canvas.width = img.width;
        canvas.height = img.height;

        /** Draw the base image onto the canvas */
        ctx?.drawImage(img, 0, 0);

        if (!ctx) return;

        /**
         * Configure classic meme text styling:
         * - Bold Impact/Anton font
         * - White fill with black stroke for readability
         * - Responsive font size based on image width
         */
        const fontSize = Math.floor(img.width / 15);
        const lineHeight = fontSize * 1.1;

        ctx.font = `900 ${fontSize}px "Anton", Impact, sans-serif`;
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#000000";
        ctx.lineWidth = Math.max(2, Math.floor(fontSize / 15));
        ctx.textAlign = "center";
        ctx.lineJoin = "round";
        ctx.miterLimit = 2;

        const maxWidth = canvas.width * 0.95;
        const x = canvas.width / 2;
        const padding = fontSize * 0.5;

        /**
         * Splits text into multiple lines based on canvas width.
         * Prevents text overflow by word-wrapping.
         * @param text - The text to split into lines
         * @returns Array of text lines that fit within maxWidth
         */
        const getLines = (text: string) => {
          const upperText = text.toUpperCase();
          const words = upperText.split(" ");
          let line = "";
          const lines: string[] = [];

          for (let n = 0; n < words.length; n++) {
            const testLine = line + words[n] + " ";
            const metrics = ctx.measureText(testLine);
            const testWidth = metrics.width;
            if (testWidth > maxWidth && n > 0) {
              lines.push(line);
              line = words[n] + " ";
            } else {
              line = testLine;
            }
          }
          lines.push(line);
          return lines;
        };

        /**
         * Renders text lines on the canvas with stroke and fill.
         * @param lines - Array of text lines to render
         * @param startY - Y-coordinate for the first line
         */
        const drawLines = (lines: string[], startY: number) => {
          lines.forEach((l, i) => {
            const drawY = startY + i * lineHeight;
            ctx.strokeText(l.trim(), x, drawY);
            ctx.fillText(l.trim(), x, drawY);
          });
        };

        /** Render top text anchored to the top of the image */
        if (memeData.generatedMeme?.topText) {
          ctx.textBaseline = "top";
          const lines = getLines(memeData.generatedMeme.topText);
          drawLines(lines, padding);
        }

        /** Render bottom text anchored to the bottom of the image */
        if (memeData.generatedMeme?.bottomText) {
          ctx.textBaseline = "top";
          const lines = getLines(memeData.generatedMeme.bottomText);
          const totalBlockHeight = lines.length * lineHeight;
          const startY = canvas.height - totalBlockHeight - padding;
          drawLines(lines, startY);
        }
      };
      img.src = memeData.imageSrc;
    }
  }, [appState, memeData]);

  /** Component JSX - Conditional rendering based on appState */
  return (
    <div className="min-h-screen bg-[#0d1117] text-[#c9d1d9] font-mono p-4 flex flex-col items-center">
      {/* Application Header with gradient title and tagline */}
      <header className="w-full max-w-4xl flex justify-between items-end border-b border-[#30363d] pb-4 mb-8">
        <div>
          <h1 className="text-3xl md:text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-[#f12711] to-[#f5af19]">
            TechyMeme_
          </h1>
          <p className="text-sm text-[#8b949e] mt-2">// Works on my machine™</p>
        </div>
      </header>

      {/* Main Content Area - Renders different views based on current state */}
      <main className="w-full max-w-2xl">
        {/* IDLE STATE: Image Upload Zone (shown when no image is loaded) */}
        {appState === AppState.IDLE && !memeData.imageSrc && (
          <div
            className="border-2 border-dashed border-[#30363d] rounded-lg p-12 flex flex-col items-center justify-center text-center transition-colors hover:border-[#f12711] hover:bg-[#161b22] group"
            onDragOver={handleDragOver}
            onDrop={handleDrop}
          >
            <div className="w-16 h-16 mb-4 text-[#8b949e] group-hover:text-[#f12711] transition-colors">
              <svg
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
            </div>
            <h3 className="text-xl font-bold mb-2">Upload Source Image</h3>
            <p className="text-[#8b949e] mb-6">
              Drag & drop or select a file to begin compilation
            </p>

            <input
              type="file"
              accept="image/*"
              className="hidden"
              id="file-upload"
              onChange={handleFileSelect}
            />
            <Button
              onClick={() => document.getElementById("file-upload")?.click()}
            >
              sudo select_file
            </Button>
          </div>
        )}

        {/* IDLE STATE: Image Preview (shown when image is loaded, ready to generate) */}
        {appState === AppState.IDLE && memeData.imageSrc && (
          <div className="bg-[#161b22] border border-[#30363d] rounded-lg p-6 shadow-xl">
            <div className="flex justify-between items-center mb-4">
              <span className="text-sm text-[#8b949e]">source.png</span>
              <button
                onClick={handleReset}
                className="text-xs text-error-red hover:underline"
              >
                [clear]
              </button>
            </div>
            <div className="relative aspect-video bg-[#0d1117] rounded border border-[#30363d] overflow-hidden mb-6 flex items-center justify-center">
              <img
                src={memeData.imageSrc}
                alt="Preview"
                className="max-h-[60vh] object-contain"
              />
            </div>
            <div className="flex justify-end">
              <Button onClick={() => handleGenerate(false)}>
                ./generate_meme.sh
              </Button>
            </div>
          </div>
        )}

        {/* ANALYZING STATE: Terminal-style loading animation */}
        {appState === AppState.ANALYZING && (
          <div className="bg-[#161b22] border border-[#30363d] rounded-lg p-6 font-mono">
            <div className="flex items-center gap-2 mb-4 border-b border-[#30363d] pb-2">
              <div className="w-3 h-3 rounded-full bg-error-red"></div>
              <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
              <div className="w-3 h-3 rounded-full bg-neon-green"></div>
              <span className="ml-2 text-xs text-[#8b949e]">
                terminal — bash — 80x24
              </span>
            </div>
            <div className="h-64 overflow-y-auto space-y-2 text-sm text-neon-green">
              {logs.map((log, i) => (
                <div key={i}>{log}</div>
              ))}
              <div className="animate-cursor-blink">_</div>
            </div>
          </div>
        )}

        {/* SUCCESS STATE: Generated meme display with action buttons */}
        {appState === AppState.SUCCESS && (
          <div className="flex flex-col items-center w-full">
            <div className="bg-[#161b22] border border-[#30363d] rounded-lg p-1 w-full mb-6 relative shadow-[0_0_50px_rgba(245,175,25,0.15)]">
              <canvas ref={canvasRef} className="w-full h-auto rounded" />
            </div>

            <div className="flex flex-col md:flex-row gap-4 w-full">
              <Button onClick={handleDownload} className="flex-1">
                git pull origin meme
              </Button>
              <Button
                onClick={() => handleGenerate(true)}
                variant="secondary"
                className="flex-1"
              >
                git commit --amend
              </Button>
              <Button variant="danger" onClick={handleReset} className="flex-0">
                rm -rf
              </Button>
            </div>
            <p className="mt-2 text-xs text-[#8b949e]">
              Tip: 'git commit --amend' generates a fresh caption.
            </p>
          </div>
        )}

        {/* ERROR STATE: Error message with retry option */}
        {appState === AppState.ERROR && (
          <div className="bg-[#161b22] border border-error-red rounded-lg p-6 text-center">
            <h2 className="text-error-red text-xl font-bold mb-2">
              FATAL ERROR
            </h2>
            <p className="text-[#8b949e] mb-6">
              {errorMsg || "An unknown error occurred in the mainframe."}
            </p>
            <Button variant="danger" onClick={() => setAppState(AppState.IDLE)}>
              retry --force
            </Button>
          </div>
        )}
      </main>

      {/* Application Footer - Credits */}
      <footer className="mt-12 text-[#8b949e] text-xs text-center">
        <p>Made with 💖 by Nitin Govardhane</p>
      </footer>
    </div>
  );
};

export default App;

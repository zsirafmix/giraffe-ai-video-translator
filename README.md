# Giraffe AI Video Translator

AI-powered cross-browser extension (Chrome, Firefox, Edge, Brave, Chromium, Opera, Vivaldi) for YouTube and YouTube Shorts subtitle extraction, context-aware AI translation, searchable transcript, and real-time AI voice dubbing.

## Features
- **Subtitle Extraction Engine**: VTT, SRT, XML, JSON3 parsing, HTML entity decoding, rolling caption deduplication.
- **AI Translation Engine**: OpenAI, Gemini, DeepL, LibreTranslate, Ollama, OpenAI-compatible local models with prompt-injection defense.
- **AI Dubbing & Audio Sync**: Web Speech API (free), Piper TTS (local), OpenAI TTS, ElevenLabs with Web Audio API sync and auto-ducking.
- **Searchable Transcript & Export**: Accent-insensitive search (<100ms) and export to TXT, SRT, VTT, JSON, CSV, Markdown, HTML.
- **Privacy by Design**: Local IndexedDB caching (Dexie), no telemetry, API keys never exposed to page scripts.

## Quick Start
```bash
npm install
npm test
./build.sh
```

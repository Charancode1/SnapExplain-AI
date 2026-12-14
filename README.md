# SnapExplain AI

**Complex ideas. Made simple.**  
Paste anything. Understand everything.

SnapExplain AI is a lightweight web app that translates complicated text—articles, technical jargon, legal clauses, or research—into clear, easy-to-understand explanations powered by the Google Gemini API.

## Features

- **Large text input area** with character counter and quick example loader
- **Three explanation modes**:
  - **Simple**: Everyday words and relatable analogies
  - **Beginner**: Step-by-step breakdown with key terms defined
  - **Detailed**: Thorough, structured explanation covering nuances
- **Clean output card** with formatted text and one-click **Copy**
- **Clear** button to reset the workspace
- **Loading animation** and clear **error handling**
- **Secure backend**: Gemini API key stays on the Express server via `.env`

## Tech Stack

- **Frontend**: React, Vite, Tailwind CSS, Lucide Icons
- **Backend**: Node.js, Express, Google Gen AI SDK (`@google/genai`)

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env` (if not already present) and add your Gemini API key:

```env
GEMINI_API_KEY=your_actual_gemini_api_key
PORT=3050
VITE_PORT=5180
GEMINI_MODEL=gemini-2.5-flash
```

You can get an API key from [Google AI Studio](https://aistudio.google.com/apikey).

### 3. Run in development

```bash
npm run dev
```

This starts both the Express backend (`http://localhost:3050`) and the Vite React frontend (`http://localhost:5180`). Open `http://localhost:5180` in your browser.

### 4. Production build

```bash
npm run build
npm start
```

## Project Structure

```text
├── server/
│   └── index.js                      # Express server & Gemini API integration
├── src/
│   ├── components/
│   │   └── ExplanationFormatter.jsx  # Clean text/list/bold formatter
│   ├── App.jsx                       # Main SnapExplain AI UI
│   ├── index.css                     # Tailwind CSS & subtle animations
│   └── main.jsx                      # React entry point
├── .env.example                      # Example environment variables
├── index.html                        # HTML entry point
├── package.json                      # Scripts & dependencies
└── vite.config.js                    # Vite + Tailwind + API proxy config
```

# Sarkari Form Sahayak (सरकारी फॉर्म सहायक)

An AI-powered assistant that helps Hindi-speaking Indian users understand and fill government forms.

## Features
1. **Photo/PDF Upload:** Upload government forms (JPG, PNG, PDF).
2. **Hindi+English OCR:** Uses Tesseract.js (hin+eng mode) to extract text.
3. **AI Form Analysis:** Uses Claude API to automatically identify the type of form and extract all fields.
4. **Hinglish Guidance:** Explains each form field in warm, simple Hinglish with examples.
5. **Document Checklist:** Shows a collapsible checklist of typically required documents.
6. **Progress Tracking:** Interactive input fields let users fill answers and see completeness in real-time.
7. **Reference Sheet Download:** Generates a PDF summary reference sheet using jsPDF.
8. **Helper Chat Widget:** Floating chat widget powered by Claude to ask specific questions about the form.
9. **Privacy First:** Uploaded documents are immediately deleted after OCR extraction is complete.

## Tech Stack
- **Frontend:** React 18 + Vite + Tailwind CSS (mobile-first, 48px+ touch targets).
- **Backend:** Node.js + Express.
- **OCR:** Tesseract.js.
- **PDF-to-Image:** pdf-to-png-converter (uses @napi-rs/canvas, no compiler toolchain required).
- **Database:** Node.js native `node:sqlite` module (requires Node 22.5+).
- **AI Engine:** Claude API (claude-sonnet-4-6-20250214).

## Setup instructions

1. Set your Anthropic API Key in `server/.env`:
   ```env
   ANTHROPIC_API_KEY=your_api_key_here
   PORT=3001
   ```

2. Run the application:
   ```bash
   npm run dev
   ```

3. Open the application:
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:3001/api/health`

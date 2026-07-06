const Tesseract = require('tesseract.js');

/**
 * Extract text from an image file using Tesseract.js OCR
 * Supports Hindi + English recognition
 * 
 * @param {string|Buffer} input - File path (string) or image buffer (Buffer) to process
 * @returns {Promise<{text: string, confidence: number, isLowQuality: boolean}>}
 */
async function extractText(input) {
  let worker = null;

  try {
    // Create worker with Hindi + English language support
    worker = await Tesseract.createWorker('hin+eng', 1, {
      errorHandler: (err) => {
        console.error('Tesseract Worker Error captured:', err);
      }
    });

    // Recognize text from the image
    const { data } = await worker.recognize(input);

    const text = data.text ? data.text.trim() : '';
    const confidence = Math.round(data.confidence || 0);
    const isLowQuality = confidence < 20;

    if (!text) {
      return {
        text: '',
        confidence: 0,
        isLowQuality: true,
        message: 'Form mein koi text nahi mila. Please clear photo upload karo.'
      };
    }

    return {
      text,
      confidence,
      isLowQuality,
      ...(isLowQuality && {
        message: `Photo clear nahi hai, dobara try karo achi roshni mein (OCR confidence: ${confidence}%)`
      })
    };
  } catch (error) {
    console.error('OCR Error:', error.message);
    return {
      text: '',
      confidence: 0,
      isLowQuality: true,
      message: 'OCR mein problem aa gayi. Photo dobara upload karo ya different format try karo.'
    };
  } finally {
    // Always terminate the worker to free resources
    if (worker) {
      try {
        await worker.terminate();
      } catch (e) {
        console.error('Worker terminate error:', e.message);
      }
    }
  }
}

module.exports = { extractText };

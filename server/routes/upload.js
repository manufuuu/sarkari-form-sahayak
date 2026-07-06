const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const { extractText } = require('../services/ocr');
const { convertPdfToImages } = require('../services/pdfConverter');
const { createSession, updateSession } = require('../services/db');

const router = express.Router();

// Configure multer storage (use /tmp in Firebase Cloud Functions read-only filesystem)
const isFirebase = !!process.env.FIREBASE_CONFIG;
const uploadsDir = isFirebase ? '/tmp' : path.join(__dirname, '..', 'uploads');

if (!isFirebase && !fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: uploadsDir,
  filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Allowed MIME types
const ALLOWED_MIMES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'application/pdf'
];

/**
 * POST /api/upload
 * Upload a government form image or PDF for OCR processing
 * 
 * Returns: { sessionId, text, confidence, isLowQuality }
 */
router.post('/', upload.single('formFile'), async (req, res) => {
  let uploadedFilePath = null;

  try {
    // Check if file was uploaded
    if (!req.file) {
      return res.status(400).json({
        error: 'Koi file upload nahi hui. Please form ki photo ya PDF select karo.',
        isLowQuality: true
      });
    }

    uploadedFilePath = req.file.path;

    // Validate file type
    if (!ALLOWED_MIMES.includes(req.file.mimetype)) {
      return res.status(400).json({
        error: 'Ye file type support nahi hai. Sirf JPG, PNG ya PDF upload karo.',
        isLowQuality: true
      });
    }

    // Generate session
    const sessionId = uuidv4();
    createSession(sessionId);

    let ocrResult;
    const isPdf = req.file.mimetype === 'application/pdf';

    if (isPdf) {
      // Convert PDF to images, then OCR each page
      console.log(`📄 PDF file received: ${req.file.originalname}`);
      const imageBuffers = await convertPdfToImages(uploadedFilePath);

      let combinedText = '';
      let totalConfidence = 0;
      let pageCount = 0;

      for (let i = 0; i < imageBuffers.length; i++) {
        console.log(`   🔍 OCR processing page ${i + 1}/${imageBuffers.length}...`);
        const pageResult = await extractText(imageBuffers[i]);
        if (pageResult.text) {
          combinedText += (combinedText ? '\n\n--- Page ' + (i + 1) + ' ---\n\n' : '') + pageResult.text;
          totalConfidence += pageResult.confidence;
          pageCount++;
        }
      }

      const avgConfidence = pageCount > 0 ? Math.round(totalConfidence / pageCount) : 0;
      ocrResult = {
        text: combinedText,
        confidence: avgConfidence,
        isLowQuality: avgConfidence < 20
      };

      if (ocrResult.isLowQuality) {
        ocrResult.message = `Photo clear nahi hai, dobara try karo achi roshni mein (OCR confidence: ${avgConfidence}%)`;
      }
    } else {
      // Direct image OCR
      console.log(`🖼️ Image file received: ${req.file.originalname}`);
      ocrResult = await extractText(uploadedFilePath);
    }

    // Check for empty text
    if (!ocrResult.text || ocrResult.text.trim().length === 0) {
      return res.status(200).json({
        sessionId,
        text: '',
        confidence: 0,
        isLowQuality: true,
        message: 'Form mein koi text nahi mila. Clear photo upload karo jismein text dikhta ho.'
      });
    }

    // Check low quality
    if (ocrResult.isLowQuality) {
      return res.status(200).json({
        sessionId,
        text: ocrResult.text,
        confidence: ocrResult.confidence,
        isLowQuality: true,
        message: ocrResult.message || 'Photo clear nahi hai, dobara try karo achi roshni mein'
      });
    }

    // Save OCR text to session
    updateSession(sessionId, { ocr_text: ocrResult.text });

    return res.status(200).json({
      sessionId,
      text: ocrResult.text,
      confidence: ocrResult.confidence,
      isLowQuality: false
    });

  } catch (error) {
    console.error('Upload route error:', error.message);
    return res.status(500).json({
      error: 'File process karne mein problem aa gayi. Dobara try karo.',
      details: error.message
    });
  } finally {
    // ALWAYS delete the uploaded file after processing
    if (uploadedFilePath && fs.existsSync(uploadedFilePath)) {
      try {
        fs.unlinkSync(uploadedFilePath);
        console.log('🗑️ Uploaded file deleted:', uploadedFilePath);
      } catch (e) {
        console.error('File delete error:', e.message);
      }
    }
  }
});

module.exports = router;

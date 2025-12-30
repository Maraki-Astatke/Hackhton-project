import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Lazy load pdfkit to avoid crashing if not installed
let PDFDocument = null;
let pdfkitLoaded = false;
let pdfkitError = null;

const loadPDFKit = async () => {
  if (pdfkitLoaded) {
    return PDFDocument;
  }
  
  try {
    // Try different import methods for pdfkit
    let pdfkitModule;
    try {
      pdfkitModule = await import('pdfkit');
    } catch (importError) {
      // If dynamic import fails, try require (for compatibility)
      try {
        const { createRequire } = await import('module');
        const require = createRequire(import.meta.url);
        pdfkitModule = require('pdfkit');
      } catch (requireError) {
        throw importError; // Throw original error
      }
    }
    
    // pdfkit exports differently in different versions
    PDFDocument = pdfkitModule.default || pdfkitModule.PDFDocument || pdfkitModule;
    
    if (!PDFDocument) {
      throw new Error('PDFDocument class not found in pdfkit module');
    }
    
    pdfkitLoaded = true;
    pdfkitError = null;
    return PDFDocument;
  } catch (error) {
    pdfkitError = error;
    console.error('⚠️  pdfkit import error:', error.message);
    console.error('⚠️  Full error:', error);
    console.warn('⚠️  PDF generation will be disabled. Please run: cd backend && npm install pdfkit');
    pdfkitLoaded = true; // Mark as loaded to avoid repeated attempts
    return null;
  }
};

// Ensure certificates directory exists
const certificatesDir = path.join(__dirname, '../uploads/certificates');
if (!fs.existsSync(certificatesDir)) {
  fs.mkdirSync(certificatesDir, { recursive: true });
}

/**
 * Generate a PDF certificate with white background matching the web view
 * @param {Object} certificateData - Certificate information
 * @param {string} certificateData.participantName - Name of the participant
 * @param {string} certificateData.hackathonName - Name of the hackathon
 * @param {string} certificateData.certificateType - Type of certificate (participation, achievement, winner)
 * @param {string} certificateData.achievementLevel - Achievement level (if applicable)
 * @param {string} certificateData.certificateNumber - Unique certificate number
 * @param {Date} certificateData.issuedAt - Issue date
 * @param {string} certificateData.organizerName - Name of the organizer
 * @returns {Promise<string>} - Path to the generated PDF file
 */
export const generateCertificatePDF = async (certificateData) => {
  // Try to load pdfkit if not already loaded
  const PDFDoc = await loadPDFKit();
  
  // Check if pdfkit is available
  if (!PDFDoc) {
    const errorMsg = pdfkitError 
      ? `PDF generation is not available. Error: ${pdfkitError.message}. Please run: cd backend && npm install pdfkit`
      : 'PDF generation is not available. Please install pdfkit: cd backend && npm install pdfkit';
    throw new Error(errorMsg);
  }

  return new Promise((resolve, reject) => {
    try {
      const {
        participantName,
        hackathonName,
        certificateType,
        achievementLevel,
        certificateNumber,
        issuedAt,
        organizerName
      } = certificateData;

      // Validate required fields
      if (!participantName) {
        throw new Error('Participant name is required');
      }
      if (!hackathonName) {
        throw new Error('Hackathon name is required');
      }
      if (!certificateType) {
        throw new Error('Certificate type is required');
      }
      if (!certificateNumber) {
        throw new Error('Certificate number is required');
      }
      if (!issuedAt) {
        throw new Error('Issue date is required');
      }

      console.log('Generating PDF with data:', {
        participantName,
        hackathonName,
        certificateType,
        certificateNumber
      });

      // Create PDF document (A4 size: 595 x 842 points)
      const doc = new PDFDoc({
        size: 'A4',
        layout: 'portrait', // Portrait orientation for white certificate
        margins: { top: 0, bottom: 0, left: 0, right: 0 }
      });
      
      // Set white background for entire page
      doc.rect(0, 0, 595, 842)
         .fillColor('#FFFFFF')
         .fill();

      // Generate filename (sanitize certificate number to avoid filesystem issues)
      const sanitizedCertNumber = String(certificateNumber).replace(/[^a-zA-Z0-9-_]/g, '-');
      const filename = `certificate-${sanitizedCertNumber}-${Date.now()}.pdf`;
      const filepath = path.join(certificatesDir, filename);
      
      console.log('Creating PDF file at:', filepath);
      const stream = fs.createWriteStream(filepath);
      doc.pipe(stream);

      // Certificate dimensions (A4 portrait: 595 x 842 points, minus margins)
      const width = 595 - 80; // 515 points usable width
      const height = 842 - 80; // 762 points usable height
      const startX = 40;
      const startY = 40;

      // White background
      doc.rect(startX, startY, width, height)
         .fillColor('#FFFFFF')
         .fill();

      // Light blue outer border
      doc.strokeColor('#93C5FD') // light-blue-300
         .lineWidth(8)
         .rect(startX, startY, width, height)
         .stroke();

      // Dashed light grey inner border
      doc.strokeColor('#D1D5DB') // gray-300
         .lineWidth(2)
         .dash(5, { space: 5 })
         .rect(startX + 20, startY + 20, width - 40, height - 40)
         .stroke()
         .undash();

      // Content area (inside the dashed border) - reduced bottom padding to minimize space
      const contentX = startX + 40;
      const contentY = startY + 40;
      const contentWidth = width - 80;
      const contentHeight = height - 140; // Reduced further to minimize bottom space

      // Top section - Icon and Title
      let currentY = contentY + 30;
      
      // Removed checkmark icon to avoid apostrophe rendering issue
      
      currentY += 20;

      // "CERTIFICATE" title
      doc.fontSize(42)
         .fillColor('#000000') // black
         .font('Helvetica-Bold')
         .text('CERTIFICATE', contentX, currentY, {
           align: 'center',
           width: contentWidth
         });

      currentY += 50;

      // Certificate type subtitle
      const typeLabel = certificateType === 'winner' ? 'WINNER CERTIFICATE' :
                       certificateType === 'achievement' ? 'ACHIEVEMENT CERTIFICATE' :
                       'PARTICIPATION CERTIFICATE';
      
      doc.fontSize(20)
         .fillColor('#000000')
         .font('Helvetica-Bold')
         .text(typeLabel, contentX, currentY, {
           align: 'center',
           width: contentWidth
         });

      currentY += 60;

      // Main certification text
      doc.fontSize(18)
         .fillColor('#000000')
         .font('Helvetica')
         .text('This is to certify that', contentX, currentY, {
           align: 'center',
           width: contentWidth
         });

      currentY += 40;

      // Participant name (in teal/cyan color)
      doc.fontSize(32)
         .fillColor('#14B8A6') // teal-500
         .font('Helvetica-Bold')
         .text(participantName, contentX, currentY, {
           align: 'center',
           width: contentWidth
         });

      currentY += 50;

      // Achievement level (if applicable)
      if (achievementLevel) {
        doc.fontSize(24)
           .fillColor('#14B8A6')
           .font('Helvetica-Bold')
           .text(achievementLevel, contentX, currentY, {
             align: 'center',
             width: contentWidth
           });
        currentY += 40;
      }

      // "has successfully participated in"
      doc.fontSize(18)
         .fillColor('#000000')
         .font('Helvetica')
         .text('has successfully participated in', contentX, currentY, {
           align: 'center',
           width: contentWidth
         });

      currentY += 40;

      // Hackathon name (in teal/cyan color)
      doc.fontSize(28)
         .fillColor('#14B8A6')
         .font('Helvetica-Bold')
         .text(hackathonName, contentX, currentY, {
           align: 'center',
           width: contentWidth
         });

      currentY += 60;

      // Horizontal line separator
      doc.strokeColor('#D1D5DB')
         .lineWidth(1)
         .moveTo(contentX, currentY)
         .lineTo(contentX + contentWidth, currentY)
         .stroke();

      currentY += 30;

      // Certificate details in three columns
      const colWidth = contentWidth / 3;
      const detailY = currentY;

      // Left column - Certificate Number
      doc.fontSize(12)
         .fillColor('#000000')
         .font('Helvetica-Bold')
         .text('Certificate Number', contentX, detailY, {
           width: colWidth
         });
      
      doc.fontSize(10)
         .fillColor('#000000')
         .font('Helvetica')
         .text(certificateNumber, contentX, detailY + 20, {
           width: colWidth
         });

      // Center column - Issue Date
      const issueDate = new Date(issuedAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });

      doc.fontSize(12)
         .fillColor('#000000')
         .font('Helvetica-Bold')
         .text('Issue Date', contentX + colWidth, detailY, {
           width: colWidth,
           align: 'center'
         });
      
      doc.fontSize(10)
         .fillColor('#000000')
         .font('Helvetica')
         .text(issueDate, contentX + colWidth, detailY + 20, {
           width: colWidth,
           align: 'center'
         });

      // Right column - Status
      doc.fontSize(12)
         .fillColor('#000000')
         .font('Helvetica-Bold')
         .text('Status', contentX + colWidth * 2, detailY, {
           width: colWidth,
           align: 'right'
         });
      
      doc.fontSize(10)
         .fillColor('#0999B3') // app teal color
         .font('Helvetica-Bold')
         .text('Verified', contentX + colWidth * 2, detailY + 20, {
           width: colWidth,
           align: 'right'
         });

      // Minimize space above and below button - remove white space
      const badgeHeight = 30;
      // Calculate actual bottom of detail section (headers at detailY, values at detailY+20)
      const detailSectionBottom = detailY + 25; // Very tight calculation of detail section bottom
      
      // Minimal space above button - almost no space
      const spaceAboveButton = 5; // Very minimal space above button
      const desiredButtonY = detailSectionBottom + spaceAboveButton;
      
      // Position button as close to bottom as possible - minimal space below
      const contentBottom = contentY + contentHeight;
      const minSpaceBelow = 5; // Very minimal space below button
      const maxButtonY = contentBottom - badgeHeight - minSpaceBelow;
      
      // Position button to minimize both spaces - use maxButtonY to minimize space below
      const badgeY = maxButtonY; // Always position at bottom to minimize space below

      // Verified Certificate badge/button (centered)
      const badgeWidth = 200;
      const badgeX = contentX + (contentWidth - badgeWidth) / 2;

      // Background for badge using #0999B3 color
      doc.rect(badgeX, badgeY, badgeWidth, badgeHeight)
         .fillColor('#0999B3') // teal-600 (app color)
         .fill();

      // Border using same color
      doc.strokeColor('#087692') // darker shade for border
         .lineWidth(2)
         .rect(badgeX, badgeY, badgeWidth, badgeHeight)
         .stroke();

      // Badge text
      doc.fontSize(12)
         .fillColor('#FFFFFF')
         .font('Helvetica-Bold')
         .text('Verified Certificate', badgeX, badgeY + 8, {
           width: badgeWidth,
           align: 'center'
         });

      // Finalize PDF
      doc.end();

      // Set up event handlers before ending the document
      stream.on('finish', () => {
        const relativePath = `/uploads/certificates/${filename}`;
        console.log('PDF file written successfully:', filepath);
        resolve(relativePath);
      });

      stream.on('error', (streamError) => {
        console.error('Stream error during PDF generation:', streamError);
        reject(new Error(`Failed to write PDF file: ${streamError.message}`));
      });

      doc.on('error', (docError) => {
        console.error('PDF document error:', docError);
        reject(new Error(`PDF generation error: ${docError.message}`));
      });

    } catch (error) {
      console.error('Error in PDF generation try block:', error);
      reject(error);
    }
  });
};


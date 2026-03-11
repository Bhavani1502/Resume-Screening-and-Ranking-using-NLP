# Resume Screening System - Setup Instructions

## The Problem
Some PDFs use **custom font encodings** that standard text extraction can't read. This appears as garbled characters like `◊2]G◊◊⊲0◊b◊e◊`. These PDFs require **OCR (Optical Character Recognition)** to extract text properly.

## Quick Setup

### 1. Install Python Dependencies
```bash
cd resume-screening-system/backend
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Install Tesseract OCR (Required for font-encoded PDFs)

#### Ubuntu/Debian:
```bash
sudo apt-get update
sudo apt-get install tesseract-ocr
```

#### macOS:
```bash
brew install tesseract
```

#### Windows:
1. Download installer: https://github.com/UB-Mannheim/tesseract/wiki
2. Install to `C:\Program Files\Tesseract-OCR` (or remember the path)
3. After installation, add this to your Python code:
   ```python
   import pytesseract
   pytesseract.pytesseract.pytesseract_cmd = r'C:\Program Files\Tesseract-OCR\tesseract.exe'
   ```

### 3. Start the Backend
```bash
cd resume-screening-system/backend
source venv/bin/activate
python app.py
# Should run on http://127.0.0.1:5000
```

### 4. Start the Frontend (in another terminal)
```bash
cd resume-screening-system/frontend
npm run dev
# Should open on http://localhost:5173
```

## How It Works Now

### Text Extraction Priority:
1. **pdfplumber** - Best for normal PDFs
   - Handles complex layouts, tables, columns
   
2. **pypdf** - Modern alternative
   - Good fallback if pdfplumber struggles
   
3. **PyPDF2** - Traditional library
   - Reliable but older
   
4. **OCR (Tesseract)** - For font-encoded PDFs
   - Converts PDF pages to images
   - Uses OCR to read text from images
   - Handles scanned resumes and custom fonts
   - Only runs if text extraction returns garbage

### Text Cleaning:
- Removes corrupted special characters
- Removes control characters
- Normalizes whitespace
- Fixes hyphenation breaks

## Testing

### Test with a Problem PDF:
```bash
curl -X POST http://127.0.0.1:5000/api/upload-resume \
  -F "file=@problematic_resume.pdf" \
  -F "candidate_name=Test User" \
  -F "email=test@example.com" \
  -F "job_id=1"
```

### Expected Output:
- First attempt: pdfplumber
- If garbage detected: pypdf
- If still garbage: PyPDF2
- If still garbage: OCR extraction
- Result: Clean, readable text ✓

### Backend Logs Show:
```
✓ pdfplumber: Clean text extracted
```
or
```
✗ pdfplumber: Text corrupted, trying next method...
✗ pypdf failed: ...
✗ PyPDF2 failed: ...
→ Attempting OCR as fallback...
✓ OCR extraction successful: 2500 total characters
```

## Troubleshooting

### "pytesseract or pdf2image not installed"
- Run: `pip install pytesseract pdf2image`

### "Tesseract-ocr is not installed or it's not in your PATH"
- **Ubuntu/Debian**: `sudo apt-get install tesseract-ocr`
- **macOS**: `brew install tesseract`
- **Windows**: Install from https://github.com/UB-Mannheim/tesseract/wiki and add to PATH

### "ModuleNotFoundError: No module named 'pdfplumber'"
- Run: `pip install pdfplumber chardet pypdf`
- Make sure venv is activated

### Still Seeing Garbled Text?
1. Check backend logs for errors
2. Ensure Tesseract is installed: `tesseract --version`
3. Try uploading a different PDF to test
4. Report the error from backend logs

## Performance Notes

- **Normal PDFs**: <100ms extraction (pdfplumber)
- **Complex PDFs**: <500ms extraction (pypdf)
- **Font-encoded PDFs**: 2-5 seconds (OCR on 3 pages)
- **Large resumes**: Processes first 3 pages for speed

## File Sizes

- Max upload: 25MB (configurable in frontend)
- Typical resume: 0.5-2MB
- After extraction: ~50-200KB text

## Architecture

```
Resume Upload
    ↓
pdfplumber ──→ Clean? ✓ Return
    ↓
  Garbage? Try pypdf ──→ Clean? ✓ Return
    ↓
  Garbage? Try PyPDF2 ──→ Clean? ✓ Return
    ↓
  Garbage? Try OCR ──→ Clean? ✓ Return
    ↓
  Failed? Return best attempt
```

## Next Steps

- ✓ Resume text extraction fixed
- ✓ Font encoding handling added
- ✓ OCR fallback implemented
- Future: Named entity extraction for fields (name, email, etc.)
- Future: Skill matching improvements

import fitz
import pytesseract
from PIL import Image
import io

# Check if tesseract is available
try:
    pytesseract.get_tesseract_version()
    print("Tesseract available")
except:
    print("Tesseract not available")

# Test with the first PDF
pdf_path = r"d:\Chunav_saathi_2\demo-data\costituents\2025-EROLLGEN-S10-152-FinalRoll-Revision1-ENG-1-WI.pdf"
doc = fitz.open(pdf_path)
print(f"Pages: {len(doc)}")

# Try OCR on first page
page = doc[0]
pix = page.get_pixmap(dpi=200)
img_data = pix.tobytes("png")
img = Image.open(io.BytesIO(img_data))
print(f"Image size: {img.size}")

# Try OCR
try:
    text = pytesseract.image_to_string(img)
    print(f"OCR text: {text[:1000]}")
except Exception as e:
    print(f"OCR error: {e}")
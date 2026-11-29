import fitz
import easyocr
import io
from PIL import Image

# Initialize EasyOCR reader for English
reader = easyocr.Reader(['en'])

# Test with the first PDF
pdf_path = r"d:\Chunav_saathi_2\demo-data\costituents\2025-EROLLGEN-S10-152-FinalRoll-Revision1-ENG-1-WI.pdf"
doc = fitz.open(pdf_path)
print(f"Pages: {len(doc)}")

# Try OCR on first 3 pages
for i in range(min(3, len(doc))):
    page = doc[i]
    pix = page.get_pixmap(dpi=300)
    img_data = pix.tobytes("png")
    img = Image.open(io.BytesIO(img_data))
    print(f"\n--- Page {i+1} ---")
    print(f"Image size: {img.size}")
    
    try:
        result = reader.readtext(img_data)
        for detection in result:
            text = detection[1]
            conf = detection[2]
            if conf > 0.5:
                print(f"  [{conf:.2f}] {text}")
    except Exception as e:
        print(f"OCR error: {e}")
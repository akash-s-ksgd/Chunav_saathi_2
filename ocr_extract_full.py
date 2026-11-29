import fitz
import easyocr
import io
import json
from PIL import Image

# Initialize EasyOCR reader for English
reader = easyocr.Reader(['en'])

# Test with the first PDF
pdf_path = r"d:\Chunav_saathi_2\demo-data\costituents\2025-EROLLGEN-S10-152-FinalRoll-Revision1-ENG-1-WI.pdf"
doc = fitz.open(pdf_path)
print(f"Pages: {len(doc)}")

all_voters = []

# Process all pages
for i in range(len(doc)):
    page = doc[i]
    pix = page.get_pixmap(dpi=300)
    img_data = pix.tobytes("png")
    
    print(f"Processing page {i+1}/{len(doc)}...")
    
    try:
        result = reader.readtext(img_data)
        page_voters = []
        
        for detection in result:
            text = detection[1].strip()
            conf = detection[2]
            if conf > 0.5 and len(text) > 2:
                page_voters.append({
                    "text": text,
                    "confidence": conf
                })
        
        all_voters.append({
            "page": i+1,
            "items": page_voters
        })
        
    except Exception as e:
        print(f"OCR error on page {i+1}: {e}")
        all_voters.append({
            "page": i+1,
            "items": [],
            "error": str(e)
        })

# Save raw OCR results
with open(r"d:\Chunav_saathi_2\demo-data\costituents\ocr_results_part1.json", "w", encoding="utf-8") as f:
    json.dump(all_voters, f, indent=2, ensure_ascii=False)

print(f"Saved OCR results for {len(all_voters)} pages")
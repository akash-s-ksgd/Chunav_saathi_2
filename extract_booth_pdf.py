import fitz
import re

# Test with the first PDF
pdf_path = r"d:\Chunav_saathi_2\demo-data\costituents\2025-EROLLGEN-S10-152-FinalRoll-Revision1-ENG-1-WI.pdf"
doc = fitz.open(pdf_path)
print(f"Pages: {len(doc)}")

for i, page in enumerate(doc[:5]):  # First 5 pages
    # Try to extract images and text
    text = page.get_text()
    images = page.get_images(full=True)
    print(f"\n--- Page {i+1} ---")
    print(f"Text length: {len(text)}")
    print(f"Images: {len(images)}")
    if text.strip():
        print(text[:2000])
    else:
        # Try extracting text with different flags
        text2 = page.get_text("text")
        print(f"Text (text flag): {text2[:500] if text2 else 'None'}")
        
        # Try dict
        text3 = page.get_text("dict")
        print(f"Blocks: {len(text3.get('blocks', []))}")
        for block in text3.get('blocks', [])[:3]:
            print(f"  Block: {block.get('type', 'unknown')}")
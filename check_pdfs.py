import fitz
import os

pdf_dir = r"d:\Chunav_saathi_2\demo-data\costituents"
pdf_files = [f for f in os.listdir(pdf_dir) if f.endswith('.pdf')]

for pdf_file in pdf_files:
    pdf_path = os.path.join(pdf_dir, pdf_file)
    doc = fitz.open(pdf_path)
    total_text = 0
    total_images = 0
    
    for page in doc:
        text = page.get_text()
        images = page.get_images(full=True)
        total_text += len(text)
        total_images += len(images)
    
    has_text = total_text > 100
    print(f"{pdf_file}: Pages={len(doc)}, Text chars={total_text}, Images={total_images}, Has text: {has_text}")
    
    # If it has text, show first page
    if has_text:
        first_page_text = doc[0].get_text()
        print(f"  First page preview: {first_page_text[:500]}")
        print()
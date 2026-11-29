import fitz
doc = fitz.open(r"d:\Chunav_saathi_2\demo-data\state_wise_data.pdf")
print(f"Pages: {len(doc)}")
for i, page in enumerate(doc):
    text = page.get_text()
    print(f"--- Page {i+1} ---")
    print(text[:5000])
import fitz
import json
import re

doc = fitz.open(r"d:\Chunav_saathi_2\demo-data\state_wise_data.pdf")

# Collect all text from all pages
all_text = ""
for i, page in enumerate(doc):
    text = page.get_text()
    all_text += text + "\n"

# State name mapping from the PDF to state codes
state_name_to_code = {
    "Andhra Pradesh": "AP",
    "Arunachal Pradesh": "AR", 
    "Assam": "AS",
    "Bihar": "BR",
    "Chhattisgarh": "CG",
    "Goa": "GA",
    "Gujarat": "GJ",
    "Haryana": "HR",
    "Himachal Pradesh": "HP",
    "Jharkhand": "JH",
    "Karnataka": "KA",
    "Kerala": "KL",
    "Madhya Pradesh": "MP",
    "Maharashtra": "MH",
    "Manipur": "MN",
    "Meghalaya": "ML",
    "Mizoram": "MZ",
    "Nagaland": "NL",
    "Odisha": "OD",
    "Punjab": "PB",
    "Rajasthan": "RJ",
    "Sikkim": "SK",
    "Tamil Nadu": "TN",
    "Telangana": "TS",
    "Tripura": "TR",
    "Uttarakhand": "UK",
    "Uttar Pradesh": "UP",
    "West Bengal": "WB",
    "Andaman & Nicobar Islands": "AN",
    "Chandigarh": "CH",
    "Dadra & Nagar Haveli and Daman & Diu": "DH",
    "Jammu and Kashmir": "JK",
    "Ladakh": "LA",
    "NCT OF Delhi": "DL",
    "Lakshadweep": "LD",
    "Puducherry": "PY",
}

# Parse the data
text = all_text

# Clean up the text - remove headers and footers
lines = [line.strip() for line in text.split('\n') if line.strip()]

# Filter out header/footer lines
filtered_lines = []
skip_keywords = [
    'ELECTION COMMISION', 'ELECTION COMMISSION', 'Number of polling stations',
    'Name of the State/UT', 'Sl.No.', 'GRAND TOTAL', 'General Electors',
    'Overseas Electors', 'Service Electors', 'Total number of electors',
    'DATA of NUMBER OF ELECTORS', 'AT THE TIME OF FINAL', 'PUBLICATION OF ELECTORAL',
    'ROLL W.R.T.', 'QUALIFYING DATE', 'Column 7+14', 'already included in',
    'ELECTORS, 2024', '(Column', 'ELECTORS, 2024'
]

for line in lines:
    skip = False
    for kw in skip_keywords:
        if kw.lower() in line.lower():
            skip = True
            break
    if not skip:
        filtered_lines.append(line)

# Now join and split by state names
clean_text = ' '.join(filtered_lines)

elector_data = {}

# Process each state
for state_name, state_code in state_name_to_code.items():
    idx = clean_text.find(state_name)
    if idx == -1:
        print(f"Warning: Could not find {state_name}")
        continue
    
    # Extract text after the state name
    after = clean_text[idx + len(state_name):]
    
    # Find the next 14 numbers (Indian format with commas)
    # Structure: pollingStations, genM, genF, genTG, genTotal, 
    #            overseasM, overseasF, overseasTG, overseasTotal,
    #            serviceM, serviceF, serviceTG, serviceTotal, totalElectors
    numbers = re.findall(r'[\d,]+', after)
    
    if len(numbers) >= 14:
        nums = [int(n.replace(',', '')) for n in numbers[:14]]
        
        elector_data[state_code] = {
            "stateId": state_code,
            "stateName": state_name,
            "pollingStations": nums[0],
            "generalElectors": {
                "male": nums[1],
                "female": nums[2],
                "thirdGender": nums[3],
                "total": nums[4],
            },
            "overseasElectors": {
                "male": nums[5],
                "female": nums[6],
                "thirdGender": nums[7],
                "total": nums[8],
            },
            "serviceElectors": {
                "male": nums[9],
                "female": nums[10],
                "thirdGender": nums[11],
                "total": nums[12],
            },
            "totalElectors": nums[13],
            "dataYear": 2024,
            "source": "Election Commission of India - Final Publication of Electoral Roll w.r.t. 01.01.2024 as qualifying date",
        }
        print(f"{state_code} ({state_name}): polling={nums[0]}, genTotal={nums[4]}, overseasTotal={nums[8]}, serviceTotal={nums[12]}, total={nums[13]}")
    else:
        print(f"Warning: Not enough numbers for {state_name} ({state_code}): found {len(numbers)}")

# Save to JSON
with open(r"d:\Chunav_saathi_2\demo-data\electors-2024.json", 'w', encoding='utf-8') as f:
    json.dump(elector_data, f, indent=2, ensure_ascii=False)

print(f"\nSaved {len(elector_data)} states to electors-2024.json")

# Verify totals
for code, data in elector_data.items():
    calc_total = data['generalElectors']['total'] + data['serviceElectors']['total']
    if calc_total != data['totalElectors']:
        print(f"MISMATCH {code}: calc={calc_total}, stored={data['totalElectors']}")
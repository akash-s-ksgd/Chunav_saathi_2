# Fix ChatOrb.tsx - remove broken styled-jsx
with open(r"d:\Chunav_saathi_2\src\components\fluid\ChatOrb.tsx", "r", encoding="utf-8") as f:
    content = f.read()

# Find and remove the broken <style jsx> block
import re
# Remove the style jsx block with the unclosed tag
pattern = r'\s*<style jsx>\{`[^`]*`\}'
content_fixed = re.sub(pattern, '', content, count=1)

# If the pattern didn't work, try removing lines with style jsx
if content_fixed == content:
    lines = content.split('\n')
    new_lines = []
    skip = False
    for line in lines:
        if '<style jsx>' in line:
            skip = True
            continue
        if skip and '}`' in line:
            skip = False
            continue
        if not skip:
            new_lines.append(line)
    content_fixed = '\n'.join(new_lines)

with open(r"d:\Chunav_saathi_2\src\components\fluid\ChatOrb.tsx", "w", encoding="utf-8") as f:
    f.write(content_fixed)

print(f"Fixed ChatOrb.tsx: {len(content)} -> {len(content_fixed)} chars")
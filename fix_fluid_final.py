# Final fixes for fluid components
import os

FLUID_DIR = r"d:\Chunav_saathi_2\src\components\fluid"

# ── Fix ChatOrb.tsx ──
chatorb_path = os.path.join(FLUID_DIR, "ChatOrb.tsx")
with open(chatorb_path, "r", encoding="utf-8") as f:
    content = f.read()

# Fix useRef initial value
content = content.replace(
    "const rafRef = useRef<number>();",
    "const rafRef = useRef<number>(undefined as unknown as number);"
)

# Fix duplicate attributes on button - remove the duplicate aria-label and aria-expanded
# The button has: aria-label, aria-expanded, onMouseEnter, onMouseLeave, aria-label, aria-expanded, aria-live
# Remove the second set
lines = content.split('\n')
new_lines = []
seen_aria_label = 0
seen_aria_expanded = 0
for line in lines:
    if 'aria-label="Open chat assistant"' in line:
        seen_aria_label += 1
        if seen_aria_label > 1:
            continue  # Skip duplicate
    if 'aria-expanded={isOpen}' in line and 'aria-label=' not in line:
        seen_aria_expanded += 1
        if seen_aria_expanded > 1:
            continue  # Skip duplicate
    new_lines.append(line)

content = '\n'.join(new_lines)

with open(chatorb_path, "w", encoding="utf-8") as f:
    f.write(content)
print("ChatOrb.tsx final fix applied")

# ── Fix MotionLevelProvider.tsx comparison logic ──
mlp_path = os.path.join(FLUID_DIR, "MotionLevelProvider.tsx")
with open(mlp_path, "r", encoding="utf-8") as f:
    content = f.read()

# Show the problematic section for debugging
lines = content.split('\n')
for i, line in enumerate(lines[135:150], start=136):
    print(f"  Line {i}: {line}")

# The issue is in useFluidQuality - after checking level === 'off', TS narrows level
# to 'reduced' | 'full', then comparing with 'off' fails
# Fix: use a different approach - check quality directly
content = content.replace(
    """export function useFluidQuality(component: string): 'full' | 'reduced' | 'off' {
  const { level, prefersReducedMotion, saveData } = useMotionLevel();

  if (level === 'off') return 'off';
  if (prefersReducedMotion) return 'off';

  if (component === 'webgl') {
    if (level === 'full') return 'full';
    return 'off';
  }

  if (component === 'svg') {
    if (level === 'full') return 'full';
    if (level === 'reduced') return 'reduced';
    return 'off';
  }

  // CSS animations always available unless off
  if (level === 'off') return 'off';
  return level === 'full' ? 'full' : 'reduced';
}""",
    """export function useFluidQuality(component: string): 'full' | 'reduced' | 'off' {
  const motion = useMotionLevel();
  const levelValue = motion.level as string;
  const prefersReduced = motion.prefersReducedMotion;

  if (levelValue === 'off' || prefersReduced) return 'off';

  if (component === 'webgl') {
    return levelValue === 'full' ? 'full' : 'off';
  }

  if (component === 'svg') {
    return levelValue === 'full' ? 'full' : 'reduced';
  }

  // CSS animations
  return levelValue === 'full' ? 'full' : 'reduced';
}"""
)

with open(mlp_path, "w", encoding="utf-8") as f:
    f.write(content)
print("MotionLevelProvider.tsx final fix applied")
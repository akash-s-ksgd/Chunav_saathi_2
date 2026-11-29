# Fix all fluid component errors
import re
import os

FLUID_DIR = r"d:\Chunav_saathi_2\src\components\fluid"

# ── Fix ChatOrb.tsx (duplicate function + duplicate attributes) ──
chatorb_path = os.path.join(FLUID_DIR, "ChatOrb.tsx")
with open(chatorb_path, "r", encoding="utf-8") as f:
    content = f.read()

# Remove the duplicate wrapper at the bottom
# Find: export default function ChatOrb({ ... }: ChatOrbProps) { return <ChatOrb ... />; }
# Replace with just: export default ChatOrb;
content = re.sub(
    r"export default function ChatOrb\(\{[^}]*\}: ChatOrbProps\) \{\s*return <ChatOrb[^/]*/>;\s*\}",
    "export default ChatOrb;",
    content,
    flags=re.DOTALL,
)

# Remove duplicate aria-label and aria-expanded on the button
content = re.sub(
    r'(\s+aria-label="Open chat assistant"\s+aria-expanded=\{isOpen\})(\s+aria-label=")',
    r"\2",
    content,
)

with open(chatorb_path, "w", encoding="utf-8") as f:
    f.write(content)
print("ChatOrb.tsx fixed")

# ── Fix LiquidDivider.tsx (useRef initial value) ──
divider_path = os.path.join(FLUID_DIR, "LiquidDivider.tsx")
with open(divider_path, "r", encoding="utf-8") as f:
    content = f.read()

content = content.replace(
    "const rafRef = useRef<number>();",
    "const rafRef = useRef<number>(undefined as unknown as number);"
)

with open(divider_path, "w", encoding="utf-8") as f:
    f.write(content)
print("LiquidDivider.tsx fixed")

# ── Fix MotionLevelProvider.tsx ──
mlp_path = os.path.join(FLUID_DIR, "MotionLevelProvider.tsx")
with open(mlp_path, "r", encoding="utf-8") as f:
    content = f.read()

# Fix 1: Rename the second setLevel to updateLevel
content = content.replace(
    "  const setLevel = useCallback((newLevel: MotionLevel) => {\n    setLevel(newLevel);",
    "  const updateLevel = useCallback((newLevel: MotionLevel) => {\n    setLevelState(newLevel);"
)
# Also rename the state setter
content = content.replace(
    "  const [level, setLevel] = useState<MotionLevel>(defaultLevel);",
    "  const [level, setLevelState] = useState<MotionLevel>(defaultLevel);"
)
# Fix reference in the saved preference loader
content = content.replace(
    "      setLevel(saved);\n    }\n  }, []);",
    "      setLevelState(saved);\n    }\n  }, []);"
)
# Fix auto-detect reference
content = content.replace(
    "    if (tier === 'off') setLevel('off');\n    else if (tier === 'reduced' && defaultLevel === 'full') setLevel('reduced');\n    else if (tier === 'full') setLevel('full');",
    "    if (tier === 'off') setLevelState('off');\n    else if (tier === 'reduced' && defaultLevel === 'full') setLevelState('reduced');\n    else if (tier === 'full') setLevelState('full');"
)

# Fix 2: Comparison logic (line 141) - remove the comparison that has no overlap
content = content.replace(
    "  if (level === 'off' || prefersReducedMotion) return 'off';",
    "  if (level === 'off') return 'off';\n  if (prefersReducedMotion) return 'off';"
)

# Fix 3: withFluidQuality - remove componentType prop access
content = content.replace(
    "    const quality = useFluidQuality(props.componentType || componentType);",
    "    const quality = useFluidQuality(componentType as any);"
)
# Fix componentType type
content = content.replace(
    "  componentType: 'webgl' | 'svg' | 'css',",
    "  componentType: string,"
)
# Fix useFluidQuality signature
content = content.replace(
    "export function useFluidQuality(component: 'webgl' | 'svg' | 'css'): 'full' | 'reduced' | 'off' {",
    "export function useFluidQuality(component: string): 'full' | 'reduced' | 'off' {"
)

# Fix 4: Export the MotionLevel type
content = content.replace(
    "type MotionLevel = 'off' | 'reduced' | 'full';",
    "export type MotionLevel = 'off' | 'reduced' | 'full';"
)
# Also export MotionLevelContextValue
content = content.replace(
    "interface MotionLevelContextValue {",
    "export interface MotionLevelContextValue {"
)

# Export setLevel using the wrapper name in value
content = content.replace(
    "  const value = {\n    level,\n    setLevel,\n    prefersReducedMotion,\n    prefersContrast,\n    saveData,\n  };",
    "  const value = {\n    level,\n    setLevel: updateLevel,\n    prefersReducedMotion,\n    prefersContrast,\n    saveData,\n  };"
)

with open(mlp_path, "w", encoding="utf-8") as f:
    f.write(content)
print("MotionLevelProvider.tsx fixed")

# ── Fix ThemeSplash.tsx (duplicate function) ──
theme_path = os.path.join(FLUID_DIR, "ThemeSplash.tsx")
with open(theme_path, "r", encoding="utf-8") as f:
    content = f.read()

# Remove the duplicate wrapper at the bottom
content = re.sub(
    r"export default function ThemeSplash\(\) \{\s*return null; // Wrapper component\s*\}",
    "export default ThemeSplash;",
    content,
)

with open(theme_path, "w", encoding="utf-8") as f:
    f.write(content)
print("ThemeSplash.tsx fixed")

# ── Fix index.ts ──
index_path = os.path.join(FLUID_DIR, "index.ts")
with open(index_path, "r", encoding="utf-8") as f:
    content = f.read()

# Fix MotionLevel import - use type import
content = content.replace(
    """export {
  MotionLevelProvider,
  useMotionLevel,
  useFluidQuality,
  withFluidQuality,
  type MotionLevel,
  type MotionLevelContextValue,
} from './MotionLevelProvider';""",
    """export { MotionLevelProvider } from './MotionLevelProvider';
export { useMotionLevel } from './MotionLevelProvider';
export { useFluidQuality } from './MotionLevelProvider';
export { withFluidQuality } from './MotionLevelProvider';
export type { MotionLevel } from './MotionLevelProvider';
export type { MotionLevelContextValue } from './MotionLevelProvider';"""
)

# Remove the types re-export since we don't have a types file
content = content.replace(
    """// Re-export types
export type {
  LiquidFillProps,
  LiquidDividerProps,
  ThemeSplashProps,
  ChatOrbProps,
} from './types';

""",
    ""
)

with open(index_path, "w", encoding="utf-8") as f:
    f.write(content)
print("index.ts fixed")

print("\nAll fluid components fixed!")
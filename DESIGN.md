# DESIGN.md

## "My Delhi" Design Language Implementation Plan

This document defines the transition of ChunavSaathi to the "My Delhi" street-food aesthetic.

### 1. Design Tokens
- **Base**: Cream paper (`#FBF5EE`)
- **Primary Accent**: Vivid Orange (`#DA5825`)
- **Secondary Accent**: Marigold (`#F59D0F`)
- **Text**: Ink Black (`#000000`)
- **Typography**: 
    - Display: "Tiro Devanagari Hindi" (Google Fonts) for hero/section titles.
    - Body: "Gantari" (Google Fonts) or system sans-serif (Inter as fallback).
    - Styling: Uppercase, condensed, negative tracking on display text.

### 2. Layout & Mapping
| Reference Section | ChunavSaathi Mapping |
| :--- | :--- |
| Hero | Giant bilingual wordmark "चुनाव साथी" + cut-out character illustrations. |
| Marquee | Marquee of 36 States/UTs, live facts (electors), and voter-service links. |
| Bento/Mosaic | Features, analytics, and stats cards with sticker-style tags. |
| Section Name | Playful headers (e.g., "Word On The Street", "Know Your Numbers"). |

### 3. Hindi/Kannada Taglines
- **Home**: "चुनाव साथी" / "लोकतंत्र का सार" (Hindi) / "ಪ್ರಜಾಪ್ರಭುತ್ವದ ಸಾರ" (Kannada).
- **News**: "Word On The Street" / "ताज़ा ख़बरें" / "ಇತ್ತೀಚಿನ ಸುದ್ದಿಗಳು".
- **Analytics**: "Know Your Numbers" / "आंकड़े" / "ಮಾಹಿತಿ".

### 4. Implementation Rules
- **Indic Text**: Word-split only; no negative letter-spacing for Devanagari/Kannada.
- **Motion**: CSS-driven, subtle, honour `prefers-reduced-motion`.
- **Assets**: All illustrations (ink-finger, ballot box, voter) to be original SVG paper-cuts.
- **Stickers**: Use "marching-ants" CSS animation for border emphasis on badges.

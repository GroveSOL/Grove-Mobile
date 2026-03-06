/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        // ── GROVE Design System (spec-defined names) ──────────────────────────
        // Backgrounds: Forest + Finance, dark-mode only
        'bg-soil': '#0C0F0A',      // deepest background — near-black with warm green tint
        'bg-bark': '#141A12',      // base background
        'bg-moss': '#1C2419',      // card surfaces
        'bg-canopy': '#243020',    // elevated surfaces

        // Green CTA / success
        'grove-primary': '#22C55E',
        'grove-dim': '#16A34A',
        'grove-deep': '#15803D',
        'grove-glow': 'rgba(34,197,94,0.15)',

        // $SKR token — ALWAYS harvest-gold, never another color
        'harvest-gold': '#D97706',
        'harvest-bright': '#F59E0B',

        // Slash / danger — treat with visual gravity
        'ember-red': '#DC2626',
        'ember-dim': 'rgba(220,38,38,0.15)',

        // Text hierarchy
        'stone-text': '#E8EDE6',   // primary text
        'stone-muted': '#8A9687',  // secondary text
        'stone-faint': '#4A5448',  // placeholder / disabled

        // Token-specific amounts
        'sol-sage': '#86EFAC',     // SOL amounts
        'usdc-blue': '#3B82F6',    // USDC amounts

        // Borders
        'border-subtle': 'rgba(255,255,255,0.05)',
        'border-grove': 'rgba(34,197,94,0.2)',
        'border-ember': 'rgba(220,38,38,0.25)',

        // ── grove-* aliases (backward-compatible) ─────────────────────────────
        grove: {
          bg: '#0C0F0A',           // bg-soil
          surface: '#141A12',      // bg-bark
          card: '#1C2419',         // bg-moss
          border: '#243020',       // bg-canopy
          primary: '#22C55E',
          primaryDark: '#16A34A',
          primaryLight: '#4ADE80',
          accent: '#10B981',
          warn: '#F59E0B',
          danger: '#EF4444',
          slash: '#DC2626',        // ember-red
          skr: '#D97706',          // harvest-gold — $SKR ALWAYS this color
          skrLight: '#F59E0B',     // harvest-bright
          muted: '#6B7280',
          text: '#E8EDE6',         // stone-text
          textSecondary: '#8A9687',// stone-muted
          textMuted: '#4A5448',    // stone-faint
        },
      },
      fontFamily: {
        // Display: Playfair Display for commitment titles and completion celebration
        display: ['Playfair Display', 'serif'],
        // UI: Plus Jakarta Sans for interface labels and buttons
        ui: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        // Compatibility alias
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
        // Mono: Roboto Mono for wallet addresses and token amounts
        mono: ['Roboto Mono', 'JetBrains Mono', 'monospace'],
      },
      borderRadius: {
        grove: '16px',
        'grove-sm': '8px',
        'grove-lg': '24px',
      },
    },
  },
  plugins: [],
};

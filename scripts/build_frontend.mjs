#!/usr/bin/env node
/**
 * Zero-dependency frontend asset compiler for Reactor Controller.
 * 1. Transpiles supervisory/frontend/app.jsx -> supervisory/app/static/app.js using vendor/babel.min.js.
 * 2. Scans index.html & app.jsx and compiles a static Tailwind v3 CSS bundle -> supervisory/app/static/styles.css.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const JSX_SRC_PATH = path.join(ROOT, 'supervisory', 'frontend', 'app.jsx');
const HTML_PATH = path.join(ROOT, 'supervisory', 'app', 'static', 'index.html');
const BABEL_PATH = path.join(ROOT, 'supervisory', 'app', 'static', 'vendor', 'babel.min.js');
const JS_OUT_PATH = path.join(ROOT, 'supervisory', 'app', 'static', 'app.js');
const CSS_OUT_PATH = path.join(ROOT, 'supervisory', 'app', 'static', 'styles.css');

// ---------------------------------------------------------------------------
// 1. Transpile JSX -> plain browser JS (IIFE) via @babel/standalone
// ---------------------------------------------------------------------------
const babelCode = fs.readFileSync(BABEL_PATH, 'utf8');
const sandbox = { globalThis: {} };
sandbox.window = sandbox;
sandbox.self = sandbox;
sandbox.global = sandbox;
vm.createContext(sandbox);
vm.runInContext(babelCode, sandbox);
const Babel = sandbox.Babel || sandbox.globalThis.Babel;
if (!Babel) {
    throw new Error('Failed to initialize @babel/standalone from vendor/babel.min.js');
}

const jsxSource = fs.readFileSync(JSX_SRC_PATH, 'utf8');
const transformed = Babel.transform(jsxSource, {
    presets: ['react'],
    filename: 'app.jsx',
    comments: false,
    compact: false
});

const jsOutput = `/* Auto-generated from supervisory/frontend/app.jsx by scripts/build_frontend.mjs — do not edit directly */\n(function () {\n"use strict";\n${transformed.code}\n})();\n`;
fs.writeFileSync(JS_OUT_PATH, jsOutput, 'utf8');

// ---------------------------------------------------------------------------
// 2. Compile Static Tailwind v3 CSS for all classes used in index.html & app.jsx
// ---------------------------------------------------------------------------
const COLORS = {
    white: '#ffffff',
    black: '#000000',
    transparent: 'transparent',
    gray: {
        50: '#f9fafb', 100: '#f3f4f6', 200: '#e5e7eb', 300: '#d1d5db', 400: '#9ca3af',
        500: '#6b7280', 600: '#4b5563', 650: '#414b5c', 700: '#374151', 800: '#1f2937',
        900: '#111827', 950: '#030712'
    },
    red: {
        200: '#fecaca', 300: '#fca5a5', 400: '#f87171', 500: '#ef4444', 600: '#dc2626',
        700: '#b91c1c', 800: '#991b1b', 900: '#7f1d1d', 950: '#450a0a'
    },
    orange: {
        200: '#fed7aa', 300: '#fdba74', 400: '#fb923c', 500: '#f97316', 600: '#ea580c',
        700: '#c2410c', 800: '#9a3412', 900: '#7c2d12', 950: '#431407'
    },
    yellow: {
        200: '#fef08a', 300: '#fde047', 400: '#facc15', 500: '#eab308', 600: '#ca8a04',
        700: '#a16207', 800: '#854d0e', 900: '#713f12', 950: '#422006'
    },
    green: {
        200: '#bbf7d0', 300: '#86efac', 400: '#4ade80', 500: '#22c55e', 600: '#16a34a',
        700: '#15803d', 800: '#166534', 900: '#14532d', 950: '#052e16'
    },
    emerald: {
        300: '#6ee7b7', 400: '#34d399', 500: '#10b981', 600: '#059669', 700: '#047857',
        800: '#065f46', 900: '#064e3b', 950: '#022c22'
    },
    teal: {
        300: '#5eead4', 400: '#2dd4bf', 500: '#14b8a6', 600: '#0d9488', 700: '#0f766e',
        800: '#115e59', 900: '#134e4a', 950: '#042f2e'
    },
    blue: {
        200: '#bfdbfe', 300: '#93c5fd', 400: '#60a5fa', 500: '#3b82f6', 600: '#2563eb',
        700: '#1d4ed8', 800: '#1e40af', 900: '#1e3a8a', 950: '#172554'
    },
    indigo: {
        300: '#a5b4fc', 400: '#818cf8', 500: '#6366f1', 600: '#4f46e5', 700: '#4338ca',
        800: '#3730a3', 900: '#312e81', 950: '#1e1b4b'
    },
    purple: {
        300: '#d8b4fe', 400: '#c084fc', 500: '#a855f7', 600: '#9333ea', 700: '#7e22ce',
        800: '#6b21a8', 900: '#581c87', 950: '#3b0764'
    },
    pink: {
        300: '#f9a8d4', 400: '#f472b6', 500: '#ec4899', 600: '#db2777', 700: '#be185d',
        800: '#9d174d', 900: '#831843', 950: '#500724'
    }
};

const SPACING = {
    '0': '0px',
    '0.5': '0.125rem',
    '1': '0.25rem',
    '1.5': '0.375rem',
    '2': '0.5rem',
    '2.5': '0.625rem',
    '3': '0.75rem',
    '4': '1rem',
    '5': '1.25rem',
    '6': '1.5rem',
    '8': '2rem',
    '9': '2.25rem',
    '10': '2.5rem',
    '12': '3rem',
    '16': '4rem',
    '20': '5rem'
};

function hexToRgb(hex) {
    const clean = hex.replace('#', '');
    const n = parseInt(clean, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function resolveColor(token) {
    let colorPart = token;
    let alpha = null;
    if (token.includes('/')) {
        const parts = token.split('/');
        colorPart = parts[0];
        alpha = parseInt(parts[1], 10) / 100;
    }
    let hex = null;
    if (typeof COLORS[colorPart] === 'string') {
        hex = COLORS[colorPart];
    } else {
        const dashIdx = colorPart.indexOf('-');
        if (dashIdx !== -1) {
            const fam = colorPart.slice(0, dashIdx);
            const shade = colorPart.slice(dashIdx + 1);
            if (COLORS[fam] && COLORS[fam][shade]) {
                hex = COLORS[fam][shade];
            }
        }
    }
    if (!hex) return null;
    if (hex === 'transparent') return 'transparent';
    if (alpha !== null && !Number.isNaN(alpha)) {
        const [r, g, b] = hexToRgb(hex);
        return `rgb(${r} ${g} ${b} / ${alpha})`;
    }
    return hex;
}

function escapeSelector(cls) {
    return cls.replace(/([^a-zA-Z0-9_-])/g, '\\$1');
}

function resolveBaseRule(base) {
    // Layout & Display
    const staticMap = {
        'block': 'display: block;',
        'inline-block': 'display: inline-block;',
        'flex': 'display: flex;',
        'grid': 'display: grid;',
        'hidden': 'display: none;',
        'flex-col': 'flex-direction: column;',
        'flex-wrap': 'flex-wrap: wrap;',
        'flex-1': 'flex: 1 1 0%;',
        'items-center': 'align-items: center;',
        'items-end': 'align-items: flex-end;',
        'justify-between': 'justify-content: space-between;',
        'justify-center': 'justify-content: center;',
        'justify-end': 'justify-content: flex-end;',
        'relative': 'position: relative;',
        'absolute': 'position: absolute;',
        'fixed': 'position: fixed;',
        'inset-0': 'inset: 0px;',
        'z-10': 'z-index: 10;',
        'z-40': 'z-index: 40;',
        'z-50': 'z-index: 50;',
        'w-full': 'width: 100%;',
        'min-h-screen': 'min-height: 100vh;',
        'max-w-md': 'max-width: 28rem;',
        'overflow-hidden': 'overflow: hidden;',
        'overflow-y-auto': 'overflow-y: auto;',
        'truncate': 'overflow: hidden; text-overflow: ellipsis; white-space: nowrap;',
        'pointer-events-auto': 'pointer-events: auto;',
        'cursor-pointer': 'cursor: pointer;',
        'cursor-not-allowed': 'cursor: not-allowed;',
        'outline-none': 'outline: 2px solid transparent; outline-offset: 2px;',
        'list-disc': 'list-style-type: disc;',
        'list-inside': 'list-style-position: inside;',
        // Typography
        'font-sans': 'font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;',
        'font-mono': 'font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;',
        'text-xs': 'font-size: 0.75rem; line-height: 1rem;',
        'text-sm': 'font-size: 0.875rem; line-height: 1.25rem;',
        'text-base': 'font-size: 1rem; line-height: 1.5rem;',
        'text-lg': 'font-size: 1.125rem; line-height: 1.75rem;',
        'text-xl': 'font-size: 1.25rem; line-height: 1.75rem;',
        'text-2xl': 'font-size: 1.5rem; line-height: 2rem;',
        'text-4xl': 'font-size: 2.25rem; line-height: 2.5rem;',
        'font-medium': 'font-weight: 500;',
        'font-semibold': 'font-weight: 600;',
        'font-bold': 'font-weight: 700;',
        'uppercase': 'text-transform: uppercase;',
        'tracking-tight': 'letter-spacing: -0.025em;',
        'tracking-wide': 'letter-spacing: 0.025em;',
        'tracking-wider': 'letter-spacing: 0.05em;',
        'text-center': 'text-align: center;',
        'text-right': 'text-align: right;',
        // Borders & Radius
        'border': 'border-width: 1px;',
        'border-2': 'border-width: 2px;',
        'border-b': 'border-bottom-width: 1px;',
        'border-t': 'border-top-width: 1px;',
        'rounded': 'border-radius: 0.25rem;',
        'rounded-lg': 'border-radius: 0.5rem;',
        'rounded-xl': 'border-radius: 0.75rem;',
        // Rings
        'ring-2': 'box-shadow: 0 0 0 2px var(--tw-ring-color, #ffffff);',
        'ring-white': '--tw-ring-color: #ffffff;',
        // Shadows
        'shadow-sm': 'box-shadow: 0 1px 2px 0 var(--tw-shadow-color, rgb(0 0 0 / 0.05));',
        'shadow': 'box-shadow: 0 1px 3px 0 var(--tw-shadow-color, rgb(0 0 0 / 0.1)), 0 1px 2px -1px var(--tw-shadow-color, rgb(0 0 0 / 0.1));',
        'shadow-lg': 'box-shadow: 0 10px 15px -3px var(--tw-shadow-color, rgb(0 0 0 / 0.1)), 0 4px 6px -4px var(--tw-shadow-color, rgb(0 0 0 / 0.1));',
        'shadow-2xl': 'box-shadow: 0 25px 50px -12px var(--tw-shadow-color, rgb(0 0 0 / 0.25));',
        'shadow-inner': 'box-shadow: inset 0 2px 4px 0 rgb(0 0 0 / 0.05);',
        // Filters & Transitions & Transforms
        'grayscale': 'filter: grayscale(100%);',
        'backdrop-blur-sm': '-webkit-backdrop-filter: blur(4px); backdrop-filter: blur(4px);',
        'backdrop-blur-md': '-webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px);',
        'transition-all': 'transition-property: all; transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1); transition-duration: 150ms;',
        'scale-95': 'transform: scale(0.95);',
        // Animations
        'animate-pulse': 'animation: tw-pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;',
        'animate-bounce': 'animation: tw-bounce 1s infinite;',
        'animate-spin': 'animation: tw-spin 1s linear infinite;'
    };
    if (staticMap[base]) return { decl: staticMap[base] };

    // Grid columns
    let m = base.match(/^grid-cols-(\d+)$/);
    if (m) return { decl: `grid-template-columns: repeat(${m[1]}, minmax(0, 1fr));` };

    // Positioning top/right/bottom/left
    m = base.match(/^(top|right|bottom|left)-([0-9.]+)$/);
    if (m && SPACING[m[2]]) return { decl: `${m[1]}: ${SPACING[m[2]]};` };

    // Width / Height spacing
    m = base.match(/^(w|h)-([0-9.]+)$/);
    if (m && SPACING[m[2]]) {
        return { decl: `${m[1] === 'w' ? 'width' : 'height'}: ${SPACING[m[2]]};` };
    }

    // Arbitrary sizing / font-size: min-h-[350px], max-h-[200px], max-w-[200px], text-[11px]
    m = base.match(/^(min-h|max-h|min-w|max-w)-\[(.+)\]$/);
    if (m) {
        const propMap = { 'min-h': 'min-height', 'max-h': 'max-height', 'min-w': 'min-width', 'max-w': 'max-width' };
        return { decl: `${propMap[m[1]]}: ${m[2]};` };
    }
    m = base.match(/^text-\[(.+)\]$/);
    if (m) return { decl: `font-size: ${m[1]};` };

    // Gap
    m = base.match(/^gap-([0-9.]+)$/);
    if (m && SPACING[m[1]]) return { decl: `gap: ${SPACING[m[1]]};` };

    // Padding & Margin
    m = base.match(/^(p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ml|mr)-([0-9.]+)$/);
    if (m && SPACING[m[2]]) {
        const v = SPACING[m[2]];
        const map = {
            p: `padding: ${v};`,
            px: `padding-left: ${v}; padding-right: ${v};`,
            py: `padding-top: ${v}; padding-bottom: ${v};`,
            pt: `padding-top: ${v};`,
            pb: `padding-bottom: ${v};`,
            pl: `padding-left: ${v};`,
            pr: `padding-right: ${v};`,
            m: `margin: ${v};`,
            mx: `margin-left: ${v}; margin-right: ${v};`,
            my: `margin-top: ${v}; margin-bottom: ${v};`,
            mt: `margin-top: ${v};`,
            mb: `margin-bottom: ${v};`,
            ml: `margin-left: ${v};`,
            mr: `margin-right: ${v};`
        };
        return { decl: map[m[1]] };
    }

    // Space-y-*
    m = base.match(/^space-y-([0-9.]+)$/);
    if (m && SPACING[m[1]]) {
        return { decl: `margin-top: ${SPACING[m[1]]};`, childSuffix: ' > :not([hidden]) ~ :not([hidden])' };
    }

    // Opacity
    m = base.match(/^opacity-(\d+)$/);
    if (m) return { decl: `opacity: ${parseInt(m[1], 10) / 100};` };

    // Colors: bg-*, text-*, border-*, shadow-*
    if (base.startsWith('bg-')) {
        const c = resolveColor(base.slice(3));
        if (c) return { decl: `background-color: ${c};` };
    }
    if (base.startsWith('text-')) {
        const c = resolveColor(base.slice(5));
        if (c) return { decl: `color: ${c};` };
    }
    if (base.startsWith('border-')) {
        const c = resolveColor(base.slice(7));
        if (c) return { decl: `border-color: ${c};` };
    }
    if (base.startsWith('shadow-')) {
        const c = resolveColor(base.slice(7));
        if (c) return { decl: `--tw-shadow-color: ${c};` };
    }

    return null;
}

function extractClassCandidates(source) {
    const tokens = new Set();
    // Extract string literals from class="..." and className=... / JS strings containing styling tokens
    const regexes = [
        /\bclass(?:Name)?="([^"]+)"/g,
        /\bclassName=\{`([^`]+)`\}/g,
        /["']([a-z0-9_:[\]/.-]+(?:\s+[a-z0-9_:[\]/.-]+)*)["']/gi
    ];
    for (const re of regexes) {
        let match;
        while ((match = re.exec(source)) !== null) {
            // Strip JS ${...} expressions inside template literals while scanning surrounding static parts;
            // inner string literals are also matched by the 3rd regex!
            const cleaned = match[1].replace(/\$\{[^}]*\}/g, ' ');
            for (const tok of cleaned.split(/\s+/)) {
                if (!tok) continue;
                tokens.add(tok);
            }
        }
    }
    return tokens;
}

const htmlSource = fs.readFileSync(HTML_PATH, 'utf8');
const candidates = new Set([
    ...extractClassCandidates(htmlSource),
    ...extractClassCandidates(jsxSource)
]);

// Explicitly extract every className token from JSX className attributes to enforce 100% strict validation
const strictTokens = new Set();
for (const src of [htmlSource, jsxSource]) {
    let m;
    const attrRe = /\bclass(?:Name)?="([^"]+)"/g;
    while ((m = attrRe.exec(src)) !== null) {
        m[1].split(/\s+/).filter(Boolean).forEach(t => strictTokens.add(t));
    }
    const tplRe = /\bclassName=\{`([\s\S]*?)`\}/g;
    while ((m = tplRe.exec(src)) !== null) {
        const block = m[1];
        // Static segments outside ${...}
        block.replace(/\$\{[\s\S]*?\}/g, ' ').split(/\s+/).filter(t => /[a-z]/i.test(t)).forEach(t => strictTokens.add(t));
        // Quoted strings inside ${...}
        let qm;
        const innerQuoteRe = /['"]([^'"]+)['"]/g;
        while ((qm = innerQuoteRe.exec(block)) !== null) {
            qm[1].split(/\s+/).filter(Boolean).forEach(t => {
                if (/[a-z]/i.test(t) && /^[a-z0-9_:[\]/.-]+$/i.test(t) && !t.startsWith('/api')) {
                    strictTokens.add(t);
                }
            });
        }
    }
}
// Include STATE_COLORS tokens
for (const stateCls of [
    'text-gray-400', 'border', 'border-gray-600',
    'text-yellow-400', 'border-yellow-600',
    'text-green-400', 'border-green-600',
    'text-orange-400', 'border-orange-600',
    'text-red-400', 'border-red-600',
    'text-pink-400', 'border-pink-500',
    'text-teal-400', 'border-teal-500'
]) {
    strictTokens.add(stateCls);
    candidates.add(stateCls);
}

const PREFLIGHT_CSS = `/* Auto-generated static Tailwind v3 stylesheet for Reactor Controller */
*, ::before, ::after { box-sizing: border-box; border-width: 0; border-style: solid; border-color: #e5e7eb; }
html { line-height: 1.5; -webkit-text-size-adjust: 100%; tab-size: 4; font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; }
body { margin: 0; line-height: inherit; }
h1, h2, h3, h4, h5, h6 { font-size: inherit; font-weight: inherit; margin: 0; }
p, ul, ol, pre, blockquote, dl, dd { margin: 0; }
ul, ol { list-style: none; padding: 0; }
button, input, optgroup, select, textarea { font-family: inherit; font-feature-settings: inherit; font-variation-settings: inherit; font-size: 100%; font-weight: inherit; line-height: inherit; color: inherit; margin: 0; padding: 0; }
button, select { text-transform: none; }
button, [type='button'], [type='reset'], [type='submit'] { -webkit-appearance: button; background-color: transparent; background-image: none; }
button, [role="button"] { cursor: pointer; }
:disabled { cursor: default; }
img, svg, video, canvas, audio, iframe, embed, object { display: block; vertical-align: middle; }
@keyframes tw-pulse { 50% { opacity: .5; } }
@keyframes tw-spin { to { transform: rotate(360deg); } }
@keyframes tw-bounce { 0%, 100% { transform: translateY(-25%); animation-timing-function: cubic-bezier(0.8,0,1,1); } 50% { transform: none; animation-timing-function: cubic-bezier(0,0,0.2,1); } }
`;

const baseRules = [];
const stateRules = []; // hover:, focus:, active:, disabled:
const mdRules = [];
const lgRules = [];
const compiledSet = new Set();

const PSEUDO_MAP = {
    hover: ':hover',
    focus: ':focus',
    active: ':active',
    disabled: ':disabled'
};

function cascadeRank(base) {
    if (/^(p|m)-/.test(base)) return 1;
    if (/^(px|py|mx|my)-/.test(base)) return 2;
    if (/^(pt|pr|pb|pl|mt|mr|mb|ml)-/.test(base)) return 3;
    return 0;
}

const sortedCandidates = Array.from(candidates).sort((a, b) => {
    const baseA = a.split(':').pop();
    const baseB = b.split(':').pop();
    const rankDiff = cascadeRank(baseA) - cascadeRank(baseB);
    return rankDiff !== 0 ? rankDiff : a.localeCompare(b);
});

for (const token of sortedCandidates) {
    const parts = token.split(':');
    const base = parts[parts.length - 1];
    const variants = parts.slice(0, -1);

    const validVariants = variants.every(v => v === 'md' || v === 'lg' || PSEUDO_MAP[v]);
    if (!validVariants) continue;

    const resolved = resolveBaseRule(base);
    if (!resolved) continue;

    let selector = `.${escapeSelector(token)}`;
    let media = null;
    for (const v of variants) {
        if (v === 'md') media = 'md';
        else if (v === 'lg') media = 'lg';
        else if (PSEUDO_MAP[v]) selector += PSEUDO_MAP[v];
    }
    if (resolved.childSuffix) {
        selector += resolved.childSuffix;
    }

    const ruleLine = `${selector} { ${resolved.decl} }`;
    if (media === 'md') mdRules.push(ruleLine);
    else if (media === 'lg') lgRules.push(ruleLine);
    else if (variants.length > 0) stateRules.push(ruleLine);
    else baseRules.push(ruleLine);

    compiledSet.add(token);
}

// Verify 100% coverage of strict UI class tokens
const missing = [];
for (const tok of strictTokens) {
    if (!compiledSet.has(tok)) {
        missing.push(tok);
    }
}
if (missing.length > 0) {
    throw new Error(`Missing CSS utility rules for tokens: ${missing.join(', ')}`);
}

const cssParts = [
    PREFLIGHT_CSS.trim(),
    ...baseRules,
    ...stateRules
];
if (mdRules.length > 0) {
    cssParts.push(`@media (min-width: 768px) {\n  ${mdRules.join('\n  ')}\n}`);
}
if (lgRules.length > 0) {
    cssParts.push(`@media (min-width: 1024px) {\n  ${lgRules.join('\n  ')}\n}`);
}

fs.writeFileSync(CSS_OUT_PATH, cssParts.join('\n') + '\n', 'utf8');

console.log(`Built ${path.relative(ROOT, JS_OUT_PATH)} (${(fs.statSync(JS_OUT_PATH).size / 1024).toFixed(1)} KB)`);
console.log(`Built ${path.relative(ROOT, CSS_OUT_PATH)} (${(fs.statSync(CSS_OUT_PATH).size / 1024).toFixed(1)} KB, ${compiledSet.size} utility classes verified)`);

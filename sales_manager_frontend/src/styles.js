/**
 * StackLogix — Shared UI constants
 * Single source of truth for button classes, colors, and common style objects.
 * Import from any page/component:
 *   import { btnPrimary, btnOutline, BRAND, sfProText } from '../styles'
 */

// ── Brand tokens ────────────────────────────────────────────────
export const BRAND = '#ef9121'
export const BRAND_HOVER = '#db8310'
export const BRAND_DARK = '#db8310'
export const BRAND_LIGHT = '#fffbf3'
export const BRAND_SHADOW = 'rgba(239,145,33,0.30)'

// ── Text link color ─────────────────────────────────────────────
export const LINK_COLOR = '#ef9121'
export const LINK_HOVER = '#db8310'

// ── Font families ───────────────────────────────────────────────
export const sfProText = { fontFamily: 'Inter, system-ui, sans-serif' }
export const sfProDisplay = { fontFamily: 'Inter, system-ui, sans-serif' }

// ── Tailwind class strings ──────────────────────────────────────

/** Filled amber primary button */
export const btnPrimary =
  'inline-flex items-center gap-1.5 px-5 py-2.5 rounded-[24px] text-[14px] font-semibold ' +
  'bg-[#ef9121] text-white border-none hover:bg-[#db8310] transition-all ' +
  'disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_2px_8px_rgba(239,145,33,0.30)]'

/** Outlined amber button */
export const btnOutline =
  'inline-flex items-center gap-1.5 px-5 py-2.5 rounded-[24px] text-[14px] font-semibold ' +
  'bg-transparent text-[#ef9121] border border-[#ef9121] hover:bg-[#fffbf3] ' +
  'transition-all disabled:opacity-50 disabled:cursor-not-allowed'

/** Ghost / secondary (no border) */
export const btnGhost =
  'inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] text-[14px] font-normal ' +
  'bg-transparent text-[#a3a3a3] border-none hover:bg-[#F3F4F6] hover:text-[#525252] ' +
  'transition-all disabled:opacity-50'

/** Danger / destructive */
export const btnDanger =
  'inline-flex items-center gap-1.5 px-5 py-2.5 rounded-[24px] text-[14px] font-semibold ' +
  'bg-[#FEE2E2] text-[#DC2626] border-none hover:bg-[#FCA5A5] ' +
  'transition-all disabled:opacity-50'

/** Icon-only small ghost button */
export const btnIcon =
  'inline-flex items-center justify-center w-8 h-8 rounded-[8px] ' +
  'bg-transparent border-none cursor-pointer transition-all hover:bg-[#F3F4F6]'

// ── Legacy compat aliases (pages still using old names) ─────────
export const btnPrimaryCls = btnPrimary
export const btnGhostCls = btnOutline
export const btnGhostBorder = { border: '1.5px solid #ef9121' }

// ── Tab button (sub-tab pill style) ─────────────────────────────
export const tabBtn = (active) =>
  active
    ? 'flex items-center gap-1.5 px-5 py-2 rounded-[24px] text-[14px] font-semibold bg-[#ef9121] text-white border-none cursor-pointer transition-all'
    : 'flex items-center gap-1.5 px-5 py-2 rounded-[24px] text-[14px] font-normal bg-transparent text-[#a3a3a3] border-none cursor-pointer transition-all hover:bg-[#F3F4F6] hover:text-[#525252]'

// ── Modal styles ────────────────────────────────────────────────
export const modalOverlay = 'fixed inset-0 bg-black/60 flex items-center justify-center z-[100] p-5'
export const modalBox     = 'bg-white rounded-[12px] w-full shadow-[0_4px_16px_rgba(0,0,0,0.12)]'
export const modalHeader  = 'flex items-center justify-between px-6 py-5 border-b border-[#E5E7EB]'
export const modalBody    = 'px-6 py-5 flex flex-col gap-4'
export const modalFooter  = 'px-6 py-4 flex gap-2.5 justify-end border-t border-[#E5E7EB]'

// ── Form ────────────────────────────────────────────────────────
export const formGroup   = 'flex flex-col gap-1.5'
export const formLabel   = 'text-[13px] font-medium text-[#a3a3a3]'
export const formControl = 'bg-[#F9FAFB] border border-[#E5E7EB] text-[#525252] px-4 py-2.5 rounded-[8px] text-[14px] w-full focus:outline-none'

// ── Card ────────────────────────────────────────────────────────
export const card = 'bg-white rounded-[12px] border border-[#E5E7EB] shadow-[0_1px_3px_rgba(0,0,0,0.08)]'

// ── Info box (summary panels inside modals) ──────────────────────
export const infoBox = 'bg-[#F9FAFB] rounded-[8px] p-4 border border-[#E5E7EB]'

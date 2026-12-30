/// <reference types="vite/client" />

declare module '../lib/demo-engine.js' {
  export function getDemoForEntry(entry: unknown): {
    plainCode: string
    proCode: string
    plainLabel?: string
    proLabel?: string
    hint?: string
    generated?: boolean
    archetype?: string
    archetypeName?: string
  } | null
  export function isFeaturedDemo(entry: unknown): boolean
  export function compileDemo(entry: unknown): unknown
  export function sandboxDoc(code: string, night?: boolean): string
  export function sandboxDefaults(entry: unknown, demo?: unknown): {
    plain: string
    pro: string
  }
  export function sandboxCurrent(entry: unknown, demo?: unknown): {
    plain: string
    pro: string
  }
  export const sandboxEdits: Map<string, { plain: string; pro: string }>
  export const demoCache: Map<string, unknown>
  export function galleryFrameworks(entry: unknown): string[]
  export function galleryFramework(entry: unknown): string
  export function galleryPrompt(entry: unknown, fw?: string): string
  export function galleryIsFrontend(entry: unknown): boolean
  export function galleryTerm(entry: unknown): string
  export function setGalleryFramework(entryId: string, fw: string): void
  export const GALLERY_ORDER: string[]
}

declare module '../../lib/demo-engine.js' {
  export function getDemoForEntry(entry: unknown): {
    plainCode: string
    proCode: string
    plainLabel?: string
    proLabel?: string
    hint?: string
    generated?: boolean
    archetype?: string
    archetypeName?: string
  } | null
  export function isFeaturedDemo(entry: unknown): boolean
  export function sandboxDoc(code: string, night?: boolean): string
  export function sandboxDefaults(entry: unknown, demo?: unknown): {
    plain: string
    pro: string
  }
  export const sandboxEdits: Map<string, { plain: string; pro: string }>
  export function galleryFrameworks(entry: unknown): string[]
  export function galleryFramework(entry: unknown): string
  export function galleryPrompt(entry: unknown, fw?: string): string
  export function setGalleryFramework(entryId: string, fw: string): void
  export const GALLERY_ORDER: string[]
}

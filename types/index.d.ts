export type StudioClip = { name: string; duration: number; inPlace: boolean }

export type StudioFile = { name: string; path: string; size: number }

export type StudioSteps = { model: boolean; rig: boolean; animate: boolean; export: boolean }

export type StudioModel = { name: string; tris: number; bones: number; textureMax: number }

/** One model of the automatic pipeline: each step reads done, run 40%, wait, skip, fail or you. */
export type StudioJob = {
  name: string
  steps: { model: string; rig: string; animate: string; export: string }
  note: string
  error: string | null
  files: string[]
}

/** The automatic pipeline (pictures in, rigged and animated models out). */
export type StudioPipeline = { isRunning: boolean; cost: number; note: string; jobs: StudioJob[] }

/** The skill effect being built in the Effects tab. */
export type StudioEffects = { layers: number; isPlaying: boolean }

/** The model as a small vector picture (front and back), drawn by the 3D window; `id` names the drawing. */
export type StudioPreview = { id: string; svg: string }

/** What the pane shows, read from the local Just Add Z server every few seconds. */
export type StudioStatus = {
  isRunning: boolean
  windows: number
  model: StudioModel | null
  clips: StudioClip[]
  current: string | null
  isPlaying: boolean
  speed: number
  busy: string | null
  toolbox: string | null
  steps: StudioSteps | null
  exports: StudioFile[]
  pipeline: StudioPipeline | null
  /** The 3D engine the person chose, in words ("Pixal3D (free)", "Tripo (paid)"), null when unknown. */
  engine: string | null
  /** The free engines' download, in words, while it runs. */
  setup: string | null
  fx: StudioEffects | null
}

declare module 'claude-code' {
  /** The mod's own tool, registered at session start with $.tool.register. */
  interface McpToolInputs {
    'mcp__just-add-z__studio': { cmd: string; args?: Record<string, unknown> }
  }
  interface PluginState {
    'just-add-z': {
      status: Shaped<StudioStatus | null>
      /** The picture of the current model the pane shows; null while there is none. */
      preview: StudioPreview | null
      note: string | null
      /** Codex picture jobs being watched, in words; null when none. */
      watch: string | null
      /** Whether the person is asked after a Codex picture job (kept across sessions in the store). */
      codexAsk: boolean
    }
  }
}

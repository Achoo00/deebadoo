// Settings feature types
export interface AppSettings {
  theme: "light" | "dark" | "system"
  notifications: boolean
  soundEffects: boolean
}

export interface Category {
  name: string
  color: string
  icon?: string
}

export interface AudioEntry {
  text: string
  audio: File | null
}

export interface ThemeData {
  name: string
  textColor: string
  wallpaper: File | null
  morning: AudioEntry
  noon: AudioEntry
  night: AudioEntry
  clickItems: AudioEntry[]
  neglect: AudioEntry
}

export interface ValidationError {
  field: string
  message: string
}

export interface InfoJson {
  name: string
  image: string
  texts: {
    color: string
    morning: Array<{ context: string; audio: string }>
    noon: Array<{ context: string; audio: string }>
    night: Array<{ context: string; audio: string }>
    click: Array<{ context: string; audio: string }>
    neglect: Array<{ context: string; audio: string }>
  }
}

export interface Playlist {
  id: string
  title: string
  year: number | null
  month: number | null
  timelineOrder?: number
  spotifyUrl: string
  embedUrl: string
  imageUrl: string
  colors: [string, string]
}

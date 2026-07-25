<script setup lang="ts">
import type { Playlist } from '../types/playlist'
import ArrowIcon from './ArrowIcon.vue'

defineProps<{
  playlist: Playlist
}>()

const monthNames = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

const formatDate = (playlist: Playlist) => {
  if (playlist.year === null) return 'Archive'
  if (playlist.month === null) return String(playlist.year)
  return `${monthNames[playlist.month - 1]} ${playlist.year}`
}
</script>

<template>
  <article class="playlist-card">
    <a
      class="playlist-card__art"
      :href="playlist.spotifyUrl"
      target="_blank"
      rel="noopener noreferrer"
      :aria-label="`Listen to ${playlist.title} on Spotify`"
      :style="{
        '--color-start': playlist.colors[0],
        '--color-end': playlist.colors[1],
      }"
    >
      <img
        class="playlist-card__cover"
        :src="playlist.imageUrl"
        :alt="`${playlist.title} playlist cover`"
        loading="lazy"
      />
      <span class="playlist-card__shade" aria-hidden="true" />
      <span class="playlist-card__play" aria-hidden="true">▶</span>
    </a>

    <div class="playlist-card__content">
      <div class="playlist-card__meta">
        <span>{{ formatDate(playlist) }}</span>
      </div>
      <h3>{{ playlist.title }}</h3>
      <a
        class="playlist-card__link"
        :href="playlist.spotifyUrl"
        target="_blank"
        rel="noopener noreferrer"
      >
        Listen on Spotify
        <ArrowIcon />
      </a>
    </div>
  </article>
</template>

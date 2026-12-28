<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import ArrowIcon from './components/ArrowIcon.vue'
import BrandMark from './components/BrandMark.vue'
import PlaylistCard from './components/PlaylistCard.vue'
import { playlists } from './data/playlists'

const isExpanded = ref(false)
const carouselElement = ref<HTMLElement | null>(null)
const carouselSize = 5
const selectedYear = ref<'all' | number>('all')
const isDragging = ref(false)
let dragStartX = 0
let dragStartScrollLeft = 0
let dragDistance = 0
let wheelLocked = false
let wheelUnlockTimer: ReturnType<typeof setTimeout> | undefined

const availableYears = computed(() => {
  const years = playlists.flatMap((playlist) =>
    playlist.year === null ? [] : [playlist.year],
  )
  return [...new Set(years)].sort((a, b) => b - a)
})

const sortedPlaylists = computed(() => {
  return [...playlists].sort((a, b) => {
    if (a.year === null) return b.year === null ? 0 : 1
    if (b.year === null) return -1
    if (a.year !== b.year) return b.year - a.year
    const aTimelinePosition = a.timelineOrder ?? a.month
    const bTimelinePosition = b.timelineOrder ?? b.month
    if (aTimelinePosition === null) return bTimelinePosition === null ? 0 : 1
    if (bTimelinePosition === null) return -1
    return bTimelinePosition - aTimelinePosition
  })
})

const filteredPlaylists = computed(() => {
  if (selectedYear.value === 'all') return sortedPlaylists.value
  return sortedPlaylists.value.filter(
    (playlist) => playlist.year === selectedYear.value,
  )
})

const visiblePlaylists = computed(() => {
  return filteredPlaylists.value
})

const moveCarousel = (direction: number) => {
  const carousel = carouselElement.value
  if (!carousel) return

  const card = carousel.querySelector<HTMLElement>('.playlist-card')
  const gap = Number.parseFloat(getComputedStyle(carousel).columnGap) || 0
  carousel.scrollBy({
    left: direction * ((card?.offsetWidth ?? carousel.clientWidth) + gap),
    behavior: 'smooth',
  })
}

const scrollCarouselWithWheel = (event: WheelEvent) => {
  if (isExpanded.value || !carouselElement.value) return
  event.preventDefault()
  event.stopPropagation()

  const distance =
    Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX
  if (wheelLocked || Math.abs(distance) < 1) return

  wheelLocked = true
  moveCarousel(distance > 0 ? 1 : -1)
  wheelUnlockTimer = setTimeout(() => {
    wheelLocked = false
  }, 320)
}

const startDragging = (event: PointerEvent) => {
  if (isExpanded.value || event.pointerType !== 'mouse' || event.button !== 0) return

  const carousel = carouselElement.value
  if (!carousel) return

  isDragging.value = true
  dragStartX = event.clientX
  dragStartScrollLeft = carousel.scrollLeft
  dragDistance = 0
}

const dragCarousel = (event: PointerEvent) => {
  if (!isDragging.value || !carouselElement.value) return

  dragDistance = event.clientX - dragStartX
  carouselElement.value.scrollLeft = dragStartScrollLeft - dragDistance
}

const stopDragging = (event: PointerEvent) => {
  if (!isDragging.value) return
  isDragging.value = false
}

const preventLinkAfterDrag = (event: MouseEvent) => {
  if (Math.abs(dragDistance) <= 5) return
  event.preventDefault()
  event.stopPropagation()
  dragDistance = 0
}

const toggleView = () => {
  isExpanded.value = !isExpanded.value
}

watch(selectedYear, () => {
  carouselElement.value?.scrollTo({ left: 0 })
})

onMounted(() => {
  carouselElement.value?.addEventListener('wheel', scrollCarouselWithWheel, {
    passive: false,
    capture: true,
  })
  window.addEventListener('pointerup', stopDragging)
  window.addEventListener('pointercancel', stopDragging)
})

onBeforeUnmount(() => {
  if (wheelUnlockTimer) clearTimeout(wheelUnlockTimer)
  carouselElement.value?.removeEventListener('wheel', scrollCarouselWithWheel, {
    capture: true,
  })
  window.removeEventListener('pointerup', stopDragging)
  window.removeEventListener('pointercancel', stopDragging)
})

</script>

<template>
  <div class="site">
    <header class="nav container">
      <div class="brand" role="img" aria-label="Barux">
        <span class="brand__bars" aria-hidden="true">
          <i v-for="bar in 4" :key="bar" />
        </span>
        <span>BARUX</span>
      </div>
      <nav aria-label="Primary navigation">
        <span>Playlists</span>
      </nav>
    </header>

    <main>
      <section id="playlists" class="playlists container">
        <div class="section-heading">
          <div>
            <span class="section-heading__index">01</span>
            <p>Selected playlists</p>
          </div>
          <div class="section-heading__main">
            <h2>My time<br /><em>capsules.</em></h2>
            <div class="collection-actions">
              <label class="year-filter">
                <span class="sr-only">Filter playlists by year</span>
                <select v-model="selectedYear">
                  <option value="all">All years</option>
                  <option v-for="year in availableYears" :key="year" :value="year">
                    {{ year }}
                  </option>
                </select>
              </label>
              <button class="view-toggle" type="button" @click="toggleView">
                {{ isExpanded ? 'Show carousel' : 'View all playlists' }}
                <span aria-hidden="true">{{ isExpanded ? '−' : '+' }}</span>
              </button>
            </div>
          </div>
        </div>

        <div class="collection-frame">
          <button
            v-if="!isExpanded && filteredPlaylists.length > carouselSize"
            class="carousel-button carousel-button--previous"
            type="button"
            aria-label="Previous playlist"
            @click="moveCarousel(-1)"
          >
            <ArrowIcon />
          </button>

          <div
            ref="carouselElement"
            class="playlist-grid"
            :class="{ 'playlist-grid--all': isExpanded }"
            aria-live="polite"
            @pointerdown="startDragging"
            @pointermove="dragCarousel"
            @pointerup="stopDragging"
            @pointercancel="stopDragging"
            @click.capture="preventLinkAfterDrag"
          >
          <PlaylistCard
            v-for="playlist in visiblePlaylists"
            :key="playlist.id"
            :playlist="playlist"
          />
          </div>

          <button
            v-if="!isExpanded && filteredPlaylists.length > carouselSize"
            class="carousel-button carousel-button--next"
            type="button"
            aria-label="Next playlist"
            @click="moveCarousel(1)"
          >
            <ArrowIcon />
          </button>
        </div>
      </section>

    </main>

    <footer class="footer container">
      <BrandMark />
      <a href="#top">Back to top ↑</a>
    </footer>
  </div>
</template>

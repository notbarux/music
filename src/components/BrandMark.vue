<template>
  <a class="brand" href="#" aria-label="Barux home">
    <span class="brand__bars" aria-hidden="true">
      <i v-for="bar in 4" :key="bar" />
    </span>
    <span>BARUX</span>
  </a>
</template>

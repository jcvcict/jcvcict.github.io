// Seek to the editorial pause after metadata has loaded.
document.querySelectorAll('[data-seek]').forEach(button => {
  const video = button.closest('main')?.querySelector('video')
  if (!video) return
  button.addEventListener('click', () => {
    const seek = () => {
      video.pause()
      video.currentTime = Math.min(Number(button.dataset.seek), video.duration || Infinity)
    }
    if (video.readyState >= 1) seek()
    else {
      video.addEventListener('loadedmetadata', seek, { once:true })
      video.load()
    }
  })
})

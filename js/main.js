document.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('game-canvas')
  const minimapCanvas = document.getElementById('minimap-canvas')

  const renderer = new Renderer(canvas, minimapCanvas)
  const input = new InputManager(canvas)
  const game = new Game(renderer, input)

  renderer.resize()
  renderer.resizeMinimap()
  game.init(canvas.width, canvas.height)
  game.start()

  window.addEventListener('resize', () => {
    renderer.resize()
    game.camera.width = canvas.width
    game.camera.height = canvas.height
  })

  function loop() {
    game.tick()
    requestAnimationFrame(loop)
  }

  loop()
})

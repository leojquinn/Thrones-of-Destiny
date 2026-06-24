class InputManager {
  constructor(canvas) {
    this.canvas = canvas
    this.keys = {}
    this.mouse = { x: 0, y: 0, worldX: 0, worldY: 0, left: false, right: false }
    this.clickStart = { x: 0, y: 0, left: false }
    this.selectionBox = null
    this.onLeftClick = null
    this.onRightClick = null
    this.onSelectionBox = null

    document.addEventListener('keydown', (e) => {
      this.keys[e.key] = true
    })
    document.addEventListener('keyup', (e) => {
      this.keys[e.key] = false
    })

    canvas.addEventListener('contextmenu', (e) => e.preventDefault())

    canvas.addEventListener('mousedown', (e) => {
      const rect = canvas.getBoundingClientRect()
      const sx = (e.clientX - rect.left) / canvas.clientWidth * canvas.width
      const sy = (e.clientY - rect.top) / canvas.clientHeight * canvas.height

      if (e.button === 0) {
        this.mouse.left = true
        this.clickStart = { x: sx, y: sy, left: true }
      } else if (e.button === 2) {
        this.mouse.right = true
        if (this.onRightClick) {
          this.onRightClick(sx, sy)
        }
      }
    })

    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect()
      this.mouse.x = (e.clientX - rect.left) / canvas.clientWidth * canvas.width
      this.mouse.y = (e.clientY - rect.top) / canvas.clientHeight * canvas.height

      if (this.mouse.left && this.clickStart.left) {
        const dx = this.mouse.x - this.clickStart.x
        const dy = this.mouse.y - this.clickStart.y
        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
          this.selectionBox = {
            x: Math.min(this.clickStart.x, this.mouse.x),
            y: Math.min(this.clickStart.y, this.mouse.y),
            w: Math.abs(dx),
            h: Math.abs(dy),
          }
        }
      }
    })

    canvas.addEventListener('mouseup', (e) => {
      const rect = canvas.getBoundingClientRect()
      const sx = (e.clientX - rect.left) / canvas.clientWidth * canvas.width
      const sy = (e.clientY - rect.top) / canvas.clientHeight * canvas.height

      if (e.button === 0) {
        this.mouse.left = false
        if (this.selectionBox) {
          if (this.onSelectionBox) {
            this.onSelectionBox(this.selectionBox)
          }
          this.selectionBox = null
        } else if (this.onLeftClick) {
          this.onLeftClick(sx, sy)
        }
        this.clickStart.left = false
      } else if (e.button === 2) {
        this.mouse.right = false
      }
    })

    canvas.addEventListener('wheel', (e) => {
      e.preventDefault()
    }, { passive: false })
  }

  isKeyDown(key) {
    return !!this.keys[key]
  }

  update(camera) {
    this.mouse.worldX = this.mouse.x / camera.zoom + camera.x
    this.mouse.worldY = this.mouse.y / camera.zoom + camera.y
  }
}

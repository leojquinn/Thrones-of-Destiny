class Camera {
  constructor(width, height) {
    this.x = 0
    this.y = 0
    this.zoom = 1.0
    this.width = width
    this.height = height
    this.targetZoom = 1.0
  }

  resize(width, height) {
    this.width = width
    this.height = height
  }

  pan(dx, dy) {
    this.x += dx / this.zoom
    this.y += dy / this.zoom
  }

  zoomAt(amount, cx, cy) {
    const worldX = cx / this.zoom + this.x
    const worldY = cy / this.zoom + this.y
    this.targetZoom = Math.max(CONFIG.MIN_ZOOM, Math.min(CONFIG.MAX_ZOOM, this.targetZoom + amount))
  }

  update(dt, input) {
    this.zoom += (this.targetZoom - this.zoom) * 8 * dt

    let dx = 0, dy = 0
    const speed = CONFIG.CAMERA_SPEED / this.zoom

    if (input.isKeyDown('w') || input.isKeyDown('ArrowUp')) dy -= speed * dt
    if (input.isKeyDown('s') || input.isKeyDown('ArrowDown')) dy += speed * dt
    if (input.isKeyDown('a') || input.isKeyDown('ArrowLeft')) dx -= speed * dt
    if (input.isKeyDown('d') || input.isKeyDown('ArrowRight')) dx += speed * dt

    const mx = input.mouse.x, my = input.mouse.y
    if (mx < CONFIG.SCROLL_EDGE_SIZE) dx -= speed * dt
    if (mx > this.width - CONFIG.SCROLL_EDGE_SIZE) dx += speed * dt
    if (my < CONFIG.SCROLL_EDGE_SIZE) dy -= speed * dt
    if (my > this.height - CONFIG.SCROLL_EDGE_SIZE) dy += speed * dt

    this.x += dx
    this.y += dy

    this.x = Math.max(0, Math.min(CONFIG.MAP_COLS * CONFIG.TILE_SIZE - this.width / this.zoom, this.x))
    this.y = Math.max(0, Math.min(CONFIG.MAP_ROWS * CONFIG.TILE_SIZE - this.height / this.zoom, this.y))
  }

  screenToWorld(sx, sy) {
    return {
      x: sx / this.zoom + this.x,
      y: sy / this.zoom + this.y,
    }
  }

  worldToScreen(wx, wy) {
    return {
      x: (wx - this.x) * this.zoom,
      y: (wy - this.y) * this.zoom,
    }
  }

  get visibleBounds() {
    return {
      left: this.x,
      top: this.y,
      right: this.x + this.width / this.zoom,
      bottom: this.y + this.height / this.zoom,
    }
  }
}

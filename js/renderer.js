class Renderer {
  constructor(canvas, minimapCanvas) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')
    this.miniCanvas = minimapCanvas
    this.miniCtx = minimapCanvas.getContext('2d')
  }

  resize() {
    const container = this.canvas.parentElement
    const w = container.clientWidth
    const h = container.clientHeight
    this.canvas.width = w
    this.canvas.height = h
  }

  resizeMinimap() {
    this.miniCanvas.width = CONFIG.MINIMAP_SIZE
    this.miniCanvas.height = CONFIG.MINIMAP_SIZE
  }

  clear() {
    this.ctx.fillStyle = '#000'
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height)
  }

  drawMap(map, camera) {
    const ctx = this.ctx
    const bounds = camera.visibleBounds
    const startCol = Math.max(0, Math.floor(bounds.left / CONFIG.TILE_SIZE) - 1)
    const endCol = Math.min(map.cols, Math.ceil(bounds.right / CONFIG.TILE_SIZE) + 1)
    const startRow = Math.max(0, Math.floor(bounds.top / CONFIG.TILE_SIZE) - 1)
    const endRow = Math.min(map.rows, Math.ceil(bounds.bottom / CONFIG.TILE_SIZE) + 1)

    for (let y = startRow; y < endRow; y++) {
      for (let x = startCol; x < endCol; x++) {
        const tile = map.getTile(x, y)
        const sx = (x * CONFIG.TILE_SIZE - camera.x) * camera.zoom
        const sy = (y * CONFIG.TILE_SIZE - camera.y) * camera.zoom
        const sz = CONFIG.TILE_SIZE * camera.zoom

        switch (tile) {
          case TILE_GRASS:
            ctx.fillStyle = (x + y) % 2 === 0 ? CONFIG.COLORS.GRASS1 : CONFIG.COLORS.GRASS2
            break
          case TILE_TREE:
            ctx.fillStyle = CONFIG.COLORS.TREE
            break
          case TILE_WATER:
            ctx.fillStyle = CONFIG.COLORS.WATER
            break
          case TILE_GOLD:
            ctx.fillStyle = CONFIG.COLORS.GOLD
            break
          case TILE_STONE:
            ctx.fillStyle = CONFIG.COLORS.STONE
            break
          case TILE_PATH:
            ctx.fillStyle = CONFIG.COLORS.PATH
            break
        }
        ctx.fillRect(sx, sy, sz + 1, sz + 1)

        if (tile === TILE_TREE) {
          ctx.fillStyle = '#1a4a0f'
          ctx.beginPath()
          ctx.arc(sx + sz / 2, sy + sz / 2, sz * 0.35, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    }
  }

  drawEntities(entities, camera, selectedIds) {
    const ctx = this.ctx
    const bounds = camera.visibleBounds

    const sorted = [...entities].filter(e => e.alive).sort((a, b) => a.y - b.y)

    for (const entity of sorted) {
      if (entity.x + entity.width < bounds.left || entity.x > bounds.right ||
          entity.y + entity.height < bounds.top || entity.y > bounds.bottom) continue

      const sx = (entity.x - camera.x) * camera.zoom
      const sy = (entity.y - camera.y) * camera.zoom
      const sw = entity.width * camera.zoom
      const sh = entity.height * camera.zoom
      const isSelected = selectedIds.has(entity.id)

      if (entity.isBuilding) {
        this._drawBuilding(ctx, entity, sx, sy, sw, sh, isSelected)
      } else if (entity.isResource) {
        this._drawResource(ctx, entity, sx, sy, sw, sh)
      } else if (entity.type === 'villager') {
        this._drawVillager(ctx, entity, sx, sy, sw, sh, isSelected)
      } else {
        this._drawSoldier(ctx, entity, sx, sy, sw, sh, isSelected)
      }
    }
  }

  _drawBuilding(ctx, entity, sx, sy, sw, sh, selected) {
    ctx.fillStyle = entity.buildingType === 'townCenter' ? CONFIG.COLORS.TOWN_CENTER_FILL : CONFIG.COLORS.BUILDING_FILL
    ctx.fillRect(sx, sy, sw, sh)
    ctx.strokeStyle = selected ? CONFIG.COLORS.UNIT_SELECTED : CONFIG.COLORS.BUILDING_STROKE
    ctx.lineWidth = 2
    ctx.strokeRect(sx, sy, sw, sh)
    this._drawHPBar(ctx, sx, sy, sw, entity)
  }

  _drawResource(ctx, entity, sx, sy, sw, sh) {
    const colors = {
      wood: '#5d8a3c',
      food: '#c9a84c',
      gold: '#d4a017',
      stone: '#7a7a7a',
    }
    ctx.fillStyle = colors[entity.resourceType] || '#888'
    ctx.beginPath()
    ctx.arc(sx + sw / 2, sy + sh / 2, sw / 2, 0, Math.PI * 2)
    ctx.fill()

    if (entity.amount < entity.maxAmount * 0.5) {
      ctx.strokeStyle = '#fff'
      ctx.lineWidth = 1
      ctx.stroke()
    }
  }

  _drawVillager(ctx, entity, sx, sy, sw, sh, selected) {
    ctx.fillStyle = CONFIG.COLORS.VILLAGER_FILL
    ctx.beginPath()
    ctx.arc(sx + sw / 2, sy + sh / 2, sw / 2, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = selected ? CONFIG.COLORS.UNIT_SELECTED : CONFIG.COLORS.VILLAGER_STROKE
    ctx.lineWidth = 2
    ctx.stroke()
    this._drawHPBar(ctx, sx, sy, sw, entity)
  }

  _drawSoldier(ctx, entity, sx, sy, sw, sh, selected) {
    ctx.fillStyle = CONFIG.COLORS.SOLDIER_FILL
    const size = sw * 0.8
    ctx.fillRect(sx + (sw - size) / 2, sy + (sh - size) / 2, size, size)
    ctx.strokeStyle = selected ? CONFIG.COLORS.UNIT_SELECTED : CONFIG.COLORS.SOLDIER_STROKE
    ctx.lineWidth = 2
    ctx.strokeRect(sx + (sw - size) / 2, sy + (sh - size) / 2, size, size)
    this._drawHPBar(ctx, sx, sy, sw, entity)
  }

  _drawHPBar(ctx, sx, sy, sw, entity) {
    if (entity.hp >= entity.maxHp) return
    const barW = sw
    const barH = 3
    const barY = sy - 6
    ctx.fillStyle = CONFIG.COLORS.UNIT_HP_BG
    ctx.fillRect(sx, barY, barW, barH)
    ctx.fillStyle = CONFIG.COLORS.UNIT_HP_BAR
    ctx.fillRect(sx, barY, barW * (entity.hp / entity.maxHp), barH)
  }

  drawSelectionBox(box) {
    if (!box) return
    const ctx = this.ctx
    ctx.strokeStyle = '#00ff00'
    ctx.lineWidth = 1
    ctx.setLineDash([4, 4])
    ctx.strokeRect(box.x, box.y, box.w, box.h)
    ctx.fillStyle = 'rgba(0, 255, 0, 0.1)'
    ctx.fillRect(box.x, box.y, box.w, box.h)
    ctx.setLineDash([])
  }

  drawMinimap(map, entities, camera) {
    const ctx = this.miniCtx
    const mw = this.miniCanvas.width
    const mh = this.miniCanvas.height

    ctx.fillStyle = CONFIG.COLORS.MINIMAP_BG
    ctx.fillRect(0, 0, mw, mh)

    const scaleX = mw / (map.cols * CONFIG.TILE_SIZE)
    const scaleY = mh / (map.rows * CONFIG.TILE_SIZE)

    for (let y = 0; y < map.rows; y++) {
      for (let x = 0; x < map.cols; x++) {
        const tile = map.getTile(x, y)
        if (tile === TILE_GRASS || tile === TILE_PATH) continue
        const colors = {
          [TILE_WATER]: '#1a4a7a',
          [TILE_TREE]: '#1a3a0f',
          [TILE_GOLD]: '#b8860b',
          [TILE_STONE]: '#666',
        }
        ctx.fillStyle = colors[tile] || '#333'
        ctx.fillRect(x * CONFIG.TILE_SIZE * scaleX, y * CONFIG.TILE_SIZE * scaleY, 2, 2)
      }
    }

    for (const e of entities) {
      if (!e.alive) continue
      ctx.fillStyle = e.team === 0 ? CONFIG.COLORS.MINIMAP_PLAYER : CONFIG.COLORS.MINIMAP_ENEMY
      const dotSize = e.isBuilding ? 4 : CONFIG.MINIMAP_UNIT_DOT
      ctx.fillRect(e.centerX * scaleX - dotSize / 2, e.centerY * scaleY - dotSize / 2, dotSize, dotSize)
    }

    const vx = camera.x * scaleX
    const vy = camera.y * scaleY
    const vw = camera.width / camera.zoom * scaleX
    const vh = camera.height / camera.zoom * scaleY
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 1
    ctx.strokeRect(vx, vy, vw, vh)
  }
}

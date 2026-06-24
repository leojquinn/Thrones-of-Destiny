class Game {
  constructor(renderer, input) {
    this.renderer = renderer
    this.input = input
    this.camera = null
    this.map = null
    this.entities = []
    this.selectedIds = new Set()
    this.resources = { food: 200, wood: 200, gold: 100, stone: 200 }
    this.running = false
    this.lastTime = 0

    this.input.onLeftClick = (sx, sy) => this._handleLeftClick(sx, sy)
    this.input.onRightClick = (sx, sy) => this._handleRightClick(sx, sy)
    this.input.onSelectionBox = (box) => this._handleSelectionBox(box)

    this._setupMinimapClick()
    this._setupZoom()
  }

  init(canvasWidth, canvasHeight) {
    this.camera = new Camera(canvasWidth, canvasHeight)
    this.map = new GameMap(CONFIG.MAP_COLS, CONFIG.MAP_ROWS)

    this._spawnPlayerEntities()
  }

  _spawnPlayerEntities() {
    const cx = Math.floor(CONFIG.MAP_COLS / 2) * CONFIG.TILE_SIZE
    const cy = Math.floor(CONFIG.MAP_ROWS / 2) * CONFIG.TILE_SIZE

    const tc = new Building(cx - CONFIG.BUILDING_SIZE / 2, cy - CONFIG.BUILDING_SIZE / 2, {
      buildingType: 'townCenter',
      hp: CONFIG.TOWN_CENTER_HP,
      team: 0,
    })
    this.entities.push(tc)

    for (let i = 0; i < 3; i++) {
      const v = new Unit(cx - 60 + i * 30, cy + 50, {
        type: 'villager',
        hp: CONFIG.VILLAGER_HP,
        team: 0,
      })
      this.entities.push(v)
    }

    const soldier = new Unit(cx + 60, cy + 50, {
      type: 'soldier',
      hp: CONFIG.SOLDIER_HP,
      team: 0,
    })
    this.entities.push(soldier)

    this._spawnResourcePiles()
    this._spawnEnemies()
  }

  _spawnResourcePiles() {
    const cx = Math.floor(CONFIG.MAP_COLS / 2) * CONFIG.TILE_SIZE
    const cy = Math.floor(CONFIG.MAP_ROWS / 2) * CONFIG.TILE_SIZE

    const positions = [
      { dx: -120, dy: -80, type: 'wood', amt: 500 },
      { dx: 120, dy: -80, type: 'wood', amt: 500 },
      { dx: -120, dy: 120, type: 'gold', amt: 300 },
      { dx: 120, dy: 120, type: 'stone', amt: 400 },
      { dx: 0, dy: -140, type: 'food', amt: 400 },
    ]

    for (const p of positions) {
      const rp = new ResourcePile(cx + p.dx, cy + p.dy, {
        resourceType: p.type,
        amount: p.amt,
      })
      this.entities.push(rp)
    }

    for (const res of this.map.resources) {
      const tileType = res.type === TILE_GOLD ? 'gold' : 'stone'
      const rp = new ResourcePile(res.x * CONFIG.TILE_SIZE, res.y * CONFIG.TILE_SIZE, {
        resourceType: tileType,
        amount: res.amount,
      })
      this.entities.push(rp)
    }
  }

  _spawnEnemies() {
    const farX = (CONFIG.MAP_COLS - 8) * CONFIG.TILE_SIZE
    const farY = (CONFIG.MAP_ROWS - 8) * CONFIG.TILE_SIZE

    const enemyBase = new Building(farX, farY, {
      buildingType: 'base',
      hp: CONFIG.BASE_HP,
      team: 1,
    })
    this.entities.push(enemyBase)

    for (let i = 0; i < 3; i++) {
      const s = new Unit(farX + 20 + i * 30, farY + 60, {
        type: 'soldier',
        hp: CONFIG.SOLDIER_HP,
        team: 1,
      })
      this.entities.push(s)
    }
  }

  start() {
    this.running = true
    this.lastTime = performance.now()
  }

  tick() {
    const now = performance.now()
    const dt = Math.min((now - this.lastTime) / 1000, 0.05)
    this.lastTime = now

    this.input.update(this.camera)
    this.camera.update(dt, this.input)

    for (const entity of this.entities) {
      if (entity.isBuilding || entity.isResource) continue
      entity.update(dt, this.map, this.entities)
    }

    this._updateUI()

    this.renderer.clear()
    this.renderer.drawMap(this.map, this.camera)
    this.renderer.drawEntities(this.entities, this.camera, this.selectedIds)
    this.renderer.drawSelectionBox(this.input.selectionBox)
    this.renderer.drawMinimap(this.map, this.entities, this.camera)
  }

  _setupZoom() {
    const canvas = this.renderer.canvas
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault()
      const rect = canvas.getBoundingClientRect()
      const mx = (e.clientX - rect.left) / canvas.clientWidth * canvas.width
      const my = (e.clientY - rect.top) / canvas.clientHeight * canvas.height
      this.camera.zoomAt(-Math.sign(e.deltaY) * 0.1, mx, my)
    }, { passive: false })
  }

  _handleLeftClick(sx, sy) {
    const world = this.camera.screenToWorld(sx, sy)

    const clicked = this.entities.filter(e => e.alive && e.containsPoint(world.x, world.y))

    const units = clicked.filter(e => !e.isBuilding && !e.isResource && e.team === 0)
    if (units.length > 0) {
      this.selectedIds.clear()
      this.selectedIds.add(units[0].id)
      return
    }

    this.selectedIds.clear()
  }

  _handleSelectionBox(box) {
    this.selectedIds.clear()
    for (const e of this.entities) {
      if (!e.alive || e.isBuilding || e.isResource || e.team !== 0) continue
      if (e.overlapsRect(box.x / this.camera.zoom + this.camera.x,
                         box.y / this.camera.zoom + this.camera.y,
                         box.w / this.camera.zoom,
                         box.h / this.camera.zoom)) {
        this.selectedIds.add(e.id)
      }
    }
  }

  _handleRightClick(sx, sy) {
    if (this.selectedIds.size === 0) return

    const world = this.camera.screenToWorld(sx, sy)

    const target = this.entities.filter(e => e.alive && e.containsPoint(world.x, world.y))

    const resourceTarget = target.find(e => e.isResource)
    const enemyTarget = target.find(e => !e.isBuilding && !e.isResource && e.team === 1)

    for (const id of this.selectedIds) {
      const unit = this.entities.find(e => e.id === id)
      if (!unit || !unit.alive || unit.team !== 0) continue

      if (enemyTarget && unit.type === 'soldier') {
        unit.targetEntity = enemyTarget
        unit.gatherTarget = null
        unit.state = 'attacking'
        unit.targetX = enemyTarget.x - unit.width / 2
        unit.targetY = enemyTarget.y - unit.height / 2
      } else if (resourceTarget && unit.type === 'villager') {
        unit.startGathering(resourceTarget)
      } else {
        unit.moveTo(world.x, world.y)
      }
    }
  }

  _setupMinimapClick() {
    this.renderer.miniCanvas.addEventListener('click', (e) => {
      const rect = this.renderer.miniCanvas.getBoundingClientRect()
      const mx = (e.clientX - rect.left) / rect.width
      const my = (e.clientY - rect.top) / rect.height
      this.camera.x = mx * CONFIG.MAP_COLS * CONFIG.TILE_SIZE - this.camera.width / (2 * this.camera.zoom)
      this.camera.y = my * CONFIG.MAP_ROWS * CONFIG.TILE_SIZE - this.camera.height / (2 * this.camera.zoom)

      this.camera.x = Math.max(0, Math.min(CONFIG.MAP_COLS * CONFIG.TILE_SIZE - this.camera.width / this.camera.zoom, this.camera.x))
      this.camera.y = Math.max(0, Math.min(CONFIG.MAP_ROWS * CONFIG.TILE_SIZE - this.camera.height / this.camera.zoom, this.camera.y))
    })
  }

  _updateUI() {
    const sel = this.selectedIds.size > 0
    const info = document.getElementById('selection-info')

    if (sel) {
      const ids = [...this.selectedIds]
      const unit = this.entities.find(e => e.id === ids[0])
      if (unit) {
        if (unit.isBuilding) {
          info.textContent = `${unit.buildingType} (${unit.hp}/${unit.maxHp} HP)`
        } else {
          info.textContent = `${unit.type} - ${unit.hp}/${unit.maxHp} HP`
        }
        if (this.selectedIds.size > 1) {
          info.textContent += ` +${this.selectedIds.size - 1} more`
        }
      }
    } else {
      info.textContent = 'Click a unit to select it. Drag to box-select.'
    }

    document.getElementById('food').textContent = Math.floor(this.resources.food)
    document.getElementById('wood').textContent = Math.floor(this.resources.wood)
    document.getElementById('gold').textContent = Math.floor(this.resources.gold)
    document.getElementById('stone').textContent = Math.floor(this.resources.stone)
  }

  collectResourcesFromSelected() {
    for (const id of this.selectedIds) {
      const unit = this.entities.find(e => e.id === id)
      if (!unit || !unit.alive) continue
      const res = unit.dropResources()
      this.resources.food += res.food || 0
      this.resources.wood += res.wood || 0
      this.resources.gold += res.gold || 0
      this.resources.stone += res.stone || 0
    }
  }

  updateResourcesFromUnits() {
    for (const e of this.entities) {
      if (!e.alive || e.type !== 'villager') continue
      for (const resType of ['food', 'wood', 'gold', 'stone']) {
        if ((e.carriedResources[resType] || 0) >= e.carryCapacity) {
          this.collectResourcesFromSelected()
        }
      }
    }
  }

  getSelectedUnits() {
    return this.entities.filter(e => this.selectedIds.has(e.id) && e.alive)
  }
}

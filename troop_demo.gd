extends Node2D

const SPAWNER_SCENE := preload("res://troop_spawner.tscn")

@onready var troop_controller: Node2D = $TroopController

func _ready() -> void:
	await get_tree().process_frame

	_hide_addon_demo_ui()

	var tilemap := get_node_or_null("Hexa-Tile-/HexagonTileMapLayerHorizontal") as HexagonTileMapLayer
	if not tilemap:
		push_error("Tilemap not found")
		return

	tilemap.debug_mode = 0
	_setup_spawner(tilemap)

func _hide_addon_demo_ui() -> void:
	var canvas := get_node_or_null("Hexa-Tile-/CanvasLayer") as CanvasLayer
	if canvas:
		canvas.visible = false

func _setup_spawner(tilemap: HexagonTileMapLayer) -> void:
	var white_hex := _find_white_tile_hex(tilemap)
	if white_hex == Vector3i.MAX:
		push_warning("No white tile found on the map")
		return

	var spawner := SPAWNER_SCENE.instantiate() as Node2D
	spawner.hex_position = white_hex
	spawner.global_position = tilemap.to_global(tilemap.cube_to_local(white_hex))

	add_child(spawner)
	troop_controller.register_spawner(spawner)

func _find_white_tile_hex(tilemap: HexagonTileMapLayer) -> Vector3i:
	for cell in tilemap.get_used_cells():
		if tilemap.get_cell_alternative_tile(cell) == 0:
			return tilemap.map_to_cube(cell)
	return Vector3i.MAX

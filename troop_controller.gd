extends Node2D

const MAX_TROOPS_PER_HEX := 3
const MAX_SPAWN_SEARCH_RADIUS := 20
const TROOP_SCENE := preload("res://troop.tscn")

var troops: Array[CharacterBody2D] = []
var selected_troop: CharacterBody2D = null
var selected_spawner: Node2D = null
var spawner: Node2D = null
var tilemap: HexagonTileMapLayer
var next_troop_number: int = 1

func _ready() -> void:
	await get_tree().process_frame
	tilemap = get_node_or_null("../Hexa-Tile-/HexagonTileMapLayerHorizontal")

	if not tilemap:
		push_error("HexagonTileMapLayer not found at ../Hexa-Tile-/HexagonTileMapLayerHorizontal")
		return

	if not tilemap.pathfinding_enabled:
		push_warning("Pathfinding is not enabled on the tilemap")

	_find_troops()

	for troop in troops:
		_connect_troop(troop)
		_update_hex_layout(troop.get_current_hex())

func _find_troops() -> void:
	troops.clear()

	var demo_node := get_parent()
	if not demo_node:
		return

	for node in demo_node.get_children():
		if node is CharacterBody2D and node.has_method("set_tilemap"):
			_connect_troop(node)

func register_spawner(spawner_node: Node2D) -> void:
	spawner = spawner_node
	if not spawner.spawner_clicked.is_connected(_on_spawner_clicked):
		spawner.spawner_clicked.connect(_on_spawner_clicked)

func _connect_troop(troop: CharacterBody2D) -> void:
	if troop in troops:
		return

	troops.append(troop)
	troop.set_tilemap(tilemap)

	if not troop.troop_clicked.is_connected(_on_troop_clicked):
		troop.troop_clicked.connect(_on_troop_clicked.bind(troop))
	if not troop.movement_started.is_connected(_on_troop_movement_started):
		troop.movement_started.connect(_on_troop_movement_started.bind(troop))
	if not troop.movement_completed.is_connected(_on_troop_arrived):
		troop.movement_completed.connect(_on_troop_arrived.bind(troop))

func _unhandled_input(event: InputEvent) -> void:
	if not tilemap:
		return

	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_SPACE and selected_spawner:
			_spawn_troop_from_spawner()
			get_viewport().set_input_as_handled()
			return

	if not (event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT):
		return

	var mouse_pos := get_global_mouse_position()

	if spawner and spawner.contains_point(mouse_pos):
		if selected_spawner == spawner:
			_spawn_troop_from_spawner()
		else:
			_select_spawner(spawner)
		get_viewport().set_input_as_handled()
		return

	var clicked_troop := _get_troop_at_position(mouse_pos)
	if clicked_troop:
		_select_troop(clicked_troop)
		get_viewport().set_input_as_handled()
	elif selected_troop and _issue_move_order(mouse_pos):
		get_viewport().set_input_as_handled()
	else:
		_clear_selection()

func _issue_move_order(mouse_pos: Vector2) -> bool:
	if selected_troop.is_moving or not tilemap.pathfinding_enabled:
		return false

	var target_hex := tilemap.get_closest_cell_from_local(tilemap.to_local(mouse_pos))
	if not _is_walkable_hex(target_hex):
		return false

	if target_hex != selected_troop.get_current_hex() and _get_troop_count_on_hex(target_hex) >= MAX_TROOPS_PER_HEX:
		return false

	var from_hex: Vector3i = selected_troop.get_current_hex()
	selected_troop.move_to_hex(target_hex)
	if selected_troop.is_moving:
		_update_hex_layout(from_hex)
	return selected_troop.is_moving

func _spawn_troop_from_spawner() -> void:
	if not spawner:
		return

	var destination_hex := _find_nearest_hex_with_capacity(spawner.hex_position)
	if destination_hex == Vector3i.MAX:
		push_warning("No hex with troop capacity found near spawner")
		return

	var spawn_pos := tilemap.to_global(tilemap.cube_to_local(spawner.hex_position))
	var troop := TROOP_SCENE.instantiate() as CharacterBody2D
	troop.global_position = spawn_pos
	troop.troop_name = "Troop %d" % next_troop_number
	troop.get_node("Label").text = troop.troop_name
	next_troop_number += 1

	get_parent().add_child(troop)
	register_troop(troop)
	troop.current_hex = spawner.hex_position
	_update_hex_layout(spawner.hex_position)

	troop.move_to_hex(destination_hex)
	if troop.is_moving:
		_update_hex_layout(spawner.hex_position)

func _find_nearest_hex_with_capacity(origin: Vector3i) -> Vector3i:
	for radius in range(1, MAX_SPAWN_SEARCH_RADIUS + 1):
		for hex in tilemap.cube_ring(origin, radius):
			if not _is_walkable_hex(hex):
				continue
			if _get_troop_count_on_hex(hex) < MAX_TROOPS_PER_HEX:
				return hex

	return Vector3i.MAX

func _is_walkable_hex(hex: Vector3i) -> bool:
	var map_coords := tilemap.cube_to_map(hex)
	if tilemap.get_cell_source_id(map_coords) == -1:
		return false

	var tile_data := tilemap.get_cell_tile_data(map_coords)
	if tile_data == null:
		return false

	return not tile_data.get_custom_data("is_ocean")

func _get_troops_on_hex(hex: Vector3i, include_moving_to: bool = true) -> Array[CharacterBody2D]:
	var on_hex: Array[CharacterBody2D] = []
	for troop in troops:
		if troop.is_moving:
			if include_moving_to and troop.target_hex == hex:
				on_hex.append(troop)
		elif troop.get_current_hex() == hex:
			on_hex.append(troop)
	return on_hex

func _get_troops_stationed_on_hex(hex: Vector3i) -> Array[CharacterBody2D]:
	return _get_troops_on_hex(hex, false)

func _get_troop_count_on_hex(hex: Vector3i) -> int:
	return _get_troops_on_hex(hex).size()

func _update_hex_layout(hex: Vector3i) -> void:
	var stationed := _get_troops_stationed_on_hex(hex)
	stationed.sort_custom(func(a: CharacterBody2D, b: CharacterBody2D) -> bool:
		return a.get_instance_id() < b.get_instance_id()
	)

	for i in range(stationed.size()):
		stationed[i].apply_hex_slot(i)

func _on_troop_clicked(troop: CharacterBody2D) -> void:
	_select_troop(troop)

func _on_spawner_clicked() -> void:
	if selected_spawner == spawner:
		_spawn_troop_from_spawner()
	else:
		_select_spawner(spawner)

func _on_troop_movement_started(troop: CharacterBody2D) -> void:
	_update_hex_layout(troop.get_current_hex())

func _on_troop_arrived(troop: CharacterBody2D) -> void:
	troop.current_hex = troop.target_hex
	_update_hex_layout(troop.current_hex)

func _select_troop(troop: CharacterBody2D) -> void:
	_clear_selection()
	selected_troop = troop
	troop.set_selected(true)

func _select_spawner(spawner_node: Node2D) -> void:
	_clear_selection()
	selected_spawner = spawner_node
	spawner_node.set_selected(true)

func _clear_selection() -> void:
	if selected_troop:
		selected_troop.set_selected(false)
		selected_troop = null
	if selected_spawner:
		selected_spawner.set_selected(false)
		selected_spawner = null

func _get_troop_at_position(pos: Vector2) -> CharacterBody2D:
	for troop in troops:
		if troop.contains_point(pos):
			return troop
	return null

func register_troop(troop: CharacterBody2D) -> void:
	if not tilemap:
		return
	_connect_troop(troop)

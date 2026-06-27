extends CharacterBody2D

signal movement_completed
signal movement_started
signal troop_clicked

const BODY_RADIUS := 18.0
const OUTLINE_WIDTH := 3.0
const SLOT_OFFSETS := [
	Vector2(-16, 6),
	Vector2(16, 6),
	Vector2(0, -12),
]

@export var movement_speed: float = 200.0
@export var troop_name: String = "Troop"

var is_selected: bool = false
var slot_index: int = 0
var current_hex: Vector3i
var target_hex: Vector3i
var is_moving: bool = false
var movement_path: Array[Vector2] = []
var path_index: int = 0
var tilemap: HexagonTileMapLayer

func _ready() -> void:
	add_to_group("troops")
	z_index = 10
	queue_redraw()

	var area := $Area2D
	if area:
		area.input_event.connect(_on_area_input_event)

func set_selected(selected: bool) -> void:
	is_selected = selected
	queue_redraw()

func _draw() -> void:
	if is_selected:
		draw_circle(Vector2.ZERO, BODY_RADIUS + OUTLINE_WIDTH, Color.WHITE)
	draw_circle(Vector2.ZERO, BODY_RADIUS, Color.BLACK)

func contains_point(world_position: Vector2) -> bool:
	return global_position.distance_to(world_position) <= BODY_RADIUS

func _on_area_input_event(_viewport: Node, event: InputEvent, _shape_idx: int) -> void:
	if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		troop_clicked.emit()

func set_tilemap(map: HexagonTileMapLayer) -> void:
	tilemap = map
	if tilemap:
		current_hex = _position_to_hex(global_position)

func apply_hex_slot(slot: int) -> void:
	slot_index = clampi(slot, 0, SLOT_OFFSETS.size() - 1)
	if not tilemap:
		return
	var center := tilemap.to_global(tilemap.cube_to_local(current_hex))
	global_position = center + SLOT_OFFSETS[slot_index]

func move_to_hex(target: Vector3i) -> void:
	if not tilemap:
		push_error("Tilemap not set for troop: %s" % troop_name)
		return

	if is_moving:
		return

	target_hex = target

	var start_map := tilemap.cube_to_map(current_hex)
	var end_map := tilemap.cube_to_map(target_hex)
	var start_id := tilemap.pathfinding_get_point_id(start_map)
	var end_id := tilemap.pathfinding_get_point_id(end_map)

	if start_id == -1 or end_id == -1:
		push_warning("Invalid pathfinding point for %s (start=%s, target=%s)" % [troop_name, current_hex, target_hex])
		return

	var path_ids := tilemap.astar.get_id_path(start_id, end_id)
	if path_ids.is_empty():
		push_warning("No path found for %s to %s" % [troop_name, target_hex])
		return

	movement_path.clear()
	for id in path_ids:
		var point_pos := tilemap.astar.get_point_position(id)
		movement_path.append(tilemap.to_global(point_pos))

	if movement_path.size() > 1 and global_position.distance_to(movement_path[0]) < 5.0:
		movement_path.remove_at(0)

	if movement_path.is_empty():
		current_hex = target_hex
		movement_completed.emit()
		return

	path_index = 0
	is_moving = true
	movement_started.emit()

func _physics_process(delta: float) -> void:
	if not is_moving or movement_path.is_empty():
		return

	if path_index >= movement_path.size():
		is_moving = false
		current_hex = target_hex
		global_position = movement_path[movement_path.size() - 1]
		movement_completed.emit()
		return

	var target_position := movement_path[path_index]
	var distance := global_position.distance_to(target_position)

	if distance < 5.0:
		global_position = target_position
		path_index += 1
	else:
		global_position = global_position.move_toward(target_position, movement_speed * delta)

func get_current_hex() -> Vector3i:
	return current_hex

func is_at_hex(hex_pos: Vector3i) -> bool:
	return current_hex == hex_pos

func _position_to_hex(world_position: Vector2) -> Vector3i:
	return tilemap.get_closest_cell_from_local(tilemap.to_local(world_position))

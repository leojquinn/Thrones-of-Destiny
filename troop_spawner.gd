extends Node2D

signal spawner_clicked

const BODY_RADIUS := 22.0
const OUTLINE_WIDTH := 3.0

var is_selected: bool = false
var hex_position: Vector3i

func _ready() -> void:
	z_index = 10
	queue_redraw()

	var area := $Area2D
	if area:
		area.input_event.connect(_on_area_input_event)

func set_selected(selected: bool) -> void:
	is_selected = selected
	queue_redraw()

func _draw() -> void:
	var half := BODY_RADIUS * 0.75
	var square := PackedVector2Array([
		Vector2(-half, -half),
		Vector2(half, -half),
		Vector2(half, half),
		Vector2(-half, half),
	])

	if is_selected:
		var outline_half := half + OUTLINE_WIDTH
		draw_colored_polygon(
			PackedVector2Array([
				Vector2(-outline_half, -outline_half),
				Vector2(outline_half, -outline_half),
				Vector2(outline_half, outline_half),
				Vector2(-outline_half, outline_half),
			]),
			Color.WHITE
		)

	draw_colored_polygon(square, Color(0.15, 0.15, 0.15, 1))

func contains_point(world_position: Vector2) -> bool:
	return global_position.distance_to(world_position) <= BODY_RADIUS

func _on_area_input_event(_viewport: Node, event: InputEvent, _shape_idx: int) -> void:
	if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		spawner_clicked.emit()

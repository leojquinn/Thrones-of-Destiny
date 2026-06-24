extends MeshInstance3D

@onready var mesh_data_tool = MeshDataTool.new()

func _ready():
    generate_terrain_variation()

func generate_terrain_variation():
    var mesh = self.mesh
    if mesh is PlaneMesh:
        mesh_data_tool.create_from_surface(mesh, 0)
        
        for i in range(mesh_data_tool.get_vertex_count()):
            var vertex = mesh_data_tool.get_vertex(i)
            var noise = SimplexNoise.new()
            vertex.y += noise.get_noise_2d(vertex.x, vertex.z) * 2.0
            mesh_data_tool.set_vertex(i, vertex)
        
        mesh.surface_remove(0)
        mesh_data_tool.commit_to_surface(mesh)
extends Node

func _ready():
	var menu = get_node("/root/ToolsMenu")
	menu.open_scene.call_deferred(menu.NIGHT)

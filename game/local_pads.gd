extends RefCounted

# Slots belong to players, independently of character order and combat side.
var devices=[-1,-1]
var models=["",""]

func connection(device,connected,model=""):
	var slot=devices.find(device)
	if not connected:
		if slot>=0: devices[slot]=-1
		return
	if slot>=0 or not devices.has(-1): return
	# A reconnect can have a new device ID. GUIDs identify models, not units.
	slot=devices.find(-1)
	if model!="" and devices[1-slot]<0 and models[1-slot]==model and models[slot]!=model:
		slot=1-slot
	devices[slot]=device
	models[slot]=model

func for_player(slot,cpu):
	if slot==cpu: return -1
	if cpu>=0 and devices[slot]<0: return devices[cpu]
	return devices[slot]

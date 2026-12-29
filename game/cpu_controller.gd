extends RefCounted

# Decisions use the previous simulation frame, never the other player's input.
const F=preload("res://fight.gd")
const REACTION=[19,14,10,7,4]
const GUARD=[.12,.28,.48,.66,.82]
const CONFIRM=[0.,.26,.55,.78,.94]
var rng=RandomNumberGenerator.new()
var queue=[]
var wait=0
var hold=0
var facing=0
var actor=-1
var last_tick=-1
var ranged_ready=0
var escape_ready=0
var shatter_ready=0
var last_shot=null
var guard_ticks=0
var observed=""
var seen_at=0
var responded=false
var air_attack=false

func reset():
	queue.clear()
	wait=0
	hold=0
	ranged_ready=0
	escape_ready=0
	shatter_ready=0
	last_shot=null
	guard_ticks=0
	observed=""
	responded=false
	air_attack=false
	last_tick=-1

func sequence(inputs):
	queue=inputs.duplicate()
	hold=0
	wait=0
	return queue.pop_front()

func special(direction,attack):
	return sequence([F.DOWN,F.DOWN|direction,direction|attack,0])

func follow_up(sim,f,level,forward):
	if f.action=="ChainHook" and f.grab:
		if level>=3 or (level==2 and rng.randf()<.5): return F.PUNCH
		return 0
	if level<2 or rng.randf()>CONFIRM[level-1]: return 0
	# Spend on confirmed hits only. Respect each move's actual cancel routes.
	if level>=3:
		for tier in [3,2,1]:
			if tier>level-2 or f.meter<tier*100 or not sim.can_cancel_super(f,tier): continue
			if tier==1 and f.meter<200 and level>=4 and f.hp>35 and rng.randf()<.6: break
			return sequence(F.super_sequence(f.face,F.SUPER_CHORDS[tier-1]))
	if f.action not in F.NORMALS or f.action in F.AIR_NORMALS: return 0
	if f.action in F.CROUCH_KICKS or f.action in F.CROUCH_PUNCHES:
		return special(F.LEFT if f.face==1 else F.RIGHT,F.MEDIUM)
	match F.NORMALS.find(f.action)%3:
		0: return F.MEDIUM
		1:
			if f.id=="Slave" and level>=3: return special(forward,F.HEAVY)
			return F.HEAVY
		2:
			if level>=3: return special(forward,F.MEDIUM)
	return 0

func buttons(sim,index,level):
	level=clampi(level,1,5)
	var f=sim.fighters[index]
	var other=sim.fighters[1-index]
	if index!=actor or sim.tick<last_tick or sim.round_over!="":
		reset()
	actor=index
	last_tick=sim.tick
	if sim.round_over!="" or sim.charge>0: return 0
	var forward=F.RIGHT if f.face==1 else F.LEFT
	var back=F.LEFT if f.face==1 else F.RIGHT
	var gap=absf(other.x-f.x)
	var fire=f.id=="KKK"
	if facing!=f.face:
		queue.clear()
		hold=0
		wait=0
		facing=f.face
	if other.action in ["Block","CrouchBlock","Crouch","Parry","WalkBackward"]:
		guard_ticks=mini(90,guard_ticks+1)
	else: guard_ticks=maxi(0,guard_ticks-1)
	var threat=other.action
	if observed!=threat:
		observed=threat
		seen_at=sim.tick
		responded=false
	if sim.throws.owner>=0 or f.throw_tick>=0 or f.action in F.HIT_REACTIONS or f.action in F.DOWN_SEQUENCE or f.action=="Dizzy":
		queue.clear()
		hold=0
		wait=0
		return 0
	if not queue.is_empty(): return queue.pop_front()
	for hit in sim.impacts:
		if hit.target!=1-index or hit.blocked or hit.get("damage",0)<=0: continue
		var continuation=follow_up(sim,f,level,forward)
		if continuation: return continuation
	if f.action=="Parry" and f.perfect and level>=3: return F.MEDIUM
	if sim.freeze>0: return hold
	if f.action in F.JUMPS:
		if not air_attack and f.vy<0 and gap<310:
			air_attack=true
			return F.HEAVY_KICK
		return 0
	air_attack=false
	if f.rush:
		if gap<185: return F.MEDIUM
		return 0
	if f.action=="SpectralMarch" and f.clock==24: return F.MEDIUM_KICK
	if f.action not in F.WALK+["Idle","Crouch","Block","CrouchBlock","Parry","DashForward"]: return 0
	var reaction=REACTION[level-1]
	var ready=sim.tick-seen_at>=reaction
	# Check each projectile once, even during a planned walk. Visible startup
	# counts toward reaction time for shots released at close range.
	if level>=2:
		for shot in sim.shots:
			if shot.owner==index or shot.burst>=0 or is_same(shot,last_shot): continue
			if shot.age<reaction and not (threat=="Purification" and ready): continue
			var distance=(f.x-F.shot_x(shot))*shot.dir
			if distance<=0 or distance>330: continue
			last_shot=shot
			if rng.randf()<GUARD[level-1]:
				wait=ceili(distance/(F.FX_UNIT*606*shot.speed/35.28))
				hold=F.DEFLECT if level>=4 and f.drive>=200 and not f.overload else back|F.DOWN
				return hold
	var can_shatter=level>=3 and sim.tick>=shatter_ready and not f.overload and f.drive>=300
	if can_shatter and gap<=265 and other.y==0 and f.action in F.WALK+["Idle","Crouch"]:
		var counter=ready and not responded and (threat=="DriveImpact" or threat.begins_with("StandingHeavy"))
		if (counter or (wait==0 and (other.overload or guard_ticks>=12))) and rng.randf()<.36:
			shatter_ready=sim.tick+180
			hold=0
			wait=0
			return F.DRIVE
	var incoming=threat in F.NORMALS or threat in F.SPECIALS[other.id] or threat in F.RULES[other.id].SUPER_NAMES or threat=="DriveImpact"
	var reach=650 if threat in ["ChainHook","GroundBreaker"] else 325
	if incoming and ready and not responded and gap<reach:
		responded=true
		if rng.randf()<GUARD[level-1]:
			wait=clampi(int(sim.clip(other).get("duration_ticks",24)-other.age),7,25)
			var low=threat in F.CROUCH_KICKS or threat in ["GroundBreaker","CrouchingMediumPunch","CrouchingHeavyPunch"]
			hold=back|(F.DOWN if low and other.y==0 else 0)
			if level>=4 and not f.overload and f.drive>=200 and rng.randf()<.28:
				hold=F.DEFLECT
			return hold
	if wait>0:
		wait-=1
		return hold
	hold=0
	wait=reaction+rng.randi_range(0,5)
	if f.action in ["Block","CrouchBlock"]: return back|(F.DOWN if f.action=="CrouchBlock" else 0)
	if f.action=="Parry": return 0
	if level>=3 and other.y>55 and gap<295 and ready:
		if gap>200: return special(back,F.MEDIUM)
		return F.DOWN|F.HEAVY
	if gap<=195:
		if level>=2 and guard_ticks>=8 and other.y==0 and rng.randf()<.68:
			return F.PUNCH|F.LIGHT_KICK
		if other.action=="Dizzy": return F.HEAVY
		if level>=3 and fire and f.hp<other.hp and sim.tick>=escape_ready and rng.randf()<.22:
			escape_ready=sim.tick+200
			return sequence([back,0,back,0])
		if level>=2 and rng.randf()<.24: return F.DOWN|(F.MEDIUM_KICK if fire else F.MEDIUM)
		if level>=3 and gap<=165 and rng.randf()<.65: return F.PUNCH
		var attacks=[F.PUNCH,F.MEDIUM,F.HEAVY,F.MEDIUM_KICK,F.DOWN|F.HEAVY_KICK]
		return attacks[rng.randi_range(0,attacks.size()-1)]
	if level>=2 and sim.tick>=ranged_ready and other.action not in F.DOWN_SEQUENCE:
		if fire and gap>315 and gap<1150:
			ranged_ready=sim.tick+100
			if level>=3 and gap<540 and (guard_ticks>8 or rng.randf()<.22):
				return special(forward,F.MEDIUM_KICK)
			return special(forward,F.HEAVY if gap>530 else F.MEDIUM)
		if not fire and gap<610:
			# Leave time to see a possible fireball before committing to the hook.
			if level>=4 and gap>350 and sim.tick<reaction+5 and rng.randf()<.25:
				wait=reaction+5
				return 0
			if level>=3 and threat=="Purification" and ready and other.clock<16:
				wait=3
				return 0
			ranged_ready=sim.tick+85
			var high_guard=guard_ticks>5 and threat in ["Block","WalkBackward"]
			var recovering=threat=="Purification" and other.clock>=16 and sim.shots.is_empty()
			if gap<=425 and other.y==0 and (high_guard or recovering):
				return special(back,F.HEAVY_KICK)
			return special(forward,F.HEAVY)
	if level>=4 and gap>440 and not f.overload and f.drive>=330 and rng.randf()<.38:
		return sequence([F.DEFLECT,F.DEFLECT|forward,F.DEFLECT,F.DEFLECT|forward,0])
	if gap>330 and gap<660 and rng.randf()<.12: return forward|F.JUMP
	hold=forward
	wait=mini(wait,maxi(1,int((gap-150)/5.)))
	return hold

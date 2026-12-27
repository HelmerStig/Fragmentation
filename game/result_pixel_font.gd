class_name PixelFont
extends RefCounted
## Exact 1:1 port of external/wedoo-fighters/demo-moves/pixel-font.js
## Draws crisp 5x7 arcade bitmap glyphs with dark pixel outline and optional neon glow.

const BASE32_DIGITS := "0123456789abcdefghijklmnopqrstuv"

const GLYPHS := {
	"A": "ehhvhhh", "B": "uhhuhhu", "C": "fgggggf", "D": "uhhhhhu", "E": "vgguggv",
	"F": "vgguggg", "G": "fggnhhf", "H": "hhhvhhh", "I": "e44444e", "J": "7222iic",
	"K": "hikokih", "L": "ggggggv", "M": "hrllhhh", "N": "hpljhhh", "O": "ehhhhhe",
	"P": "uhhuggg", "Q": "ehhhlid", "R": "uhhukih", "S": "fgge11u", "T": "v444444",
	"U": "hhhhhhe", "V": "hhhhha4", "W": "hhhllra", "X": "hha4ahh", "Y": "hha4444", "Z": "v1248gv",
	"0": "ehjlphe", "1": "4c4444e", "2": "eh1248v", "3": "u11e11u", "4": "26aiv22",
	"5": "vggu11u", "6": "egguhhe", "7": "v124888", "8": "ehhehhe", "9": "ehhf11e",
	"%": "pip48j6", "-": "000v000", ".": "0000004", "!": "4444404", ":": "0040040", " ": "0000000",
}

const ACCENT_MAP := {
	"À": "A", "Á": "A", "Â": "A", "Ã": "A", "Ä": "A",
	"È": "E", "É": "E", "Ê": "E", "Ë": "E",
	"Ì": "I", "Í": "I", "Î": "I", "Ï": "I",
	"Ò": "O", "Ó": "O", "Ô": "O", "Õ": "O", "Ö": "O",
	"Ù": "U", "Ú": "U", "Û": "U", "Ü": "U",
}


static func normalize_text(text: String) -> String:
	var upper := text.to_upper()
	var out := ""
	for i in range(upper.length()):
		var ch := upper[i]
		out += str(ACCENT_MAP.get(ch, ch))
	return out


static func measure_width(text: String, pixel: float) -> float:
	var norm := normalize_text(text)
	if norm.is_empty():
		return 0.0
	return float(norm.length() * 6 - 1) * pixel


static func draw_label(canvas: CanvasItem, text: String, x: float, baseline: float, align: String, pixel: float, color: Color, outline: float = 2.0, glow_color: Color = Color(0, 0, 0, 0), glow_spread: float = 0.0, row_colors: Array = []) -> void:
	var chars := normalize_text(text)
	if chars.is_empty():
		return
	var total_w := float(chars.length() * 6 - 1) * pixel
	var left := x
	if align == "center":
		left = roundf(x - total_w * 0.5)
	elif align == "right":
		left = roundf(x - total_w)

	var rects: Array[Rect2] = []
	for idx in range(chars.length()):
		var rows: String = str(GLYPHS.get(chars[idx], GLYPHS[" "]))
		for row in range(rows.length()):
			var bits := BASE32_DIGITS.find(rows[row])
			if bits <= 0:
				continue
			for col in range(5):
				if (bits & (16 >> col)) != 0:
					rects.append(Rect2(
						left + float(idx * 6 + col) * pixel,
						baseline + float(row - 7) * pixel,
						pixel,
						pixel
					))

	# Optional soft neon halo behind glyphs (used for timer & banners)
	if glow_color.a > 0.01 and glow_spread > 0.0:
		var gcol := Color(glow_color.r, glow_color.g, glow_color.b, glow_color.a * 0.45)
		for r in rects:
			canvas.draw_rect(r.grow(glow_spread), gcol, true)

	# Crisp dark arcade outline (#151b20)
	if outline > 0.0:
		var ocol := Color("#151b20", color.a)
		for r in rects:
			canvas.draw_rect(r.grow(outline), ocol, true)

	# Main pixel fill
	for r in rects:
		var row := clampi(roundi((r.position.y - baseline) / pixel) + 7, 0, 6)
		canvas.draw_rect(r, Color(row_colors[row]) if row_colors.size() == 7 else color, true)

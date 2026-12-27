shader_type spatial;
render_mode unshaded, cull_disabled;
uniform sampler2D stone : source_color, filter_linear_mipmap, repeat_enable;
varying vec2 water_point;

void vertex() {
	water_point = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xz;
}

void fragment() {
	vec2 p = water_point;
	float shelf = COLOR.r;
	float current = sin(p.y * 0.89 + sin(p.x * 2.1) * 1.4);
	vec3 channel = mix(vec3(0.045, 0.205, 0.258), vec3(0.098, 0.398, 0.425), 0.52 + current * 0.31);
	vec3 bed = texture(stone, p * vec2(0.54, 0.52)).rgb * vec3(0.44, 0.73, 0.66);
	vec3 color = mix(channel, bed + vec3(0.042, 0.13, 0.11), shelf * 0.86);
	float bend = p.y * 6.1 + sin(p.x * 3.6) * 1.2 + sin(p.y * 2.3) * 0.64;
	float sparkle = smoothstep(0.86, 1.0, sin(bend)) * smoothstep(0.57, 0.98, sin(p.x * 4.8 - p.y * 3.1));
	float rim = smoothstep(0.63, 0.94, shelf) * (0.38 + 0.28 * sin(p.y * 4.0));
	ALBEDO = color + vec3(0.39, 0.58, 0.55) * (sparkle * 0.15 + rim * 0.14);
}

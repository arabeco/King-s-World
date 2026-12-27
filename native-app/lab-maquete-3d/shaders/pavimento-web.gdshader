shader_type spatial;
render_mode unshaded, cull_disabled, depth_prepass_alpha;

uniform sampler2D cobbles : source_color, filter_linear_mipmap, repeat_enable;
uniform sampler2D earth : source_color, filter_linear_mipmap, repeat_enable;
uniform bool integrated = false;
uniform float stone_scale = 0.62;
uniform vec3 stone_tint = vec3(1.0);
varying vec2 ground_position;

void vertex() {
	ground_position = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xz;
}

void fragment() {
	vec3 stone = texture(cobbles, ground_position * (integrated ? vec2(.38,.42) : vec2(stone_scale))).rgb;
	float grain = texture(earth, ground_position * 1.22).r;
	float detail = texture(earth, ground_position * 3.87 + vec2(3.0, 1.0)).g;
	float edge = COLOR.a + (grain - 0.75) * 0.42 + (detail - 0.65) * 0.36;
	float stones = smoothstep(0.18, 0.72, edge);
	vec3 soil = mix(vec3(0.20, 0.15, 0.105), vec3(0.40, 0.33, 0.22), grain);
	vec3 cobbles_tinted = stone * mix(vec3(0.74, 0.78, 0.62), vec3(1.04, 0.96, 0.82), smoothstep(0.50, 0.88, grain));
	ALBEDO = mix(soil, cobbles_tinted * stone_tint, stones) * COLOR.rgb;
	ALPHA = smoothstep(0.055, 0.49, edge);
	ALPHA_SCISSOR_THRESHOLD = 0.44;
	if (integrated) {
		vec3 ground = texture(earth, ground_position * vec2(0.42,0.76)).rgb;
		float irregular = (grain-.22)*.42 + (detail-.25)*.16;
		float rim = smoothstep(.10,.64,COLOR.a+irregular);
		vec3 worn = ground * vec3(.74,.81,.66) * .6 + vec3(.103,.076,.048);
		ALBEDO = mix(worn,stone*stone_tint*vec3(.69,.75,.79),rim);
		ALPHA = smoothstep(.06,.36,COLOR.a+irregular*.52);
		ALPHA_SCISSOR_THRESHOLD = .23;
	}
}

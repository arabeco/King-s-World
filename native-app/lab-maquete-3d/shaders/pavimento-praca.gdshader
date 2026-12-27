shader_type spatial;
render_mode cull_disabled, specular_schlick_ggx;

uniform sampler2D cobbles : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D cobbles_normal : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D earth : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform float stone_scale = 0.62;
uniform vec3 stone_tint = vec3(1.0);
varying vec2 ground_position;

void vertex() {
	ground_position = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xz;
}

void fragment() {
	vec2 stone_uv = ground_position * stone_scale;
	vec3 stone = texture(cobbles, stone_uv).rgb;
	float grain = texture(earth, ground_position * 1.22).r;
	float fine_grain = texture(earth, ground_position * 3.87 + vec2(3.0, 1.0)).g;
	float erosion = COLOR.a + (grain - 0.75) * 0.42 + (fine_grain - 0.65) * 0.36;
	float stones = smoothstep(0.18, 0.72, erosion);
	vec3 silt = mix(vec3(0.21, 0.17, 0.115), vec3(0.36, 0.30, 0.20), grain);
	vec3 worn_stone = stone * mix(vec3(0.75, 0.79, 0.62), vec3(1.07, 0.99, 0.88), smoothstep(0.50, 0.87, grain));
	ALBEDO = mix(silt, worn_stone * stone_tint, stones) * COLOR.rgb;
	ALPHA = smoothstep(0.055, 0.49, erosion);
	ALPHA_SCISSOR_THRESHOLD = 0.44;
	NORMAL_MAP = texture(cobbles_normal, stone_uv).rgb;
	NORMAL_MAP_DEPTH = stones * 0.77;
	ROUGHNESS = 0.92;
	SPECULAR = 0.18;
}

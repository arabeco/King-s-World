shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled, shadows_disabled;

void fragment() {
	vec2 delta = abs(UV * 2.0 - 1.0);
	float radius = length(pow(delta, vec2(1.5)));
	ALBEDO = vec3(0.16, 0.125, 0.085);
	ALPHA = 0.45 * (1.0 - smoothstep(0.48, 0.99, radius));
}

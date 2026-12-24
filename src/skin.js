// Adapted from three.ws / src/shared/realism/skin-{detail,sss}.js.
// Copyright 2026 nirholas. Apache-2.0. See licenses/three-ws{,-NOTICE}.txt.
// Changes: sample in head space, isolate skin inside a mixed-material scan,
// and use the diffusion kernel for multi-scale colour in a single pass.
import * as T from 'three';

export async function loadSkinDetail() {
  const map = await new T.TextureLoader().loadAsync(new URL('../assets/skin15.webp', import.meta.url).href);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.colorSpace = T.NoColorSpace;
  map.anisotropy = 4;
  return map;
}

export const skinPars = `
uniform sampler2D uSkinDetailMap;
vec4 skinDetailSample( vec2 uv, vec3 N, vec3 p ) {
	vec3 dp1 = dFdx( p );
	vec3 dp2 = dFdy( p );
	vec2 duv1 = dFdx( uv );
	vec2 duv2 = dFdy( uv );
	vec3 dp2perp = cross( dp2, N );
	vec3 dp1perp = cross( N, dp1 );
	vec3 T = dp2perp * duv1.x + dp1perp * duv2.x;
	vec3 B = dp2perp * duv1.y + dp1perp * duv2.y;
	float invmax = inversesqrt( max( dot( T, T ), dot( B, B ) ) + 1e-20 );
	vec3 texel = texture2D( uSkinDetailMap, uv ).rgb;
	vec2 d = texel.xy * 2.0 - 1.0;
	// Fade once a pore cell (8 texels) is under 2 pixels (distance, grazing angles).
	float footprint = max( length( duv1 ), length( duv2 ) ) * 512.0;
	float fade = 1.0 - smoothstep( 4.0, 10.0, footprint );
	vec3 offset = ( T * d.x + B * d.y ) * invmax * fade;
	return vec4( offset, mix( 1.0, texel.b, fade ) );
}

vec4 skinMicro(vec3 pos,vec3 localN,vec3 N,vec3 eye){
  vec3 w=localN*localN; w*=w;
  w/=max(.0001,dot(w,vec3(1.)));
  vec3 tile=pos*16.2;
  return skinDetailSample(tile.zy,N,eye)*w.x
        +skinDetailSample(tile.xz,N,eye)*w.y
        +skinDetailSample(tile.xy,N,eye)*w.z;
}

// RGB spreads separately, red diffusing farther than blue. Sample increasing
// footprints in linear light from the original front scan, never the backdrop.
vec3 subdermal(vec3 base, vec2 uv) {
  vec3 nearSkin = texture2D(front,uv,1.34).rgb;
  vec3 midSkin = texture2D(front,uv,2.6).rgb;
  vec3 wideSkin = texture2D(front,uv,3.6).rgb;
  return base*vec3(0.542604,0.926710,0.981221) + nearSkin*vec3(0.386902,0.072684,0.018745)
       + midSkin*vec3(0.046944,0.000590,0.000034) + wideSkin*vec3(0.023550,0.000015,0.000000);
}
`;
export const transmission = `
#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
	{
		float thinSkin = pow(1.0 - saturate(dot(geometryNormal, geometryViewDir)), 1.5);
		vec3 transmitted = vec3(0.0);
		for (int i = 0; i < NUM_DIR_LIGHTS; i++) {
			float behind = pow(saturate(dot(geometryViewDir, -directionalLights[i].direction)), 3.0);
			transmitted += directionalLights[i].color * behind;
		}
		reflectedLight.directDiffuse += transmitted * thinSkin * material.diffuseColor * vec3(1.0, 0.32, 0.18) * 0.260 * tissue;
	}
#endif

{
	float skinCavity = mix( 1.0, skinDetailCavityTerm, tissue*.79 );
	float skinSpecOcc = skinCavity * skinCavity;
	reflectedLight.directSpecular *= skinSpecOcc;
	reflectedLight.indirectSpecular *= skinSpecOcc;
	reflectedLight.indirectDiffuse *= mix( 1.0, skinCavity, 0.4 );
}

`;

import * as THREE from 'three'

// Soft round glowing sprite for each particle; additive blending makes clusters bloom.
// uMix blends from tree positions (0) to scattered positions (1).
export function createGlowMaterial({ size = 1, twinkle = 1 } = {}) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uMix: { value: 0 },
      uSize: { value: size * Math.min(window.devicePixelRatio, 2) },
      uTwinkle: { value: twinkle },
      uPulse: { value: 0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uMix;
      uniform float uSize;
      uniform float uTwinkle;
      uniform float uPulse;
      attribute vec3 aScatter;
      attribute vec3 aColor;
      attribute float aSeed;
      attribute float aScale;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        // Each particle travels with a slightly different delay for a flowing transition.
        float m = smoothstep(0.0, 1.0, clamp(uMix * 1.35 - aSeed * 0.35, 0.0, 1.0));
        vec3 p = mix(position, aScatter, m);
        p += vec3(
          sin(uTime * 0.6 + aSeed * 40.0),
          cos(uTime * 0.5 + aSeed * 30.0),
          sin(uTime * 0.4 + aSeed * 20.0)
        ) * (0.04 + m * 0.35);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float tw = 0.65 + 0.35 * sin(uTime * (1.5 + aSeed * 3.0) + aSeed * 60.0) * uTwinkle;
        gl_PointSize = uSize * aScale * tw * (1.0 + uPulse * 0.6) * (60.0 / -mv.z);
        vColor = aColor;
        vAlpha = tw;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float core = smoothstep(0.5, 0.0, d);
        float glow = pow(core, 2.2);
        gl_FragColor = vec4(vColor * (0.6 + glow * 1.4), glow * vAlpha);
      }
    `,
  })
}

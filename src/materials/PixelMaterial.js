// src/materials/PixelMaterial.js
import { shaderMaterial } from "@react-three/drei";
import { extend } from "@react-three/fiber";
import * as THREE from "three";

// 定义一个自定义的 Shader 材质
const PixelShaderImpl = shaderMaterial(
  {
    // Uniforms: 我们可以从 React 组件传进去的参数
    uResolution: 32.0, // 像素分辨率（越高颗粒越小）
    uColor1: new THREE.Color("#333333"), // 主颜色（暗部）
    uColor2: new THREE.Color("#555555"), // 次颜色（亮部）
    uNoiseScale: 1.0, // 噪点图案的缩放
    uOpacity: 1.0, // 透明度
  },
  // Vertex Shader (顶点着色器 - 处理位置，基本不用动)
  /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  // Fragment Shader (片元着色器 - 处理颜色，魔法发生的地方)
  /* glsl */ `
    uniform float uResolution;
    uniform vec3 uColor1;
    uniform vec3 uColor2;
    uniform float uNoiseScale;
    uniform float uOpacity;
    varying vec2 vUv;

    // 一个简单的伪随机函数
    float random (vec2 st) {
        return fract(sin(dot(st.xy, vec2(12.9898,78.233))) * 43758.5453123);
    }

    // 2D 噪点函数
    float noise (in vec2 st) {
        vec2 i = floor(st);
        vec2 f = fract(st);

        // 四个角的随机值
        float a = random(i);
        float b = random(i + vec2(1.0, 0.0));
        float c = random(i + vec2(0.0, 1.0));
        float d = random(i + vec2(1.0, 1.0));

        // 平滑插值
        vec2 u = f * f * (3.0 - 2.0 * f);

        return mix(a, b, u.x) +
                (c - a)* u.y * (1.0 - u.x) +
                (d - b) * u.x * u.y;
    }

    void main() {
      // 1. 像素化 UV 坐标
      // 将平滑的 UV 坐标强制分阶，形成网格
      vec2 pixelatedUV = floor(vUv * uResolution) / uResolution;

      // 2. 生成噪点值 (0.0 到 1.0)
      // 使用像素化后的 UV 来采样噪点，保证一个格子里颜色一样
      float n = noise(pixelatedUV * uNoiseScale * 10.0); 

      // 增加对比度，让像素点更明显
      n = step(0.5, n); // 或者使用 smoothstep(0.4, 0.6, n) 获得稍微柔和一点的过渡

      // 3. 混合颜色
      // 根据噪点值在两个定义的颜色之间混合
      vec3 finalColor = mix(uColor1, uColor2, n);

      // 4. 输出最终颜色
      gl_FragColor = vec4(finalColor, uOpacity);
      
      // 如果需要透明支持，取消下面这行的注释，并确保材质设置了 transparent={true}
      // if (uOpacity < 0.99) gl_FragColor.a = uOpacity; 
    }
  `
);

// 将这个自定义材质注册到 R3F 的系统中
extend({ PixelShaderImpl });

// 导出一个方便使用的 React 组件封装
export const PixelMaterial = (props) => {
  return <pixelShaderImpl {...props} />;
};

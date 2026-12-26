import * as THREE from "three";

/**
 * Estudio fotográfico virtual: paneles de luz que se reflejan en el vidrio y
 * el dorado. Se calcula una sola vez, así no hay que descargar un HDR.
 */
export function buildStudio(renderer: THREE.WebGLRenderer): THREE.Texture {
  const scene = new THREE.Scene();
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(20, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader:
        "varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader:
        "varying vec3 d; void main(){ float h = d.y*.5+.5; vec3 c = mix(vec3(.09,.05,.045), vec3(.46,.40,.36), smoothstep(.15,.95,h)); gl_FragColor = vec4(c,1.); }",
    }),
  );
  scene.add(shell);

  const panel = (
    color: string,
    power: number,
    size: [number, number],
    at: [number, number, number],
  ) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(...size),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(power),
        side: THREE.DoubleSide,
      }),
    );
    mesh.position.set(...at);
    mesh.lookAt(0, 0, 0);
    scene.add(mesh);
  };

  panel("#fff4ea", 16, [2.2, 11], [-9, 1.5, 2.6]); // softbox principal, izquierda
  panel("#ffe2d6", 9, [1.1, 10], [8.5, 0.5, 3.2]); // tira de contorno, derecha
  panel("#ffd9b0", 5, [5, 5], [5, 7, -6]); // contraluz cálido
  panel("#ffffff", 7, [8, 2.4], [0, 9, 3]); // luz superior
  panel("#ff9db0", 2.2, [6, 3], [-5, -7, 4]); // rebote rosado
  panel("#ffe8d8", 4, [1.4, 8], [-7, 0, -7]);
  // Banderas negras: recortan el metal y le dan contraste.
  panel("#050102", 1, [2.4, 12], [2.6, 0, 9]);
  panel("#050102", 1, [1.6, 12], [-4.6, 0, 9]);
  panel("#050102", 1, [3, 12], [9, 0, -2]);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(scene, 0.012);
  pmrem.dispose();
  scene.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    }
  });
  return target.texture;
}

import * as THREE from 'three';

function keyboardTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 680;
  const x = c.getContext('2d');
  x.fillStyle = '#11161a'; x.fillRect(0, 0, 1024, 680);
  x.fillStyle = '#1b2229';
  const rows = 5, cols = 14, kw = 60, kh = 58, gap = 10, ox = 32, oy = 36;
  for (let r = 0; r < rows; r++) for (let col = 0; col < cols; col++) {
    x.fillStyle = r === 0 ? '#232f3a' : '#222a33';
    x.beginPath(); x.roundRect(ox + col * (kw + gap), oy + r * (kh + gap), kw, kh, 8); x.fill();
  }
  x.fillStyle = '#28333f';
  x.beginPath(); x.roundRect(332, oy + 5 * (kh + gap), 360, kh, 8); x.fill();
  x.strokeStyle = '#33414f'; x.lineWidth = 2;
  x.beginPath(); x.roundRect(362, 520, 300, 120, 16); x.stroke();
  x.fillStyle = '#5b7187'; x.font = '600 26px monospace'; x.textAlign = 'center';
  x.fillText('mx101001', 512, 26);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createScene(container, screenCanvas) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('aria-hidden', 'true');

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x05080a, 9, 22);

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 1.35, 7.2);
  camera.lookAt(0, 0.55, 0);

  scene.add(new THREE.AmbientLight(0x8899aa, 0.85));
  const key = new THREE.DirectionalLight(0xdfeaff, 2.2);
  key.position.set(4, 6, 5); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  scene.add(key);
  const screenGlow = new THREE.PointLight(0x5ef2a0, 12, 7, 1.8);
  screenGlow.position.set(0, 1.3, 1.9);
  scene.add(screenGlow);

  const desk = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 40),
    new THREE.MeshStandardMaterial({ color: 0x0a0f11, roughness: 0.9, metalness: 0.1 })
  );
  desk.rotation.x = -Math.PI / 2; desk.position.y = -0.62; desk.receiveShadow = true;
  scene.add(desk);

  const grid = new THREE.GridHelper(26, 52, 0x1e4d3a, 0x12241c);
  grid.position.y = -0.61;
  grid.material.transparent = true; grid.material.opacity = 0.5;
  scene.add(grid);

  const alu = new THREE.MeshStandardMaterial({ color: 0x2a3138, roughness: 0.42, metalness: 0.82 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x12171c, roughness: 0.55, metalness: 0.6 });

  const pc = new THREE.Group();

  const base = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.13, 2.35), alu);
  base.position.y = -0.55; base.castShadow = true; base.receiveShadow = true;
  pc.add(base);

  const kb = new THREE.Mesh(
    new THREE.PlaneGeometry(3.34, 2.2),
    new THREE.MeshStandardMaterial({ map: keyboardTexture(), roughness: 0.7, metalness: 0.2 })
  );
  kb.rotation.x = -Math.PI / 2; kb.position.y = -0.48;
  pc.add(kb);

  const hinge = new THREE.Group();
  hinge.position.set(0, -0.5, -1.12);
  pc.add(hinge);

  const lid = new THREE.Group();
  lid.position.set(0, 1.12, 0);
  hinge.add(lid);
  lid.rotation.x = -0.1;

  const bezel = new THREE.Mesh(new THREE.BoxGeometry(3.5, 2.3, 0.09), dark);
  bezel.castShadow = true;
  lid.add(bezel);

  const tex = new THREE.CanvasTexture(screenCanvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const display = new THREE.Mesh(
    new THREE.PlaneGeometry(3.28, 2.05),
    new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
  );
  display.position.z = 0.055;
  lid.add(display);

  const backLogo = new THREE.Mesh(
    new THREE.CircleGeometry(0.26, 32),
    new THREE.MeshBasicMaterial({ color: 0x5ef2a0, transparent: true, opacity: 0.85 })
  );
  backLogo.position.set(0, 0, -0.055); backLogo.rotation.y = Math.PI;
  lid.add(backLogo);

  pc.position.y = 0.05;
  scene.add(pc);

  const pCount = 420;
  const pGeo = new THREE.BufferGeometry();
  const pos = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 18;
    pos[i * 3 + 1] = Math.random() * 6 - 1;
    pos[i * 3 + 2] = -Math.random() * 9 - 1;
  }
  pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0x5ef2a0, size: 0.035, transparent: true, opacity: 0.55 }));
  scene.add(particles);

  let tx = 0, ty = 0, bump = 0;
  function resize() {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const dist = camera.aspect < 0.6 ? 11.2 : camera.aspect < 0.9 ? 9.6 : camera.aspect < 1.3 ? 7.4 : 6.3;
    camera.position.set(0, 1.35, dist);
    camera.lookAt(0, 0.55, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const t = clock.getElapsedTime();
    bump *= 0.94;
    pc.rotation.y += ((tx * 0.42 + bump) - pc.rotation.y) * 0.06;
    pc.rotation.x += ((-ty * 0.1) - pc.rotation.x) * 0.06;
    pc.position.y = 0.05 + Math.sin(t * 0.9) * 0.035;
    particles.rotation.y = t * 0.012;
    screenGlow.intensity = 11 + Math.sin(t * 2.3) * 1.6;
    tex.needsUpdate = true;
    renderer.render(scene, camera);
  });

  return {
    setPointer(nx, ny) { tx = nx; ty = ny; },
    bumpCamera() { bump = 0.9; },
    setGlowColor(hex) { screenGlow.color.set(hex); },
    dispose() {
      window.removeEventListener('resize', resize);
      renderer.setAnimationLoop(null);
      renderer.dispose();
      container.removeChild(renderer.domElement);
    },
  };
}

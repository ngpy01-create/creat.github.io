const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 100);
camera.position.set(0, 1.15, 3.8);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(container.clientWidth, container.clientHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
container.appendChild(renderer.domElement);

scene.add(new THREE.DirectionalLight(0xffffff, 1.3), new THREE.AmbientLight(0x94a3b8, 0.9));

const bodyGroup = new THREE.Group();
scene.add(bodyGroup);

const boneMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35 });
const jointMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.4 });
const muscleMat = new THREE.MeshStandardMaterial({ color: 0xef4444, transparent: true, opacity: 0.88 });

// 頭、軀幹與骨盆骨架
const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), boneMat); head.position.y = 1.88;
const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.95, 12), boneMat); spine.position.y = 1.25;
const ribs = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.55, 16), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, wireframe: true })); ribs.position.y = 1.42;
const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.22, 16), boneMat); pelvis.position.y = 0.72;
bodyGroup.add(head, spine, ribs, pelvis);

// 右側上肢與可動肘關節
const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 16), jointMat); shoulder.position.set(0.36, 1.62, 0);
const humerus = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.58, 12), boneMat); humerus.position.set(0.36, 1.32, 0);
const elbowPivot = new THREE.Group(); elbowPivot.position.set(0.36, 1.02, 0);
const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 16), jointMat);
const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.54, 12), boneMat); forearm.position.set(0, -0.27, 0);
elbowPivot.add(elbow, forearm);
bodyGroup.add(shoulder, humerus, elbowPivot);

// 動態肌肉與起止點標記 (O/I)
const bicep = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 16), muscleMat);
bicep.scale.set(0.75, 2.4, 0.85); bicep.position.set(0.36, 1.32, 0.06);
bodyGroup.add(bicep);

const oiGroup = new THREE.Group();
const originDot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 12), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
originDot.position.set(0.36, 1.60, 0.07);
const insertionDot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 12), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
insertionDot.position.set(0, -0.10, 0.05);
elbowPivot.add(insertionDot); oiGroup.add(originDot); oiGroup.visible = false;
bodyGroup.add(oiGroup);

// 三大運動平面網格
const planesGroup = new THREE.Group();
const mkPlane = (c, rx, ry) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.22, side: THREE.DoubleSide }));
  m.rotation.set(rx, ry, 0); m.position.y = 1.15; return m;
};
planesGroup.add(mkPlane(0x38bdf8, 0, Math.PI/2), mkPlane(0xef4444, 0, 0), mkPlane(0xfacc15, Math.PI/2, 0));
planesGroup.visible = false; scene.add(planesGroup);

window.toggleLayer = (mode, btn) => {
  document.querySelectorAll('.btn-3d').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  oiGroup.visible = (mode === 'originInsertion');
  planesGroup.visible = (mode === 'planes');
  const hud = document.getElementById('hud-info');
  if (mode === 'originInsertion') hud.innerHTML = '<strong>起止點模式：</strong><span style="color:#38bdf8;">● 藍點=起點 (Origin)</span> ｜ <span style="color:#facc15;">● 黃點=止點 (Insertion)</span>';
  else if (mode === 'planes') hud.innerHTML = '<strong>三平面圖解：</strong><span style="color:#38bdf8;">藍=矢狀面</span> ｜ <span style="color:#f87171;">紅=額狀面</span> ｜ <span style="color:#facc15;">黃=水平面</span>';
  else hud.innerHTML = '<strong>全身透視：</strong>單指拖曳旋轉 3D 骨架與動態收縮肌肉。';
};

let isFlexing = false, angle = 0, dir = 1;
window.simulateFlexion = () => { isFlexing = true; angle = 0; dir = 1; };
window.highlightMuscle = (name, o, i) => {
  oiGroup.visible = true;
  document.getElementById('hud-info').innerHTML = `<strong>${name}</strong><br><span style="color:#38bdf8;">起點：</span>${o}<br><span style="color:#facc15;">止點：</span>${i}`;
  window.simulateFlexion(); window.scrollTo({ top: 0, behavior: 'smooth' });
};

let drag = false, px = 0;
container.addEventListener('pointerdown', e => { drag = true; px = e.clientX; });
window.addEventListener('pointerup', () => drag = false);
container.addEventListener('pointermove', e => {
  if (!drag) return;
  bodyGroup.rotation.y += (e.clientX - px) * 0.012;
  planesGroup.rotation.y = bodyGroup.rotation.y; px = e.clientX;
});

(function animate() {
  requestAnimationFrame(animate);
  if (isFlexing) {
    angle += 0.04 * dir; elbowPivot.rotation.x = -angle;
    bicep.scale.set(0.75 + angle * 0.35, 2.4 - angle * 0.55, 0.85 + angle * 0.4);
    if (angle >= 1.55) { dir = -1; document.getElementById('hud-info').innerHTML = '<strong>離心收縮 (Eccentric)：</strong>肌肉一邊煞車一邊被拉長下放...'; }
    else if (angle <= 0) { isFlexing = false; elbowPivot.rotation.x = 0; bicep.scale.set(0.75, 2.4, 0.85); document.getElementById('hud-info').innerHTML = '<strong>動作完成：</strong>向心縮短發力 → 離心拉長控制。'; }
    else if (dir === 1) document.getElementById('hud-info').innerHTML = '<strong>向心收縮 (Concentric)：</strong>肌肉縮短鼓起、止點向起點靠近...';
  }
  renderer.render(scene, camera);
})();

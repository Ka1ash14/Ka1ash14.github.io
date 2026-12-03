import {
  AdditiveBlending, BufferGeometry, Color, EdgesGeometry, Float32BufferAttribute, Group,
  Line, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry,
  Points, PointsMaterial, Scene, SRGBColorSpace, TextureLoader, Vector3, WebGLRenderer
} from './orbit-three.min.js';

const palette = [0xffae82, 0xffc48b, 0x80bbca, 0xfa926d, 0xa2c8e3, 0xffa26e, 0xf6c29e];
const stationWidth = 3.9;
const stationHeight = 1.95;

function addStars(scene) {
  let seed = 41;
  function random() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  [0.026, 0.056].forEach((size, layer) => {
    const positions = [];
    const colors = [];
    const tint = new Color();
    const count = layer ? 260 : 1750;
    for (let i = 0; i < count; i++) {
      positions.push((random() - 0.5) * 100, (random() - 0.5) * 61, random() * 36 - 29);
      tint.set(palette[Math.floor(random() * palette.length)]).multiplyScalar(0.35 + random() * 0.65);
      colors.push(tint.r, tint.g, tint.b);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
    scene.add(new Points(geometry, new PointsMaterial({
      color: 0xffffff,
      size,
      vertexColors: true,
      transparent: true,
      opacity: layer ? 0.82 : 0.7,
      depthWrite: false,
      blending: AdditiveBlending
    })));
  });
}

function makeStation(color, position, plane) {
  const station = new Group();
  station.position.copy(position);
  const borderMat = new LineBasicMaterial({ color, transparent: true, opacity: 0.8 });
  const image = new Mesh(plane, new MeshBasicMaterial({ color: 0x302122 }));
  const rim = new LineSegments(new EdgesGeometry(plane), borderMat);
  rim.position.z = 0.018;
  station.add(image, rim);

  for (const [radius, tilt, opacity] of [[2.55, -0.26, 0.68], [2.77, -0.26, 0.27]]) {
    const points = [];
    for (let i = 0; i <= 144; i++) {
      const angle = i / 144 * Math.PI * 2;
      points.push(new Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius * 0.55, -0.35));
    }
    const ring = new Line(new BufferGeometry().setFromPoints(points), new LineBasicMaterial({
      color, transparent: true, opacity, depthWrite: false
    }));
    ring.rotation.z = tilt;
    station.add(ring);
  }
  return { station, image, borderMat };
}

export async function createScene(container, sources, initial) {
  const scene = new Scene();
  const camera = new PerspectiveCamera(38, 1, 0.1, 130);
  const renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
  renderer.outputColorSpace = SRGBColorSpace;
  addStars(scene);

  const plane = new PlaneGeometry(stationWidth, stationHeight);
  const stations = sources.map((_, index) => {
    const position = new Vector3(
      (index - (sources.length - 1) / 2) * 8.6,
      Math.sin(index * 2.2) * 2.6,
      Math.cos(index * 2.05) * 1.9
    );
    const parts = makeStation(palette[index], position, plane);
    scene.add(parts.station);
    return parts;
  });
  const loader = new TextureLoader();
  const loadCover = async (index) => {
    const image = stations[index].image;
    const texture = await loader.loadAsync(sources[index]);
    texture.colorSpace = SRGBColorSpace;
    const aspect = texture.image.width / texture.image.height;
    texture.repeat.x = Math.min(1, (stationWidth / stationHeight) / aspect);
    texture.offset.x = (1 - texture.repeat.x) / 2;
    image.material.map = texture;
    image.material.color.setHex(0xffffff);
    image.material.needsUpdate = true;
  };

  let current = initial;
  let frame = 0;
  let lost = false;
  const eye = new Vector3();
  const target = new Vector3();
  const glow = stations.map(({ borderMat }) => borderMat);
  const draw = () => {
    if (lost) return;
    camera.position.copy(eye);
    camera.lookAt(target);
    renderer.render(scene, camera);
  };
  const pose = (index) => {
    const focus = stations[index].station.position;
    const distance = Math.max(5.8, 3.28 / Math.max(0.7, camera.aspect) + 2.2);
    return { position: focus.clone().add(new Vector3(0, 0, distance)), focus };
  };
  function move(index, instant = false) {
    if (current === index && !instant) return;
    current = index;
    cancelAnimationFrame(frame);
    frame = 0;
    glow.forEach((material, i) => { material.opacity = i === current ? 0.93 : 0.38; });
    const destination = pose(index);
    if (instant || document.hidden) {
      eye.copy(destination.position);
      target.copy(destination.focus);
      draw();
      return;
    }

    const from = eye.clone();
    const startTarget = target.clone();
    const distance = from.distanceTo(destination.position);
    const duration = Math.min(1390, 920 + distance * 10);
    const start = performance.now();

    function fly(now) {
      const progress = Math.min(1, (now - start) / duration);
      const ease = progress < 0.5 ? 4 * progress ** 3 : 1 - ((-2 * progress + 2) ** 3) / 2;
      const arc = Math.sin(Math.PI * progress) * Math.min(3.1, distance * 0.18);
      eye.lerpVectors(from, destination.position, ease);
      eye.z += arc;
      eye.y += arc * 0.3;
      target.lerpVectors(startTarget, destination.focus, ease);
      draw();
      frame = progress < 1 ? requestAnimationFrame(fly) : 0;
    }
    frame = requestAnimationFrame(fly);
  }

  function resize() {
    const { clientWidth, clientHeight } = container;
    if (!clientWidth || !clientHeight) return;
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(clientWidth, clientHeight, false);
    move(current, true);
  }

  try {
    await loadCover(initial);
  } catch (error) {
    renderer.dispose();
    throw error;
  }
  container.append(renderer.domElement);
  renderer.domElement.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    lost = true;
    container.closest('.service-orbit').classList.remove('orbit-rendered');
  });
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    lost = false;
    resize();
    container.closest('.service-orbit').classList.add('orbit-rendered');
  });
  new ResizeObserver(resize).observe(container);
  resize();
  sources.forEach((_, index) => {
    if (index !== initial) loadCover(index).then(draw).catch(() => {});
  });
  return { move };
}

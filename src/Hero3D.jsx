import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const COLS = 240, ROWS = 120 // ROWS = number of wires, COLS = points along each wire

export default function Hero3D() {
  const box = useRef(), stage = useRef()
  useEffect(() => {
    const el = box.current, space = stage.current
    let renderer
    // Without WebGL, just show the picture
    try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true }) } catch { el.classList.add('show'); return }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
    el.appendChild(renderer.domElement)
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(45, 1, .1, 100)
    camera.position.z = 7
    const viewHeight = 2 * 7 * Math.tan(Math.PI / 8) // world units visible at z = 0

    // The knot's own grid of points: each row is one wire running along it
    const knot = new THREE.TorusKnotGeometry(1.6, .45, COLS - 1, ROWS - 1)
    const count = COLS * ROWS
    const end = new Float32Array(count * 3), color = new Float32Array(count * 4), grid = new Float32Array(count * 2)
    const index = []
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const i = c * ROWS + r // same order as the knot's points
      end.set([c / (COLS - 1) - .5, .5 - r / (ROWS - 1), 0], i * 3)
      grid.set([c / (COLS - 1), r], i * 2)
      if (c < COLS - 1) index.push(i, i + ROWS)
    }
    const wires = new THREE.BufferGeometry()
    wires.setAttribute('position', knot.attributes.position)
    wires.setAttribute('end', new THREE.BufferAttribute(end, 3))
    wires.setAttribute('color', new THREE.BufferAttribute(color, 4))
    wires.setAttribute('grid', new THREE.BufferAttribute(grid, 2))
    wires.setIndex(index)
    const uniforms = { p: { value: 0 }, size: { value: 1 }, spin: { value: new THREE.Matrix4() }, tilt: { value: new THREE.Matrix4() } }
    const material = new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false,
      vertexShader: `
        attribute vec3 end; attribute vec4 color; attribute vec2 grid;
        uniform float p; uniform float size; uniform mat4 spin; uniform mat4 tilt;
        varying vec4 vColor;
        void main() {
          float t = smoothstep(0.0, 0.85, p);
          vec3 from = (spin * vec4(position, 1.0)).xyz;
          vec3 to = (tilt * vec4(end * size, 1.0)).xyz;
          // neighbouring points bend together, so each strand stays a wire
          float a = grid.x * 9.0 + grid.y * 0.37;
          vec3 bend = vec3(sin(a), cos(a * 1.3 + grid.y), sin(a * 0.7 + grid.y * 2.0));
          vec3 pos = mix(from, to, t) + bend * sin(t * 3.14159) * 1.1;
          float keep = mix(1.0, color.a, t);
          vec3 tint = mix(vec3(0.23, 0.51, 0.96), color.rgb, smoothstep(0.45, 0.9, p));
          vColor = vec4(tint, mix(0.3, 0.9, t) * keep * (1.0 - 0.8 * smoothstep(0.82, 1.0, p)));
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }`,
      fragmentShader: `varying vec4 vColor; void main() { gl_FragColor = vColor; }`,
    })
    const lines = new THREE.LineSegments(wires, material)
    lines.frustumCulled = false
    scene.add(lines)

    // The finished hologram: a real 3D head with glowing edges and scan lines
    const head = new THREE.Group()
    scene.add(head)
    const holo = new THREE.ShaderMaterial({
      uniforms: { fade: { value: 0 }, time: { value: 0 } }, transparent: true,
      vertexShader: `
        varying vec3 vNormal; varying vec3 vView; varying float vY;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal); vView = -mv.xyz; vY = position.y;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform float fade; uniform float time;
        varying vec3 vNormal; varying vec3 vView; varying float vY;
        void main() {
          vec3 n = normalize(vNormal);
          float rim = pow(1.0 - abs(dot(n, normalize(vView))), 2.0);
          float light = max(dot(n, normalize(vec3(-0.5, 0.4, 0.7))), 0.0);
          float scan = step(0.6, fract(vY * 90.0 - time * 1.5));
          float beam = smoothstep(0.04, 0.0, abs(vY - (fract(time * 0.18) * 1.2 - 0.6)));
          vec3 c = vec3(0.01, 0.07, 0.16) + vec3(0.04, 0.32, 0.6) * light + vec3(0.25, 0.85, 1.0) * (rim * 1.3 + beam * 0.5) + vec3(0.02, 0.12, 0.2) * scan;
          gl_FragColor = vec4(c, fade * (0.82 + rim * 0.18));
        }`,
    })
    const glow = { color: '#6fdcff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }
    const mesh = new THREE.MeshBasicMaterial({ ...glow, wireframe: true })
    const dots = new THREE.PointsMaterial({ ...glow, size: .006 })
    let skin, dead = false

    new GLTFLoader().load('./models/head.glb', gltf => {
      gltf.scene.traverse(o => {
        if (!o.isMesh) return
        skin = o.geometry
        ;[o.material].flat().forEach(m => { m.map?.dispose(); m.dispose() })
      })
      if (dead) return skin?.dispose()
      // Centre the head and make it 1 unit tall
      skin.computeBoundingBox()
      const b = skin.boundingBox, centre = b.getCenter(new THREE.Vector3()), height = b.max.y - b.min.y
      skin.translate(-centre.x, -centre.y, -centre.z)
      skin.scale(1 / height, 1 / height, 1 / height)
      head.add(new THREE.Mesh(skin, holo), new THREE.Mesh(skin, mesh), new THREE.Points(skin, dots))

      // Wires end as contour rings: slice the head at ROWS heights
      const pos = skin.attributes.position, idx = skin.index.array
      const rings = Array.from({ length: ROWS }, () => [])
      const ringY = r => .495 - r / (ROWS - 1) * .99
      const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
      for (let t = 0; t < idx.length; t += 3) {
        v.forEach((p, k) => p.fromBufferAttribute(pos, idx[t + k]))
        for (let k = 0; k < 3; k++) {
          const a = v[k], c = v[(k + 1) % 3]
          const first = Math.ceil((.495 - Math.max(a.y, c.y)) / .99 * (ROWS - 1))
          for (let r = Math.max(first, 0); r < ROWS && ringY(r) >= Math.min(a.y, c.y); r++) {
            if (a.y !== c.y) rings[r].push(a.clone().lerp(c, (ringY(r) - a.y) / (c.y - a.y)))
          }
        }
      }
      rings.forEach((ring, r) => {
        ring.sort((a, c) => Math.atan2(a.x, a.z) - Math.atan2(c.x, c.z))
        for (let c = 0; c < COLS; c++) {
          const i = c * ROWS + r
          const q = ring[Math.floor(c / COLS * ring.length)] || { x: 0, y: ringY(r), z: 0 }
          end.set([q.x, q.y, q.z], i * 3)
          color.set([.35, .82, 1, 1], i * 4)
        }
      })
      wires.attributes.color.needsUpdate = wires.attributes.end.needsUpdate = true
    })

    const mouse = { x: 0, y: 0 }
    const move = e => { mouse.x = e.clientX / innerWidth - .5; mouse.y = e.clientY / innerHeight - .5 }
    let angle = 0
    const frame = () => {
      const track = el.parentElement.getBoundingClientRect()
      const p = THREE.MathUtils.clamp(-track.top / ((track.height - innerHeight) * .75), 0, 1)
      angle += .003 + mouse.x * .02
      uniforms.spin.value.makeRotationFromEuler(new THREE.Euler(mouse.y, angle, 0))
      head.rotation.set(mouse.y * .4, mouse.x * 1.3 + Math.sin(performance.now() / 2200) * .35, 0)
      uniforms.tilt.value.makeRotationFromEuler(head.rotation)
      uniforms.p.value = p
      el.classList.toggle('show', p > .93) // greeting appears with the picture
      const fade = skin ? THREE.MathUtils.smoothstep(p, .75, 1) : 0
      holo.uniforms.fade.value = fade
      holo.uniforms.time.value = performance.now() / 1000
      mesh.opacity = fade * .14
      dots.opacity = fade * .5
      head.visible = fade > 0
      // Fade and lift the head away while the next section arrives
      const stay = THREE.MathUtils.smoothstep(track.bottom / innerHeight, .3, 1.15)
      el.style.opacity = stay
      head.position.y = (1 - stay) * 1.2
      renderer.render(scene, camera)
    }
    const resize = new ResizeObserver(() => {
      renderer.setSize(el.clientWidth, el.clientHeight)
      camera.aspect = el.clientWidth / el.clientHeight
      camera.updateProjectionMatrix()
      const size = space.offsetHeight / el.clientHeight * viewHeight
      uniforms.size.value = size
      head.scale.setScalar(size)
    })
    resize.observe(el)
    const seen = new IntersectionObserver(([e]) => renderer.setAnimationLoop(e.isIntersecting ? frame : null))
    seen.observe(el)
    addEventListener('pointermove', move)
    return () => {
      dead = true
      removeEventListener('pointermove', move)
      resize.disconnect(); seen.disconnect()
      renderer.setAnimationLoop(null)
      ;[knot, wires, material, skin, holo, mesh, dots].forEach(x => x?.dispose())
      renderer.dispose(); renderer.domElement.remove()
    }
  }, [])
  return (
    <div ref={box} className="hero3d">
      <div ref={stage} className="stage" role="img" aria-label="Holographic 3D head" />
      <div className="hello">
        <svg viewBox="0 0 160 110" aria-hidden="true">
          <path className="line" pathLength="1" d="M150 8 C 90 0, 40 20, 52 52 C 62 78, 98 52, 70 42 C 44 34, 24 66, 10 96" />
          <path className="head" pathLength="1" d="M8 74 L 10 97 L 32 90" />
        </svg>
        <p>Hi there, I’m Kevin.</p>
        <small>Full-stack Developer (Junior)</small>
      </div>
    </div>
  )
}

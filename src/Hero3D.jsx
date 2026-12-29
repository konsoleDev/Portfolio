import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { me } from './data.js'

const COLS = 240, ROWS = 120 // ROWS = number of wires, COLS = points along each wire

export default function Hero3D() {
  const box = useRef(), photo = useRef()
  useEffect(() => {
    const el = box.current, img = photo.current
    let renderer
    // Without WebGL, just show the picture
    try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true }) } catch { img.style.opacity = 1; el.classList.add('show'); return }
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
          vColor = vec4(tint, mix(0.3, 0.9, t) * keep * (1.0 - smoothstep(0.86, 1.0, p)));
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }`,
      fragmentShader: `varying vec4 vColor; void main() { gl_FragColor = vColor; }`,
    })
    const lines = new THREE.LineSegments(wires, material)
    lines.frustumCulled = false
    scene.add(lines)

    // The finished picture: a smooth surface that bulges towards the viewer
    const plane = new THREE.PlaneGeometry(1, 1, 200, 200)
    const surfaceMaterial = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: .02, opacity: 0 })
    const surface = new THREE.Mesh(plane, surfaceMaterial)
    scene.add(surface)

    let texture, dead = false
    const picture = new Image()
    picture.onload = () => {
      if (dead) return
      const S = 256
      const canvas = () => Object.assign(document.createElement('canvas'), { width: S, height: S }).getContext('2d', { willReadFrequently: true })
      const sharp = canvas(), soft = canvas()
      sharp.drawImage(picture, 0, 0, S, S)
      soft.filter = 'blur(12px)'
      soft.drawImage(picture, 0, 0, S, S)
      const pixels = sharp.getImageData(0, 0, S, S).data, blur = soft.getImageData(0, 0, S, S).data
      const at = (u, v) => (Math.round(v * (S - 1)) * S + Math.round(u * (S - 1))) * 4
      const depth = (u, v) => blur[at(u, v) + 3] / 255 * .14
      for (let i = 0; i < count; i++) {
        const u = end[i * 3] + .5, v = .5 - end[i * 3 + 1], n = at(u, v)
        color.set([pixels[n] / 255, pixels[n + 1] / 255, pixels[n + 2] / 255, pixels[n + 3] / 255], i * 4)
        end[i * 3 + 2] = depth(u, v)
      }
      wires.attributes.color.needsUpdate = wires.attributes.end.needsUpdate = true
      const points = plane.attributes.position
      for (let i = 0; i < points.count; i++) points.setZ(i, depth(points.getX(i) + .5, .5 - points.getY(i)))
      texture = new THREE.Texture(picture)
      texture.colorSpace = THREE.SRGBColorSpace
      texture.needsUpdate = true
      surfaceMaterial.map = texture
      surfaceMaterial.needsUpdate = true
    }
    picture.src = me.photo

    const mouse = { x: 0, y: 0 }
    const move = e => { mouse.x = e.clientX / innerWidth - .5; mouse.y = e.clientY / innerHeight - .5 }
    let angle = 0
    const frame = () => {
      const track = el.parentElement.getBoundingClientRect()
      const p = THREE.MathUtils.clamp(-track.top / ((track.height - innerHeight) * .85), 0, 1)
      angle += .003 + mouse.x * .02
      uniforms.spin.value.makeRotationFromEuler(new THREE.Euler(mouse.y, angle, 0))
      surface.rotation.set(mouse.y * .25, mouse.x * .55 + Math.sin(performance.now() / 1800) * .12, 0)
      uniforms.tilt.value.makeRotationFromEuler(surface.rotation)
      uniforms.p.value = p
      el.classList.toggle('show', p > .93) // greeting appears with the picture
      surfaceMaterial.opacity = texture ? THREE.MathUtils.smoothstep(p, .82, 1) : 0
      surface.visible = surfaceMaterial.opacity > 0
      renderer.render(scene, camera)
    }
    const resize = new ResizeObserver(() => {
      renderer.setSize(el.clientWidth, el.clientHeight)
      camera.aspect = el.clientWidth / el.clientHeight
      camera.updateProjectionMatrix()
      const size = img.offsetHeight / el.clientHeight * viewHeight
      uniforms.size.value = size
      surface.scale.setScalar(size)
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
      ;[knot, wires, material, plane, surfaceMaterial, texture].forEach(x => x?.dispose())
      renderer.dispose(); renderer.domElement.remove()
    }
  }, [])
  return (
    <div ref={box} className="hero3d">
      <img ref={photo} src={me.photo} alt="Person in the 3D picture" />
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

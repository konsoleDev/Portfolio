import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Gem in the hero that leans towards the cursor
function Gem() {
  const ref = useRef();
  const mouse = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const move = (e) => {
      mouse.current = {
        x: e.clientX / innerWidth - 0.5,
        y: e.clientY / innerHeight - 0.5,
      };
    };
    addEventListener("pointermove", move);
    return () => removeEventListener("pointermove", move);
  }, []);
  useFrame((_, d) => {
    if (still) return;
    ref.current.rotation.y += d * 0.2 + mouse.current.x * d;
    ref.current.rotation.x += (mouse.current.y - ref.current.rotation.x) * 0.05;
  });
  return (
    <mesh ref={ref}>
      <icosahedronGeometry args={[2, 1]} />
      <meshBasicMaterial color="#e8b84a" wireframe />
    </mesh>
  );
}

// One skill per face, drawn on small (256px) textures
function Cube({ labels }) {
  const ref = useRef();
  const textures = useMemo(
    () =>
      labels.map((label) => {
        const c = document.createElement("canvas");
        c.width = c.height = 256;
        const g = c.getContext("2d");
        g.fillStyle = "#141a5c";
        g.fillRect(0, 0, 256, 256);
        g.strokeStyle = "#e8b84a";
        g.lineWidth = 8;
        g.strokeRect(4, 4, 248, 248);
        g.fillStyle = "#fff";
        g.font = "bold 34px sans-serif";
        g.textAlign = "center";
        g.fillText(label, 128, 140, 230);
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
      }),
    [labels],
  );
  // Textures made by hand must be disposed by hand
  useEffect(() => () => textures.forEach((t) => t.dispose()), [textures]);
  useFrame((_, d) => {
    if (still) return;
    ref.current.rotation.x += d * 0.4;
    ref.current.rotation.y += d * 0.6;
  });
  return (
    <mesh ref={ref} rotation={[0.5, 0.7, 0]}>
      <boxGeometry args={[2.6, 2.6, 2.6]} />
      {textures.map((t, i) => (
        <meshBasicMaterial key={i} attach={`material-${i}`} map={t} />
      ))}
    </mesh>
  );
}

// Renders only while visible on screen
export default function Scene({ type, labels }) {
  const box = useRef();
  const [seen, setSeen] = useState(true);
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => setSeen(e.isIntersecting));
    o.observe(box.current);
    return () => o.disconnect();
  }, []);
  return (
    <div ref={box} className={`scene ${type}`} aria-hidden="true">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 6] }}
        frameloop={seen && !still ? "always" : "demand"}
      >
        {type === "gem" ? <Gem /> : <Cube labels={labels} />}
      </Canvas>
    </div>
  );
}

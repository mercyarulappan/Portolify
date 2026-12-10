import React, { useRef, useState, Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, ContactShadows, Float } from '@react-three/drei'
import Doraemon from './Doraemon.jsx'

const Cloud = ({ p, s = 1 }) => (
  <Float speed={1.2} floatIntensity={1.5} position={p}>
    <group scale={s}>
      {[[-0.6, 0, 0, 0.55], [0, 0.2, 0, 0.75], [0.7, 0, 0, 0.5]].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]}><sphereGeometry args={[r, 32, 32]} /><meshStandardMaterial color="#fff" roughness={0.9} /></mesh>
      ))}
    </group>
  </Float>
)

export default function App() {
  const action = useRef({ name: '', stamp: 0 })
  const [active, setActive] = useState('')
  const run = (name) => {
    action.current = { name, stamp: performance.now() }
    setActive(name); setTimeout(() => setActive(''), 1300)
  }
  return (
    <>
      <Canvas className="canvas" shadows camera={{ position: [0, 1.2, 7.5], fov: 40 }} dpr={[1, 2]}>
        <ambientLight intensity={0.9} />
        <directionalLight position={[4, 6, 5]} intensity={2.2} castShadow shadow-mapSize={[1024, 1024]} />
        <pointLight position={[-5, 2, 3]} intensity={30} color="#9fdcff" />
        <Suspense fallback={null}>
          <Float speed={1.5} rotationIntensity={0.15} floatIntensity={0.35}>
            <group onClick={() => run('jump')} onPointerOver={() => (document.body.style.cursor = 'pointer')} onPointerOut={() => (document.body.style.cursor = 'auto')}>
              <Doraemon action={action} />
            </group>
          </Float>
          <Cloud p={[-4, 2.5, -3]} s={1.2} /><Cloud p={[4.5, 3, -4]} /><Cloud p={[3.5, -1, -2]} s={0.7} />
          <ContactShadows position={[0, -2, 0]} opacity={0.35} scale={9} blur={2.6} far={4} />
        </Suspense>
        <OrbitControls enablePan={false} minDistance={5} maxDistance={11} maxPolarAngle={Math.PI / 1.9} />
      </Canvas>

      <div className="ui">
        <div className="top">
          <div className="logo">Dora<span>emon</span> 3D</div>
          <nav className="menu">
            {['jump', 'spin', 'wave'].map(n => (
              <button key={n} className={'chip' + (active === n ? ' on' : '')} onClick={() => run(n)}>{n[0].toUpperCase() + n.slice(1)}</button>
            ))}
          </nav>
        </div>
        <div className="hero">
          <h1>Meet your robot cat friend.</h1>
          <p>Drag to rotate, scroll to zoom, click him to make him jump.</p>
        </div>
        <div className="bottom">
          <button className="cta" onClick={() => run('wave')}>Say hello</button>
          <span className="hint">His head follows your cursor.</span>
        </div>
      </div>
    </>
  )
}

import React, { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const BLUE = '#0a9be6', WHITE = '#ffffff', RED = '#e8242b', GOLD = '#ffd400'

// Glossy "toy plastic" material shared by all parts
const Mat = ({ color }) => <meshPhysicalMaterial color={color} roughness={0.35} clearcoat={0.8} clearcoatRoughness={0.25} />
const Ball = ({ c, r = 1, p = [0, 0, 0], s = [1, 1, 1] }) => (
  <mesh position={p} scale={s} castShadow><sphereGeometry args={[r, 48, 48]} /><Mat color={c} /></mesh>
)

export default function Doraemon({ action }) {
  const root = useRef(), head = useRef(), armL = useRef(), armR = useRef(), tail = useRef(), eyes = useRef()
  const t0 = useRef(0)

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    const { x, y } = state.pointer
    // head follows pointer
    head.current.rotation.y = THREE.MathUtils.lerp(head.current.rotation.y, x * 0.6, 0.08)
    head.current.rotation.x = THREE.MathUtils.lerp(head.current.rotation.x, -y * 0.3, 0.08)
    tail.current.position.x = Math.sin(t * 4) * 0.12
    // idle breathing
    root.current.scale.y = 1 + Math.sin(t * 2) * 0.012
    // blink every ~3.5s
    const blink = (t % 3.5) < 0.12 ? 0.1 : 1
    eyes.current.scale.y = THREE.MathUtils.lerp(eyes.current.scale.y, blink, 0.5)
    // actions
    if (action.current.stamp !== t0.current) { t0.current = action.current.stamp; action.current.start = t }
    const e = t - (action.current.start ?? -9), name = action.current.name
    let jump = 0, spin = 0, wave = 0
    if (name === 'jump' && e < 0.8) jump = Math.sin((e / 0.8) * Math.PI) * 1.1
    if (name === 'spin' && e < 1.2) spin = (1 - Math.pow(1 - e / 1.2, 3)) * Math.PI * 2
    if (name === 'wave' && e < 2) wave = Math.sin(e * 14) * 0.5 + 2.4
    root.current.position.y = jump
    root.current.rotation.y = spin
    armR.current.rotation.z = THREE.MathUtils.lerp(armR.current.rotation.z, wave ? wave : -0.5, 0.2)
    armL.current.rotation.z = 0.5 + Math.sin(t * 2) * 0.03
  })

  return (
    <group ref={root} position={[0, -0.2, 0]}>
      {/* HEAD */}
      <group ref={head} position={[0, 1.75, 0]}>
        <Ball c={BLUE} r={1.35} />
        <Ball c={WHITE} r={1} p={[0, -0.12, 0.55]} s={[1.02, 0.95, 0.62]} />
        {/* eyes */}
        <group ref={eyes} position={[0, 0.62, 1.08]}>
          {[-0.3, 0.3].map((x, i) => (
            <group key={i} position={[x, 0, 0]}>
              <Ball c={WHITE} r={0.32} s={[0.9, 1.15, 0.45]} />
              <mesh position={[x > 0 ? -0.1 : 0.1, -0.02, 0.15]}><sphereGeometry args={[0.07, 24, 24]} /><meshStandardMaterial color="#111" roughness={0.1} /></mesh>
            </group>
          ))}
          {/* eye outline rings */}
          {[-0.3, 0.3].map((x, i) => (
            <mesh key={i} position={[x, 0, 0.04]} scale={[0.9, 1.15, 1]}><torusGeometry args={[0.32, 0.018, 12, 48]} /><meshStandardMaterial color="#111" /></mesh>
          ))}
        </group>
        {/* nose */}
        <Ball c={RED} r={0.16} p={[0, 0.3, 1.34]} />
        <mesh position={[0, 0.3, 1.34]}><sphereGeometry args={[0.16, 24, 24]} /><meshPhysicalMaterial color={RED} clearcoat={1} roughness={0.1} /></mesh>
        {/* mouth */}
        <mesh position={[0, 0.12, 1.3]}><cylinderGeometry args={[0.014, 0.014, 0.35, 8]} /><meshStandardMaterial color="#111" /></mesh>
        <mesh position={[0, 0.55, 1.1]} rotation={[0.1, 0, Math.PI]}><torusGeometry args={[0.7, 0.022, 10, 64, Math.PI]} /><meshStandardMaterial color="#111" /></mesh>
        {/* whiskers */}
        {[-1, 1].map(side => [-0.14, 0, 0.14].map((a, i) => (
          <mesh key={side + '' + i} position={[side * 0.62, 0.22 - i * 0.14, 1.12]} rotation={[0, side * -0.45, side * -1 * (Math.PI / 2 + a * 1.8)]}>
            <cylinderGeometry args={[0.012, 0.012, 0.62, 8]} /><meshStandardMaterial color="#111" />
          </mesh>
        )))}
      </group>

      {/* COLLAR + BELL */}
      <mesh position={[0, 0.72, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.78, 0.13, 20, 64]} /><Mat color={RED} /></mesh>
      <Ball c={GOLD} r={0.2} p={[0, 0.52, 0.8]} />
      <mesh position={[0, 0.52, 0.99]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.1, 0.1, 0.02, 24]} /><meshStandardMaterial color="#b88a00" /></mesh>

      {/* BODY + BELLY + POCKET */}
      <Ball c={BLUE} r={0.95} p={[0, -0.05, 0]} s={[1, 1.15, 0.92]} />
      <Ball c={WHITE} r={0.7} p={[0, -0.05, 0.38]} s={[1, 1.05, 0.55]} />
      <mesh position={[0, -0.1, 0.9]} rotation={[0, 0, Math.PI]}><torusGeometry args={[0.45, 0.022, 10, 64, Math.PI]} /><meshStandardMaterial color="#222" /></mesh>

      {/* ARMS */}
      <group ref={armL} position={[-0.85, 0.35, 0]}>
        <mesh position={[-0.2, -0.35, 0]} rotation={[0, 0, 0.4]}><capsuleGeometry args={[0.2, 0.55, 8, 20]} /><Mat color={BLUE} /></mesh>
        <Ball c={WHITE} r={0.24} p={[-0.45, -0.75, 0]} />
      </group>
      <group ref={armR} position={[0.85, 0.35, 0]}>
        <mesh position={[0.2, -0.35, 0]} rotation={[0, 0, -0.4]}><capsuleGeometry args={[0.2, 0.55, 8, 20]} /><Mat color={BLUE} /></mesh>
        <Ball c={WHITE} r={0.24} p={[0.45, -0.75, 0]} />
      </group>

      {/* LEGS / FEET */}
      {[-0.42, 0.42].map((x, i) => (
        <group key={i} position={[x, -1.0, 0.1]}>
          <Ball c={BLUE} r={0.38} p={[0, 0.1, 0]} />
          <Ball c={WHITE} r={0.42} p={[0, -0.18, 0.18]} s={[1, 0.55, 1.25]} />
        </group>
      ))}

      {/* TAIL */}
      <group ref={tail} position={[0, -0.7, -0.95]}>
        <mesh rotation={[-0.8, 0, 0]}><cylinderGeometry args={[0.03, 0.03, 0.4, 8]} /><meshStandardMaterial color="#111" /></mesh>
        <Ball c={RED} r={0.2} p={[0, 0.2, -0.15]} />
      </group>
    </group>
  )
}

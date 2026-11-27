'use client'

import { useRef, type ComponentRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Edges, OrbitControls, PerformanceMonitor } from '@react-three/drei'
import { MathUtils, type Group, type MeshStandardMaterial } from 'three'

import { ZONE_INFO, type Zone } from './data'

type SceneProps = {
  hover: Zone | null
  onHover: (z: Zone | null) => void
  laptopOpen: boolean
  screenColor: string
  onLowPerf: () => void
  onFail: () => void
}

const ZONES: { id: Zone; pos: [number, number, number]; size: [number, number, number] }[] = [
  { id: 'cpu', pos: [-0.5, 0.1, 0], size: [0.85, 0.16, 1.5] },
  { id: 'gpu', pos: [0.45, 0.1, -0.45], size: [0.85, 0.16, 0.95] },
  { id: 'npu', pos: [0.45, 0.1, 0.5], size: [0.85, 0.16, 0.5] },
]

function ChipZone({
  id,
  pos,
  size,
  active,
  onHover,
}: {
  id: Zone
  pos: [number, number, number]
  size: [number, number, number]
  active: boolean
  onHover: (z: Zone | null) => void
}) {
  const mat = useRef<MeshStandardMaterial>(null)
  const mesh = useRef<Group>(null)
  const color = ZONE_INFO[id].color
  useFrame((_, dt) => {
    if (mat.current) mat.current.emissiveIntensity = MathUtils.damp(mat.current.emissiveIntensity, active ? 2.4 : 0.25, 8, dt)
    if (mesh.current) {
      const s = MathUtils.damp(mesh.current.scale.y, active ? 2.2 : 1, 8, dt)
      mesh.current.scale.set(1, s, 1)
    }
  })
  return (
    <group
      ref={mesh}
      position={pos}
      onPointerOver={(e) => {
        e.stopPropagation()
        document.body.style.cursor = 'pointer'
        onHover(id)
      }}
      onPointerOut={() => {
        document.body.style.cursor = ''
        onHover(null)
      }}
    >
      <mesh>
        <boxGeometry args={size} />
        <meshStandardMaterial ref={mat} color={color} emissive={color} emissiveIntensity={0.25} roughness={0.4} />
      </mesh>
    </group>
  )
}

function Chip({ hover, onHover, x, y, scale }: { hover: Zone | null; onHover: SceneProps['onHover']; x: number; y: number; scale: number }) {
  const outer = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (!outer.current) return
    const t = clock.elapsedTime
    outer.current.rotation.y = Math.sin(t * 0.4) * 0.35
    outer.current.position.y = y + Math.sin(t * 0.9) * 0.08
  })
  const pins = Array.from({ length: 6 }, (_, i) => -0.9 + i * 0.36)
  return (
    <group position={[x, y, 0]} scale={scale}>
      <group ref={outer}>
        <group rotation={[0.9, 0, 0]}>
          <mesh>
            <boxGeometry args={[2.3, 0.14, 2.3]} />
            <meshStandardMaterial color="#9bd8ff" transparent opacity={0.28} roughness={0.2} depthWrite={false} />
            <Edges color="#00c7fd" />
          </mesh>
          {ZONES.map((z) => (
            <ChipZone key={z.id} {...z} active={hover === z.id} onHover={onHover} />
          ))}
          {pins.map((p) =>
            [
              [p, 0, 1.22],
              [p, 0, -1.22],
              [1.22, 0, p],
              [-1.22, 0, p],
            ].map((pos, k) => (
              <mesh key={`${p}-${k}`} position={pos as [number, number, number]}>
                <boxGeometry args={[0.12, 0.05, 0.12]} />
                <meshStandardMaterial color="#c9a227" metalness={0.8} roughness={0.3} />
              </mesh>
            )),
          )}
        </group>
      </group>
    </group>
  )
}

function Laptop({ x, y, scale, open, screenColor }: { x: number; y: number; scale: number; open: boolean; screenColor: string }) {
  const root = useRef<Group>(null)
  const lid = useRef<Group>(null)
  const screen = useRef<MeshStandardMaterial>(null)
  useFrame(({ clock }, dt) => {
    if (root.current) root.current.position.y = y + Math.sin(clock.elapsedTime * 0.8 + 1) * 0.09
    if (lid.current) lid.current.rotation.x = MathUtils.damp(lid.current.rotation.x, open ? -0.22 : Math.PI / 2, 3.5, dt)
    if (screen.current) screen.current.emissiveIntensity = MathUtils.damp(screen.current.emissiveIntensity, open ? 1.1 : 0, 4, dt)
  })
  return (
    <group position={[x, y, 0]} scale={scale}>
      <group ref={root} rotation={[0.35, -0.5, 0]}>
        <mesh>
          <boxGeometry args={[2.2, 0.1, 1.5]} />
          <meshStandardMaterial color="#27324a" roughness={0.5} metalness={0.4} />
        </mesh>
        <mesh position={[0, 0.056, -0.1]}>
          <boxGeometry args={[1.8, 0.01, 0.8]} />
          <meshStandardMaterial color="#0b1224" />
        </mesh>
        <mesh position={[0, 0.056, 0.5]}>
          <boxGeometry args={[0.7, 0.01, 0.3]} />
          <meshStandardMaterial color="#3a4764" />
        </mesh>
        <group ref={lid} position={[0, 0.05, -0.75]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh position={[0, 0.7, 0]}>
            <boxGeometry args={[2.2, 1.4, 0.06]} />
            <meshStandardMaterial color="#27324a" roughness={0.5} metalness={0.4} />
          </mesh>
          <mesh position={[0, 0.7, 0.035]}>
            <planeGeometry args={[2.0, 1.2]} />
            <meshStandardMaterial ref={screen} color="#02060f" emissive={screenColor} emissiveIntensity={0} />
          </mesh>
        </group>
      </group>
    </group>
  )
}

function Rig({ hover, onHover, laptopOpen, screenColor }: Pick<SceneProps, 'hover' | 'onHover' | 'laptopOpen' | 'screenColor'>) {
  const { viewport } = useThree()
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  const hovering = useRef(false)
  const w = viewport.width
  const h = viewport.height
  const scale = MathUtils.clamp(w / 11, 0.35, 0.8)
  const edge = w / 2 - 1.5 * scale

  useFrame(() => {
    const c = controls.current
    if (!c) return
    c.autoRotate = hovering.current
    const az = c.getAzimuthalAngle()
    if (az > 0.38) c.autoRotateSpeed = Math.abs(c.autoRotateSpeed)
    if (az < -0.38) c.autoRotateSpeed = -Math.abs(c.autoRotateSpeed)
  })

  return (
    <>
      <OrbitControls
        ref={controls}
        enablePan={false}
        enableZoom={false}
        enableDamping
        dampingFactor={0.08}
        minAzimuthAngle={-0.45}
        maxAzimuthAngle={0.45}
        minPolarAngle={1.3}
        maxPolarAngle={1.75}
        autoRotateSpeed={0.8}
        onStart={() => (hovering.current = true)}
        onEnd={() => (hovering.current = false)}
      />
      <mesh
        position={[0, 0, -3]}
        visible={false}
        onPointerEnter={() => (hovering.current = true)}
        onPointerLeave={() => (hovering.current = false)}
      >
        <planeGeometry args={[40, 40]} />
      </mesh>
      <Chip hover={hover} onHover={onHover} x={-edge} y={h * 0.14} scale={scale} />
      <Laptop x={edge} y={-h * 0.08} scale={scale} open={laptopOpen} screenColor={screenColor} />
      <gridHelper args={[40, 40, '#0068b5', '#0b2a55']} position={[0, -h * 0.5 - 0.2, 0]} />
      <mesh position={[0, -h * 0.5 - 0.25, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#071127" roughness={1} />
      </mesh>
    </>
  )
}

export default function DeskScene({ hover, onHover, laptopOpen, screenColor, onLowPerf, onFail }: SceneProps) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 1.2, 9.5], fov: 40 }}
      gl={{ antialias: true, powerPreference: 'low-power' }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener('webglcontextlost', onFail)
      }}
      aria-hidden="true"
    >
      <PerformanceMonitor onFallback={onLowPerf} />
      <fog attach="fog" args={['#050b1a', 10, 24]} />
      <ambientLight intensity={0.7} />
      <directionalLight position={[4, 6, 5]} intensity={1.4} />
      <pointLight position={[-4, 2, 3]} intensity={12} color="#00c7fd" />
      <Rig hover={hover} onHover={onHover} laptopOpen={laptopOpen} screenColor={screenColor} />
    </Canvas>
  )
}

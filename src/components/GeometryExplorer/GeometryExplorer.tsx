import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'

type GeometryType = 
  | 'sphere' | 'plane' | 'cone' | 'cylinder' | 'torus'
  | 'circle' | 'ring' | 'icosahedron'

interface GeometryConfig {
  type: GeometryType
  name: string
  parameters: Record<string, number | boolean>
  defaultParams: Record<string, number | boolean>
}

const GEOMETRY_CONFIGS: GeometryConfig[] = [
  {
    type: 'sphere',
    name: 'Esfera',
    parameters: { radius: 1, widthSeg: 32, heightSeg: 16 },
    defaultParams: { radius: 1, widthSeg: 32, heightSeg: 16 }
  },
  {
    type: 'plane',
    name: 'Plano',
    parameters: { width: 2, height: 2, widthSeg: 1, heightSeg: 1 },
    defaultParams: { width: 2, height: 2, widthSeg: 1, heightSeg: 1 }
  },
  {
    type: 'cone',
    name: 'Cono',
    parameters: { radius: 1, height: 2, radialSeg: 16 },
    defaultParams: { radius: 1, height: 2, radialSeg: 16 }
  },
  {
    type: 'cylinder',
    name: 'Cilindro',
    parameters: { rTop: 1, rBottom: 1, height: 2, radialSeg: 16 },
    defaultParams: { rTop: 1, rBottom: 1, height: 2, radialSeg: 16 }
  },
  {
    type: 'torus',
    name: 'Toro',
    parameters: { radius: 1, tube: 0.3, radialSeg: 16, tubularSeg: 64 },
    defaultParams: { radius: 1, tube: 0.3, radialSeg: 16, tubularSeg: 64 }
  },
  {
    type: 'circle',
    name: 'Círculo',
    parameters: { radius: 1, segments: 32 },
    defaultParams: { radius: 1, segments: 32 }
  },
  {
    type: 'ring',
    name: 'Anillo',
    parameters: { innerR: 0.5, outerR: 1, segments: 32 },
    defaultParams: { innerR: 0.5, outerR: 1, segments: 32 }
  },
  {
    type: 'icosahedron',
    name: 'Icosaedro',
    parameters: { radius: 1, detail: 0 },
    defaultParams: { radius: 1, detail: 0 }
  }
]

export function GeometryExplorer() {
  const mountRef = useRef<HTMLDivElement | null>(null)
  const sceneRef = useRef<THREE.Scene | null>(null)
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null)
  const currentMeshRef = useRef<THREE.Mesh | null>(null)
  const animRef = useRef<number | null>(null)

  const [selectedGeometry, setSelectedGeometry] = useState<GeometryType>('sphere')
  const [wireframe, setWireframe] = useState<boolean>(() => {
    return localStorage.getItem("wireframe") === "true"
  })
  const [autoRotate, setAutoRotate] = useState<boolean>(() => {
    return localStorage.getItem("autoRotate") !== "false"
  })

  const wireframeRef = useRef(wireframe)
  const autoRotateRef = useRef(autoRotate)
  useEffect(() => {
    wireframeRef.current = wireframe
    localStorage.setItem("wireframe", String(wireframe))
  }, [wireframe])

  useEffect(() => {
    autoRotateRef.current = autoRotate
    localStorage.setItem("autoRotate", String(autoRotate))
  }, [autoRotate])

  const createGeometry = (type: GeometryType) => {
    switch (type) {
      case 'sphere':
        return new THREE.SphereGeometry(1, 32, 16)
      case 'plane':
        return new THREE.PlaneGeometry(2, 2, 1, 1)
      case 'cone':
        return new THREE.ConeGeometry(1, 2, 16)
      case 'cylinder':
        return new THREE.CylinderGeometry(1, 1, 2, 16)
      case 'torus':
        return new THREE.TorusGeometry(1, 0.3, 16, 64)
      case 'circle':
        return new THREE.CircleGeometry(1, 32)
      case 'ring':
        return new THREE.RingGeometry(0.5, 1, 32)
      case 'icosahedron':
        return new THREE.IcosahedronGeometry(1, 0)
      default:
        return new THREE.BoxGeometry(1, 1, 1)
    }
  }

  const updateGeometry = () => {
    if (!currentMeshRef.current || !sceneRef.current) return

    const oldGeometry = currentMeshRef.current.geometry
    const oldMaterial = currentMeshRef.current.material
    sceneRef.current.remove(currentMeshRef.current)
    oldGeometry.dispose()
    if (oldMaterial) {
      if (Array.isArray(oldMaterial)) {
        oldMaterial.forEach(mat => mat.dispose())
      } else {
        oldMaterial.dispose()
      }
    }

    const newGeometry = createGeometry(selectedGeometry)
    const material = new THREE.MeshPhongMaterial({ 
      color: '#44aa88', 
      wireframe: wireframeRef.current,
      side: selectedGeometry === 'plane' ? THREE.DoubleSide : THREE.FrontSide
    })
    const newObject = new THREE.Mesh(newGeometry, material)
    
    currentMeshRef.current = newObject as THREE.Mesh
    sceneRef.current.add(newObject)
  }

  const handleGeometryChange = (type: GeometryType) => {
    setSelectedGeometry(type)
  }

  useEffect(() => {
    if (!mountRef.current) return
    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x0a0a0a)
    sceneRef.current = scene

    const { width, height } = mountRef.current.getBoundingClientRect()
    const camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000)
    camera.position.set(3, 2, 4)
    cameraRef.current = camera

    if (rendererRef.current) {
      rendererRef.current.dispose()
      if (mountRef.current.contains(rendererRef.current.domElement)) {
        mountRef.current.removeChild(rendererRef.current.domElement)
      }
    }
    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setSize(width, height)
    renderer.setPixelRatio(window.devicePixelRatio)
    rendererRef.current = renderer
    mountRef.current.appendChild(renderer.domElement)

    const ambient = new THREE.AmbientLight(0xffffff, 0.35)
    const dir = new THREE.DirectionalLight(0xffffff, 0.9)
    dir.position.set(5, 5, 5)
    scene.add(ambient, dir)

    const geometry = createGeometry(selectedGeometry)
    const material = new THREE.MeshPhongMaterial({ 
      color: '#44aa88', 
      wireframe: wireframeRef.current,
      side: selectedGeometry === 'plane' ? THREE.DoubleSide : THREE.FrontSide
    })
    const initialObject = new THREE.Mesh(geometry, material)
    
    currentMeshRef.current = initialObject as THREE.Mesh
    scene.add(initialObject)

    const axes = new THREE.AxesHelper(2)
    const grid = new THREE.GridHelper(10, 10, 0x444444, 0x222222)
    scene.add(axes)
    scene.add(grid)

    const animate = () => {
      animRef.current = requestAnimationFrame(animate)
      if (autoRotateRef.current && currentMeshRef.current) {
        currentMeshRef.current.rotation.x += 0.01
        currentMeshRef.current.rotation.y += 0.015
      }
      renderer.render(scene, camera)
    }
    animate()

    const handleResize = () => {
      if (!mountRef.current) return
      const rect = mountRef.current.getBoundingClientRect()
      const w = rect.width || 800
      const h = rect.height || 600
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }
    window.addEventListener('resize', handleResize)

    return () => {
      console.log("🧹 Limpiando escena...")
      window.removeEventListener('resize', handleResize)
      if (animRef.current) cancelAnimationFrame(animRef.current)
      renderer.dispose()
      geometry.dispose()
      if ('material' in initialObject) {
        const meshMaterial = (initialObject as THREE.Mesh | THREE.Line | THREE.Points).material
        if (meshMaterial) {
          if (Array.isArray(meshMaterial)) {
            meshMaterial.forEach((mat: THREE.Material) => mat.dispose())
          } else {
            meshMaterial.dispose()
          }
        }
      }
      scene.clear()
    }
  }, [])

  useEffect(() => {
    updateGeometry()
  }, [selectedGeometry])

  useEffect(() => {
    const mesh = currentMeshRef.current
    if (!mesh) return
    const mat = mesh.material as THREE.MeshPhongMaterial
    mat.wireframe = wireframe
    mat.needsUpdate = true
  }, [wireframe])

  return (
    <div style={{ width: '100%', height: '100vh', position: 'relative', display: 'flex' }}>
      <div style={{ 
        width: '300px', 
        backgroundColor: '#1a1a1a', 
        color: 'white', 
        padding: '20px',
        overflowY: 'auto',
        borderRight: '1px solid #333'
      }}>
        <h2 style={{ margin: '0 0 20px 0', color: '#44aa88' }}>Explorador de Geometrías</h2>
        
        <div style={{ marginBottom: '20px' }}>
          <h3 style={{ margin: '0 0 10px 0' }}>Geometría</h3>
          <select 
            value={selectedGeometry}
            onChange={(e) => handleGeometryChange(e.target.value as GeometryType)}
            style={{
              width: '100%',
              padding: '8px',
              backgroundColor: '#333',
              color: 'white',
              border: '1px solid #555',
              borderRadius: '4px'
            }}
          >
            {GEOMETRY_CONFIGS.map(config => (
              <option key={config.type} value={config.type}>
                {config.name}
              </option>
            ))}
          </select>
        </div>
        
        <div style={{ marginBottom: '20px' }}>
          <h3 style={{ margin: '0 0 10px 0' }}>Visualización</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <button 
              onClick={() => setAutoRotate(!autoRotate)}
              style={{
                padding: '8px',
                backgroundColor: autoRotate ? '#44aa88' : '#333',
                color: 'white',
                border: '1px solid #555',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              {autoRotate ? '⏸️ Pausar Rotación' : '▶️ Reanudar Rotación'}
            </button>
            <button 
              onClick={() => setWireframe(!wireframe)}
              style={{
                padding: '8px',
                backgroundColor: wireframe ? '#44aa88' : '#333',
                color: 'white',
                border: '1px solid #555',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              {wireframe ? '🔲 Sólido' : '🔳 Wireframe'}
            </button>
          </div>
        </div>
      </div>
    
      <div style={{ flex: 1, position: 'relative' }}>
        <div ref={mountRef} style={{ width: '100%', height: '100%' }} />   
      </div>
    </div>
  )
}
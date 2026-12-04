import * as THREE from "three"

export interface Boulder {
  /** ratio = remaining debt / starting debt; 1 is full size, 0 means cleared. */
  setRatio(ratio: number): void
  /** Short swell used for the interest tick. Visual only. */
  pulse(): void
  /** Golden particle burst, then the rock hides. */
  burst(): void
  destroy(): void
}

function scaleFor(ratio: number): number {
  const r = Math.max(0, Math.min(1.5, ratio))
  return 0.35 + 0.75 * r
}

function buildRockGeometry(): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1, 1)
  const pos = geo.getAttribute("position") as THREE.BufferAttribute
  const v = new THREE.Vector3()
  // The geometry is non-indexed, so shared corners appear once per face. Jitter
  // from a hash of the rounded position so every copy of a corner moves together
  // and the faces stay closed.
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i)
    const key = Math.round(v.x * 1000) * 73856093 ^ Math.round(v.y * 1000) * 19349663 ^ Math.round(v.z * 1000) * 83492791
    const rnd = (Math.abs(Math.sin(key)) * 10000) % 1
    v.multiplyScalar(0.8 + rnd * 0.32)
    v.y *= 0.86
    pos.setXYZ(i, v.x, v.y, v.z)
  }
  geo.computeVertexNormals()
  return geo
}

function createSvgFallback(host: HTMLElement, initialRatio: number): Boulder {
  const wrap = document.createElement("div")
  wrap.className = "bq-boulder-fallback"
  wrap.innerHTML = `
    <svg viewBox="0 0 200 180" aria-hidden="true">
      <defs>
        <linearGradient id="bqRockFill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#F3D37A"/>
          <stop offset=".45" stop-color="#D08A45"/>
          <stop offset="1" stop-color="#5a3a1c"/>
        </linearGradient>
      </defs>
      <polygon points="40,120 30,80 60,40 110,22 160,48 178,98 150,148 90,160" fill="url(#bqRockFill)"/>
      <polygon points="60,40 110,22 100,70" fill="#E5B94B" opacity=".8"/>
      <polygon points="100,70 160,48 178,98" fill="#a86a30" opacity=".7"/>
      <polygon points="40,120 100,70 90,160" fill="#3d2614" opacity=".55"/>
    </svg>`
  host.appendChild(wrap)
  const set = (r: number) => wrap.style.setProperty("--bq-rock-scale", String(scaleFor(r)))
  set(initialRatio)
  return {
    setRatio: set,
    pulse() {
      wrap.classList.remove("bq-pulse")
      void wrap.offsetWidth
      wrap.classList.add("bq-pulse")
    },
    burst() {
      wrap.classList.add("bq-gone")
    },
    destroy() {
      wrap.remove()
    },
  }
}

export function createBoulder(host: HTMLElement, initialRatio: number): Boulder {
  let renderer: THREE.WebGLRenderer
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
  } catch {
    return createSvgFallback(host, initialRatio)
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.setClearColor(0x000000, 0)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.domElement.className = "bq-boulder-canvas"
  host.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100)
  camera.position.set(0, 0.3, 6)
  camera.lookAt(0, 0, 0)

  const geometry = buildRockGeometry()
  const material = new THREE.MeshStandardMaterial({
    color: 0xe0a04c,
    emissive: 0x3a2008,
    metalness: 0.55,
    roughness: 0.42,
    flatShading: true,
  })
  const rock = new THREE.Mesh(geometry, material)
  const edgesGeo = new THREE.EdgesGeometry(geometry, 1)
  const edgesMat = new THREE.LineBasicMaterial({ color: 0xe5b94b, transparent: true, opacity: 0.28 })
  rock.add(new THREE.LineSegments(edgesGeo, edgesMat))
  scene.add(rock)

  scene.add(new THREE.HemisphereLight(0xf3d9a0, 0x241307, 1.3))
  const key = new THREE.DirectionalLight(0xffd88f, 3.4)
  key.position.set(-3, 4, 4)
  scene.add(key)
  const rim = new THREE.DirectionalLight(0xc65d3b, 1.8)
  rim.position.set(4, -1, -3)
  scene.add(rim)

  let particles: THREE.Points | null = null
  let particleGeo: THREE.BufferGeometry | null = null
  let particleMat: THREE.PointsMaterial | null = null
  let velocities: Float32Array | null = null
  let burstStart = 0

  let current = scaleFor(initialRatio)
  let target = current
  let pulseUntil = 0
  let hidden = false
  rock.scale.setScalar(current)

  const resize = () => {
    const w = Math.max(1, host.clientWidth)
    const h = Math.max(1, host.clientHeight)
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  resize()
  const ro = new ResizeObserver(resize)
  ro.observe(host)

  let raf = 0
  let last = performance.now()
  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    rock.rotation.y += dt * 0.25
    rock.rotation.x = Math.sin(now / 2400) * 0.15

    const goal = now < pulseUntil ? target * 1.12 : target
    current += (goal - current) * (1 - Math.exp(-dt * 4))
    rock.scale.setScalar(Math.max(0.0001, current))
    rock.visible = !hidden || current > 0.02

    if (particles && particleGeo && particleMat && velocities) {
      const t = (now - burstStart) / 1000
      const pos = particleGeo.getAttribute("position") as THREE.BufferAttribute
      for (let i = 0; i < pos.count; i++) {
        pos.setXYZ(
          i,
          velocities[i * 3] * t,
          velocities[i * 3 + 1] * t - 1.2 * t * t,
          velocities[i * 3 + 2] * t,
        )
      }
      pos.needsUpdate = true
      particleMat.opacity = Math.max(0, 1 - t / 1.6)
      if (t > 1.6) {
        scene.remove(particles)
        particleGeo.dispose()
        particleMat.dispose()
        particles = particleGeo = particleMat = null
        velocities = null
      }
    }

    renderer.render(scene, camera)
    raf = requestAnimationFrame(tick)
  }
  raf = requestAnimationFrame(tick)

  return {
    setRatio(ratio) {
      target = scaleFor(ratio)
      if (ratio <= 0) target = 0
    },
    pulse() {
      pulseUntil = performance.now() + 450
    },
    burst() {
      if (particles) return
      const count = 160
      velocities = new Float32Array(count * 3)
      for (let i = 0; i < count; i++) {
        const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).normalize()
        const speed = 1.5 + Math.random() * 2.5
        velocities[i * 3] = dir.x * speed
        velocities[i * 3 + 1] = dir.y * speed
        velocities[i * 3 + 2] = dir.z * speed
      }
      particleGeo = new THREE.BufferGeometry()
      particleGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3))
      particleMat = new THREE.PointsMaterial({
        color: 0xe5b94b,
        size: 0.09,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
      particles = new THREE.Points(particleGeo, particleMat)
      scene.add(particles)
      burstStart = performance.now()
      hidden = true
      target = 0
    },
    destroy() {
      cancelAnimationFrame(raf)
      ro.disconnect()
      geometry.dispose()
      material.dispose()
      edgesGeo.dispose()
      edgesMat.dispose()
      particleGeo?.dispose()
      particleMat?.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    },
  }
}

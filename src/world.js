import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export function world(el, onPick) {
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-3.37, 3.37, 3.37, -3.37, 0.1, 60)
  cam.position.set(0, 3.8, 20)
  cam.lookAt(0, -0.19, 0)
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  })
  if (!gl) {
    el.classList.add('flat')
    return {
      update() {},
      image() {
        return document.querySelector('#backup')
      },
    }
  }
  const renderer = new T.WebGLRenderer({
    canvas,
    context: gl,
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  })
  el.append(canvas)
  const resize = () => {
    const s = Math.min(
      1500,
      Math.round(el.clientWidth * Math.min(2, devicePixelRatio)),
    )
    if (s) renderer.setSize(s, s, false)
  }
  new ResizeObserver(resize).observe(el)
  resize()
  const group = (parent, x = 0, y = 0, z = 0) => {
    const g = new T.Group()
    g.position.set(x, y, z)
    parent.add(g)
    return g
  }
  const land = group(scene),
    lights = group(land),
    staticBase = group(scene),
    balls = group(land)
  const materials = new Map()
  function mat(color) {
    if (typeof color !== 'string') return color
    if (!materials.has(color))
      materials.set(
        color,
        new T.MeshStandardMaterial({ color, roughness: 0.72 }),
      )
    return materials.get(color)
  }
  const basic = (c) => new T.MeshBasicMaterial({ color: c })
  const gold = new T.MeshStandardMaterial({
      color: 0xffbf58,
      roughness: 0.28,
      metalness: 0.38,
    }),
    snow = '#eef8ff',
    dark = '#321c28',
    pine = '#12635a',
    red = '#ce2736',
    bulb = basic('#fff6b2'),
    windowMat = basic('#ffbf54')
  function mesh(p, geo, c, x, y, z) {
    const m = new T.Mesh(geo, mat(c))
    m.position.set(x, y, z)
    p.add(m)
    return m
  }
  const box = (p, x, y, z, w, h, d, c) =>
    mesh(p, new T.BoxGeometry(w, h, d), c, x, y, z)
  const sphere = (p, x, y, z, r, c) =>
    mesh(p, new T.SphereGeometry(r, 24, 16), c, x, y, z)
  const cyl = (p, x, y, z, a, b, h, c, n = 48) =>
    mesh(p, new T.CylinderGeometry(a, b, h, n), c, x, y, z)
  const tube = (p, path, r, c) =>
    mesh(
      p,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(path.map((v) => new T.Vector3(...v))),
        path.length * 3,
        r,
        6,
      ),
      c,
      0,
      0,
      0,
    )
  function tex(size, draw) {
    const cn = document.createElement('canvas')
    cn.width = cn.height = size
    draw(cn.getContext('2d'), size)
    const map = new T.CanvasTexture(cn)
    map.colorSpace = T.SRGBColorSpace
    return map
  }
  const halo = tex(128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    ;[1, 0.58, 0.19, 0.06, 0].forEach((a, i) =>
      g.addColorStop(
        [0, 0.09, 0.29, 0.54, 1][i],
        'rgba(255,255,255,' + a + ')',
      ),
    )
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
  function glow(p, x, y, z, size, c = '#ffae39', opacity = 0.78) {
    const s = new T.Sprite(
      new T.SpriteMaterial({
        map: halo,
        color: c,
        depthWrite: false,
        transparent: true,
        blending: T.AdditiveBlending,
        opacity,
      }),
    )
    s.position.set(x, y, z)
    s.scale.setScalar(size)
    p.add(s)
    return s
  }
  let seed = 858
  const rand = () => (seed = (16807 * seed) % 2147483647) / 2147483647
  scene.add(new T.HemisphereLight(0xfffaff, 0x8898da, 1.65))
  function sun(x, y, z, c, i) {
    let l = new T.DirectionalLight(c, i)
    l.position.set(x, y, z)
    scene.add(l)
  }
  sun(-5, 7, 4, 0xffe0bc, 2.15)
  sun(3, 4, -4, 0x96ddff, 3.4)
  // Turned walnut base with brass inlay
  for (const [y, a, b, h, c] of [
    [-2.44, 2.14, 2.23, 0.14, '#9a4228'],
    [-2.54, 2.25, 2.22, 0.07, gold],
    [-2.71, 2.15, 2.2, 0.32, '#682825'],
    [-2.88, 2.23, 2.29, 0.05, gold],
    [-2.99, 2.3, 2.4, 0.18, '#863322'],
    [-3.12, 2.39, 2.33, 0.09, dark],
  ])
    cyl(staticBase, 0, y, 0, a, b, h, c, 128)
  for (const y of [-2.39, -2.61, -2.82, -3.04])
    mesh(
      staticBase,
      new T.TorusGeometry(
        y < -3 ? 2.36 : y < -2.8 ? 2.19 : 2.15,
        0.024,
        10,
        128,
      ),
      gold,
      0,
      y,
      0,
    ).rotation.x = Math.PI / 2
  for (let i = -10; i <= 10; i++) {
    const a = i * 0.128
    const g = group(staticBase, Math.sin(a) * 2.19, -2.71, Math.cos(a) * 2.19)
    g.rotation.y = a
    box(
      g,
      0,
      0,
      0,
      i % 2 ? 0.042 : 0.085,
      i % 2 ? 0.042 : 0.085,
      0.03,
      gold,
    ).rotation.z = 0.785
  }
  sphere(staticBase, 0, -2.02, 0, 2.42, snow).scale.y = 0.195
  const glass = mesh(
    scene,
    new T.SphereGeometry(3, 100, 80),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        'varying vec3 n;void main(){ n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 n;
 void main(){
 vec3 p=normalize(n);float f=pow(1.-max(p.z,0.),2.3);
 float a=atan(p.y,p.x);
 float l=pow(max(0.,cos(a-2.39)),19.)+0.46*pow(max(0.,cos(a-.28)),32.);
 float h=exp(-pow(abs(p.z-.41)*11.,2.))*l;
 float k=exp(-pow(abs(p.z-.18)*22.,2.));
 vec3 c=mix(vec3(.35,.72,.96),vec3(.91,1.,1.),min(1.,l+f*.65+h));
 gl_FragColor=vec4(c,.048+.58*f+.57*h+.28*k+.19*l);
 }`,
    }),
    0,
    0,
    0,
  )
  glass.renderOrder = 6
  mesh(
    scene,
    new T.SphereGeometry(2.99, 64, 40),
    new T.MeshBasicMaterial({
      side: T.BackSide,
      color: 0x1b4562,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    }),
    0,
    0,
    0,
  ).renderOrder = -2
  // Snow-covered fir branches
  function fir(x, z, h, w) {
    const g = group(land, x, -1.62, z)
    cyl(g, 0, 0.23, 0, 0.07, 0.1, 0.48, dark)
    for (let i = 0; i < 4; i++) {
      let r = w * (1 - i * 0.19),
        y = h * (0.29 + i * 0.17)
      cyl(g, 0, y, 0, 0.02, r, h * 0.4, '#19485a', 12)
      cyl(g, 0, y + h * 0.048, 0, 0, r * 0.985, h * 0.39, snow, 12)
    }
  }
  for (let i = 0; i < 15; i++) {
    let t = (i - 7) * 0.207
    fir(
      2.22 * Math.sin(t),
      -2.22 * Math.cos(t),
      1.32 + rand() * 1.26,
      0.34 + rand() * 0.18,
    )
  }
  fir(-2.08, 0.69, 1.34, 0.37)
  fir(2.1, 0.67, 1.58, 0.45)
  function house(x, z, scale, angle) {
    const g = group(land, x, -1.59, z)
    g.rotation.y = angle
    g.scale.setScalar(scale)
    box(g, 0, 0.53, 0, 1.2, 1.08, 1.15, '#9f4332')
    for (let i = 0; i < 9; i++)
      box(
        g,
        0,
        0.11 + i * 0.112,
        0,
        1.23,
        0.085,
        1.17,
        i % 2 ? '#ad5237' : '#bd6241',
      )
    box(g, 0, 1.01, 0, 0.84, 0.84, 1.14, '#973723').rotation.z = 0.785
    for (let side of [-1, 1]) {
      box(g, side * 0.39, 1.31, 0, 1.14, 0.13, 1.52, dark).rotation.z =
        -side * 0.784
      box(g, side * 0.42, 1.39, 0, 1.19, 0.145, 1.53, snow).rotation.z =
        -side * 0.784
      for (let j = 0; j < 7; j++)
        sphere(
          g,
          side * (0.06 + j * 0.126),
          1.77 - j * 0.126,
          0.73,
          0.094,
          snow,
        )
      for (let j = 1; j < 7; j++) {
        let X = side * j * 0.111,
          Y = 1.56 - j * 0.111
        sphere(g, X, Y, 0.798, 0.031, bulb)
        glow(g, X, Y, 0.82, 0.22)
      }
      box(g, side * 0.41, 0.59, 0.606, 0.29, 0.39, 0.05, dark)
      box(g, side * 0.41, 0.59, 0.64, 0.24, 0.34, 0.02, windowMat)
      box(g, side * 0.41, 0.59, 0.66, 0.025, 0.34, 0.02, dark)
      box(g, side * 0.41, 0.59, 0.66, 0.24, 0.027, 0.02, dark)
      box(g, side * 0.41, 0.373, 0.665, 0.36, 0.065, 0.12, snow)
      glow(g, side * 0.41, 0.58, 0.7, 0.94)
      box(g, side * 0.621, 0.56, 0, 0.04, 0.4, 0.48, windowMat)
    }
    box(g, 0, 0.36, 0.61, 0.355, 0.72, 0.06, dark)
    box(g, 0, 0.35, 0.659, 0.29, 0.7, 0.04, '#216052')
    sphere(g, 0.091, 0.35, 0.7, 0.028, gold)
    sphere(g, 0, 1.15, 0.6, 0.146, windowMat)
    glow(g, 0, 1.15, 0.76, 0.68)
    box(g, -0.4, 1.58, -0.23, 0.23, 0.63, 0.24, '#a44a38')
    box(g, -0.4, 1.91, -0.23, 0.32, 0.1, 0.34, snow)
  }
  house(-1.48, -0.05, 0.94, 0.36)
  house(1.54, -0.27, 0.77, -0.44)
  const tree = group(land, 0, -1.58, 0.32)
  cyl(tree, 0, 0.3, 0, 0.14, 0.2, 0.6, dark)
  for (let i = 0; i < 6; i++) {
    let r = 1.05 - 0.132 * i,
      y = 0.34 + i * 0.48
    const geom = new T.CylinderGeometry(0.02, r, 1.015, 64, 8)
    const pos = geom.attributes.position
    for (let k = 0; k < pos.count; k++) {
      const a = Math.atan2(pos.getX(k), pos.getZ(k)),
        v = 0.5 - pos.getY(k)
      pos.setY(k, pos.getY(k) + v * v * 0.057 * Math.cos(a * 11 + i))
      for (let axis of ['X', 'Z'])
        pos['set' + axis](k, pos['get' + axis](k) * (0.76 + 0.24 * v))
    }
    geom.computeVertexNormals()
    mesh(tree, geom, i % 2 ? pine : '#0e554c', 0, y + 0.51, 0)
    const cap = mesh(tree, geom, snow, 0, y + 0.66, 0)
    cap.scale.set(0.81, 0.78, 0.81)
    for (let j = 0; j < 9 - i; j++) {
      const a = (j * 6.283) / (9 - i) + i * 1.76
      sphere(
        tree,
        Math.sin(a) * r * 0.87,
        y + 0.115,
        Math.cos(a) * r * 0.87,
        0.085,
        i % 2 ? gold : red,
      )
    }
  }
  const cord = []
  for (let i = 0; i <= 350; i++) {
    const v = i / 350,
      t = v * 33 + 2,
      r = 1.025 - v * 0.84,
      y = 0.405 + v * 2.92
    const x = r * Math.sin(t),
      z = r * Math.cos(t)
    cord.push([x, y, z])
    if (i % 3 === 0) {
      sphere(lights, x, y - 1.58, z + 0.32, 0.038, bulb)
      glow(lights, x * 1.03, y - 1.58, z * 1.03 + 0.32, 0.36)
    }
  }
  tube(tree, cord, 0.013, gold)
  const star = group(lights, 0, 2.21, 0.32)
  for (let i = 0; i < 10; i++) {
    const point = (j) => [
      Math.sin((j * Math.PI) / 5) * (j % 2 ? 0.164 : 0.36),
      Math.cos((j * Math.PI) / 5) * (j % 2 ? 0.164 : 0.36),
      0,
    ]
    const geo = new T.BufferGeometry()
    geo.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        [...point(i), 0, 0, 0.14, ...point(i + 1)],
        3,
      ),
    )
    geo.computeVertexNormals()
    mesh(
      star,
      geo,
      new T.MeshBasicMaterial({
        color: i % 2 ? 0xffb52c : 0xfff1a1,
        side: T.DoubleSide,
      }),
      0,
      0,
      0,
    )
  }
  const shine = glow(star, 0, 0, 0.18, 1.7, '#ffad32')
  const lamp = new T.PointLight(0xff9a25, 3, 4)
  lamp.position.set(0.2, 0.8, 1.8)
  lights.add(lamp)
  function gift(x, z, size, c) {
    let g = group(land, x, -1.56 + size * 0.44, z)
    g.rotation.y = x * 0.51
    box(g, 0, 0, 0, size, size * 0.92, size, c)
    box(g, 0, size * 0.35, 0, size * 1.07, 0.095, size * 1.07, c)
    for (let a of [0, 1.57])
      box(g, 0, 0, 0, 0.064, size * 0.96, size * 1.08, gold).rotation.y = a
    for (let a of [-1, 1])
      mesh(
        g,
        new T.TorusGeometry(0.057, 0.018, 6, 16),
        gold,
        a * 0.052,
        size * 0.55,
        0,
      ).scale.y = 0.65
  }
  gift(-0.81, 1.36, 0.41, red)
  gift(-0.39, 1.6, 0.28, '#118980')
  gift(-1.15, 1.57, 0.26, '#dc5546')
  gift(0.48, 1.32, 0.33, red)
  const man = group(land, 1.19, -1.55, 1.29)
  man.rotation.y = -0.45
  sphere(man, 0, 0.29, 0, 0.31, snow)
  sphere(man, 0, 0.71, 0, 0.235, snow)
  cyl(man, 0, 0.92, 0, 0.28, 0.28, 0.045, dark)
  cyl(man, 0, 1.03, 0, 0.169, 0.18, 0.22, dark)
  cyl(man, 0, 0.978, 0, 0.18, 0.18, 0.065, red)
  cyl(man, 0, 0.53, 0, 0.22, 0.24, 0.11, red)
  box(man, 0.14, 0.417, 0.244, 0.105, 0.29, 0.05, red)
  for (let i of [-1, 1]) {
    sphere(man, 0.09 * i, 0.74, 0.212, 0.026, dark)
    sphere(man, 0, 0.295 + i * 0.074, 0.3, 0.028, dark)
    tube(
      man,
      [
        [i * 0.22, 0.32, 0],
        [i * 0.39, 0.47, 0.05],
        [i * 0.46, 0.62, 0],
      ],
      0.021,
      dark,
    )
  }
  cyl(man, 0, 0.684, 0.31, 0, 0.048, 0.175, '#ff661b').rotation.x = 1.54
  for (let i = 0; i < 19; i++) {
    const a = rand() * 6.28,
      r = rand() * 1.75
    sphere(
      land,
      r * Math.cos(a),
      -1.61,
      r * Math.sin(a),
      0.1 + rand() * 0.14,
      snow,
    ).scale.y = 0.52
  }
  // Batch static geometry so phones only draw one mesh per surface finish.
  function batch(root, skip) {
    root.updateWorldMatrix(true, true)
    const inv = root.matrixWorld.clone().invert(),
      sets = new Map(),
      old = []
    root.traverse((m) => {
      if (!m.isMesh || skip?.(m)) return
      const geo = m.geometry.index
        ? m.geometry.toNonIndexed()
        : m.geometry.clone()
      geo.applyMatrix4(inv.clone().multiply(m.matrixWorld))
      if (!sets.has(m.material)) sets.set(m.material, [])
      sets.get(m.material).push(geo)
      old.push(m)
    })
    old.forEach((m) => {
      m.removeFromParent()
      m.geometry.dispose()
    })
    sets.forEach((geos, c) => root.add(new T.Mesh(mergeGeometries(geos), c)))
  }
  batch(staticBase)
  batch(land, (m) => m.parent === lights || m.parent === star)
  batch(lights)
  const flakes = new Float32Array(530 * 3)
  for (let i = 0; i < flakes.length; i += 3) {
    let a = rand() * 6.283,
      r = Math.sqrt(rand()) * 2.92
    flakes[i] = Math.cos(a) * r
    flakes[i + 1] = rand() * 5.8 - 2.9
    flakes[i + 2] = Math.sin(a) * r
  }
  const dust = new T.BufferGeometry()
  dust.setAttribute('position', new T.BufferAttribute(flakes, 3))
  const points = new T.Points(
    dust,
    new T.PointsMaterial({
      size: 6,
      map: halo,
      transparent: true,
      depthWrite: false,
    }),
  )
  scene.add(points)
  const ray = new T.Raycaster(),
    mouse = new T.Vector2()
  let drag,
    rot = -0.05,
    mode = 'home',
    last = 0,
    auto = true,
    burst = 0
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  canvas.onpointerdown = (e) => {
    drag = [e.clientX, rot]
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointercancel = () => (drag = null)
  canvas.onpointermove = (e) => {
    if (drag && Math.abs(e.clientX - drag[0]) > 3) {
      auto = false
      rot = drag[1] + (e.clientX - drag[0]) * 0.011
    }
  }
  canvas.onpointerup = (e) => {
    if (!drag) return
    if (Math.abs(e.clientX - drag[0]) < 5) {
      const b = canvas.getBoundingClientRect()
      mouse.set(
        ((e.clientX - b.left) / b.width) * 2 - 1,
        1 - ((e.clientY - b.top) / b.height) * 2,
      )
      ray.setFromCamera(mouse, cam)
      const hit = ray.intersectObjects(balls.children, false)[0]
      if (hit) onPick(hit.object.userData.id)
      else burst = 1
    }
    drag = null
  }
  function loop(now) {
    requestAnimationFrame(loop)
    if (now - last < (reduced ? 100 : 30) || document.hidden) return
    let dt = Math.min(0.08, (now - last) / 1000)
    last = now
    if (!drag && auto && !reduced) rot = Math.sin(now * 0.00026) * 0.159 - 0.072
    land.rotation.y = rot
    shine.material.opacity = reduced
      ? 0.78
      : 0.73 + 0.18 * Math.sin(now * 0.004)
    burst = Math.max(0, burst - dt * 0.62)
    for (let i = 0; i < flakes.length; i += 3) {
      const h = Math.sqrt(8.66 - flakes[i] ** 2 - flakes[i + 2] ** 2)
      if (!reduced) flakes[i + 1] -= dt * (0.17 + (i % 7) * 0.052 + burst * 2.7)
      if (Math.abs(flakes[i + 1]) > h) flakes[i + 1] = h - rand() * 0.2
    }
    dust.attributes.position.needsUpdate = true
    renderer.render(scene, cam)
  }
  requestAnimationFrame(loop)
  return {
    image: () => canvas,
    accent(index) {
      balls.children.forEach((s, i) =>
        s.scale.setScalar(index === i ? 0.62 : 0.49),
      )
      if (index >= 0) burst = 0.48
    },
    update(next, people = []) {
      const sig = next + people.map((p) => p.name).join()
      if (mode === sig) return
      mode = sig
      balls.children.forEach((s) => {
        s.material.map.dispose()
        s.material.dispose()
      })
      balls.clear()
      lights.visible = next !== 'dark'
      windowMat.color.set(next === 'dark' ? '#57708d' : '#ffbf54')
      if (next === 'reveal') {
        rot = 0
        auto = false
        burst = 1
      }
      people.forEach(({ name, photo }, i) => {
        const map = tex(128, (c) => {
          c.fillStyle = [
            '#bc2936',
            '#197e83',
            '#a25a1f',
            '#784894',
            '#3458ad',
            '#9e315d',
          ][i]
          c.fillRect(0, 0, 128, 128)
          c.strokeStyle = '#ffdc88'
          c.lineWidth = 8
          c.beginPath()
          c.arc(64, 64, 58, 0, 7)
          c.stroke()
          c.fillStyle = 'white'
          c.textAlign = 'center'
          c.font = 'bold 64px sans-serif'
          c.fillText([...name][0].toUpperCase(), 64, 85)
        })
        if (photo) {
          const img = new Image()
          img.onload = () => {
            const c = map.image.getContext('2d'),
              sz = Math.min(img.width, img.height)
            c.save()
            c.beginPath()
            c.arc(64, 64, 54, 0, 7)
            c.clip()
            c.drawImage(
              img,
              (img.width - sz) / 2,
              (img.height - sz) / 2,
              sz,
              sz,
              0,
              0,
              128,
              128,
            )
            c.restore()
            map.needsUpdate = true
          }
          img.src = photo
        }
        const s = new T.Sprite(
          new T.SpriteMaterial({ map, alphaMap: disc, alphaTest: 0.45 }),
        )
        s.userData.id = i
        s.scale.setScalar(0.49)
        s.position.set(
          ...[
            [-0.31, 0.87, 0.85],
            [0.37, 0.45, 0.95],
            [-0.52, 0.03, 1],
            [0.12, -0.26, 1.27],
            [0.7, -0.66, 1.1],
            [-0.4, -0.83, 1.42],
          ][i],
        )
        balls.add(s)
      })
    },
  }
}
const disc = (() => {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')
  ctx.fillStyle = 'white'
  ctx.beginPath()
  ctx.arc(64, 64, 63, 0, 7)
  ctx.fill()
  return new T.CanvasTexture(c)
})()

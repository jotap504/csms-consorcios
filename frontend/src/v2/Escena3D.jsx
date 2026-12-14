// Escena de portada en 3D. Todo se calcula a partir del cuadro actual (cuadro.current),
// así que se comporta como un video: pausa, reanuda y se repite igual.
import { memo, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { FPS } from './calc.js';

const PISOS = [-3.4, 0, 1.6, 3.2, 4.8, 6.4, 8]; // 0 es la cochera
const TECHO = 9.6;
const XS = [-4.4, -2.2, 2.2, 4.4];
const PINTURAS = ['#1f6fd1', '#e8edf2', '#c2371f', '#14897a'];
const GIRO = -0.45;
const ESCALA = 1.1;
const ENCENDIDAS = new Set(['1-0', '2-3', '4-1', '5-2', '0-2', '3-3', '5-0', '0-3']);
const BOMBA = [6.15, -2.95, 0.3];
const CANO = [[6.5, -2.95, 0.3], [6.95, -2.95, 1], [6.95, -1, 2.15], [6.95, TECHO + 1.2, 2.15], [6.2, TECHO + 1.5, 1.2], [4.9, TECHO + 1.4, 0.6]];

const suave = (t) => { const p = Math.min(1, Math.max(0, t)); return p * p * (3 - 2 * p); };
const alturaCabina = (piso) => {
  const a = Math.floor(piso);
  return PISOS[a] + (PISOS[Math.min(a + 1, 6)] - PISOS[a]) * (piso - a);
};

// ---------- texturas dibujadas a mano, sin descargar imágenes ----------
function lienzo(ancho, alto, dibujar) {
  const c = document.createElement('canvas');
  c.width = ancho;
  c.height = alto;
  dibujar(c.getContext('2d'), ancho, alto);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const azar = (semilla) => () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;

const texturaRevoque = (base, semilla, repetir) => {
  const r = azar(semilla);
  const t = lienzo(256, 256, (g) => {
    g.fillStyle = base;
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.09)';
      g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repetir);
  return t;
};

const texturaInterior = (variante) => lienzo(256, 160, (g) => {
  const pared = g.createRadialGradient(150, 45, 8, 128, 80, 190);
  pared.addColorStop(0, '#fff0c4');
  pared.addColorStop(1, ['#a8652a', '#8c5530', '#b0742f'][variante]);
  g.fillStyle = pared;
  g.fillRect(0, 0, 256, 160);
  g.fillStyle = 'rgba(70,35,15,.75)';
  g.fillRect(26 + variante * 14, 112, 92, 48); // sillón
  g.fillRect(150 - variante * 10, 38, 46, 32); // cuadro
  g.fillRect(206, 70, 4, 90); // lámpara de pie
  g.fillStyle = '#fff6da';
  g.beginPath();
  g.arc(208, 68, 14, 0, Math.PI * 2);
  g.fill();
  const cortina = g.createLinearGradient(0, 0, 40, 0);
  for (let i = 0; i <= 4; i++) cortina.addColorStop(i / 4, i % 2 ? '#d9b886' : '#f3ddb4');
  g.fillStyle = cortina;
  g.fillRect(0, 0, 34 + variante * 8, 160);
});

const texturaCiudad = (semilla) => {
  const r = azar(semilla);
  return lienzo(128, 256, (g) => {
    g.fillStyle = '#0c1c36';
    g.fillRect(0, 0, 128, 256);
    for (let y = 8; y < 250; y += 16) {
      for (let x = 8; x < 120; x += 16) {
        const luz = r();
        g.fillStyle = luz > 0.83 ? '#ffcf7d' : luz > 0.78 ? '#9fc4ff' : '#142a4c';
        g.fillRect(x, y, 9, 10);
      }
    }
  });
};

// ---------- piezas ----------
function Caja({ p, d, color, rugoso = 0.85, metal = 0, map = null, sombra = true, emite, fuerza = 0 }) {
  return (
    <mesh position={p} castShadow={sombra} receiveShadow>
      <boxGeometry args={d} />
      <meshStandardMaterial color={color} roughness={rugoso} metalness={metal} map={map} emissive={emite || '#000'} emissiveIntensity={fuerza} />
    </mesh>
  );
}

function Edificio() {
  const tex = useMemo(() => ({
    fachada: texturaRevoque('#8b97ab', 7, [4, 3]),
    hormigon: texturaRevoque('#6d7686', 19, [5, 2]),
    piso: texturaRevoque('#3a4354', 31, [5, 3]),
    interiores: [0, 1, 2].map(texturaInterior),
  }), []);

  return (
    <group>
      {/* cochera cortada */}
      <Caja p={[0, -3.55, -0.2]} d={[14.4, 0.3, 5.4]} color="#ffffff" map={tex.piso} rugoso={0.35} metal={0.2} />
      <Caja p={[0, -1.7, -2.75]} d={[14, 3.4, 0.3]} color="#ffffff" map={tex.hormigon} />
      <Caja p={[-7.1, -1.7, -0.2]} d={[0.3, 3.4, 5.4]} color="#ffffff" map={tex.hormigon} />
      <Caja p={[7.3, -1.7, -0.2]} d={[0.3, 3.4, 5.4]} color="#ffffff" map={tex.hormigon} />
      <Caja p={[0, -0.14, -0.2]} d={[14.9, 0.28, 5.4]} color="#97a2b4" />
      {[-3.3, 3.3].map((x) => (
        <group key={x}>
          <Caja p={[x, -0.36, 0.6]} d={[2.6, 0.07, 0.18]} color="#fff" emite="#cfe4ff" fuerza={2.2} sombra={false} />
          <pointLight position={[x, -0.7, 0.9]} intensity={9} distance={7} color="#cfe0ff" />
        </group>
      ))}
      {[-5.5, -3.3, -1.15, 1.15, 3.3, 5.45].map((x) => <Caja key={x} p={[x, -3.39, 0.1]} d={[0.05, 0.01, 3]} color="#e8d27a" sombra={false} />)}

      {/* cuerpo del edificio */}
      {[-3.9, 3.9].map((x) => <Caja key={x} p={[x, TECHO / 2, -0.4]} d={[5.4, TECHO, 4.4]} color="#ffffff" map={tex.fachada} />)}
      <Caja p={[0, TECHO / 2, -2.35]} d={[2.4, TECHO, 0.5]} color="#2a3550" />
      {PISOS.slice(1).map((y) => <Caja key={y} p={[0, y, -0.3]} d={[13.5, 0.12, 4.8]} color="#aab3c2" />)}
      <Caja p={[0, TECHO + 0.1, -0.4]} d={[13.7, 0.2, 4.9]} color="#77849b" />
      <Caja p={[-4, TECHO + 0.45, 1.9]} d={[5.6, 0.5, 0.15]} color="#97a2b4" />

      {PISOS.slice(1).map((y, piso) => [-5.2, -2.7, 2.7, 5.2].map((x, col) => {
        const clave = `${piso}-${col}`;
        const luz = ENCENDIDAS.has(clave);
        return (
          <group key={clave} position={[x, y + 0.82, 1.82]}>
            <Caja p={[0, 0, 0]} d={[1.72, 1.14, 0.06]} color="#1c2538" sombra={false} />
            <mesh position={[0, 0, 0.04]}>
              <planeGeometry args={[1.58, 1.02]} />
              {luz
                ? <meshBasicMaterial map={tex.interiores[(piso + col) % 3]} color="#e8d9c4" />
                : <meshStandardMaterial color="#1b2c4a" roughness={0.04} metalness={0.95} />}
            </mesh>
            <Caja p={[0, 0, 0.07]} d={[0.05, 1.04, 0.04]} color="#1c2538" sombra={false} />
            <Caja p={[0, -0.62, 0.1]} d={[1.86, 0.09, 0.22]} color="#c3cad6" />
            {col % 3 === 0 && (
              <group>
                <Caja p={[0, -0.72, 0.34]} d={[2.1, 0.1, 0.66]} color="#b7bfcd" />
                <mesh position={[0, -0.42, 0.64]}>
                  <boxGeometry args={[2.06, 0.5, 0.03]} />
                  <meshStandardMaterial color="#a8c8e8" transparent opacity={0.22} roughness={0.05} metalness={0.6} />
                </mesh>
                <Caja p={[0, -0.16, 0.64]} d={[2.12, 0.05, 0.06]} color="#d5dbe4" rugoso={0.25} metal={0.9} />
              </group>
            )}
          </group>
        );
      }))}

      {/* hueco del ascensor, vidriado */}
      {[-1.15, 1.15].map((x) => <Caja key={x} p={[x, (TECHO - 3.4) / 2, 1.9]} d={[0.1, TECHO + 3.4, 0.1]} color="#8d9ab0" rugoso={0.3} metal={0.8} />)}
      <Caja p={[0, TECHO + 0.55, 0.9]} d={[2.6, 0.8, 1.6]} color="#5b677d" />

      {/* tablero */}
      <Caja p={[-6.7, -1.9, -2.45]} d={[0.55, 1.1, 0.2]} color="#cdd5e0" rugoso={0.4} metal={0.5} />
      <Caja p={[-6.7, -1.75, -2.33]} d={[0.18, 0.3, 0.04]} color="#ff7a1a" emite="#ff7a1a" fuerza={2.5} sombra={false} />
      <Caja p={[-1.1, -1.05, -2.55]} d={[11.2, 0.09, 0.09]} color="#aeb8c8" metal={0.7} rugoso={0.35} />
    </group>
  );
}

function Farol({ x }) {
  return (
    <group position={[x, 0, 1.6]}>
      <mesh position={[0, 1.4, 0]} castShadow><cylinderGeometry args={[0.05, 0.08, 2.8, 8]} /><meshStandardMaterial color="#2c374c" metalness={0.7} roughness={0.4} /></mesh>
      <mesh position={[0, 2.85, 0]}><sphereGeometry args={[0.14, 16, 12]} /><meshStandardMaterial color="#fff2cf" emissive="#ffd58a" emissiveIntensity={4} /></mesh>
      <pointLight position={[0, 2.7, 0.3]} intensity={11} distance={7} color="#ffc87a" />
    </group>
  );
}

function Arbol({ x, z }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.7, 0]} castShadow><cylinderGeometry args={[0.1, 0.16, 1.4, 7]} /><meshStandardMaterial color="#3d2c22" roughness={1} /></mesh>
      {[[0, 1.9, 0, 0.8], [-0.45, 1.6, 0.2, 0.55], [0.5, 1.55, -0.1, 0.6], [0.1, 2.45, 0.1, 0.5]].map(([a, b, c, r]) => (
        <mesh key={`${a}${b}`} position={[a, b, c]} castShadow>
          <icosahedronGeometry args={[r, 1]} />
          <meshStandardMaterial color="#1f4a39" roughness={0.95} flatShading />
        </mesh>
      ))}
    </group>
  );
}

function Entorno() {
  const ciudad = useMemo(() => [3, 11, 23, 41].map(texturaCiudad), []);
  const estrellas = useMemo(() => {
    const r = azar(97);
    return new Float32Array(Array.from({ length: 160 }, () => [(r() - 0.5) * 80, r() * 30 + 2, -30]).flat());
  }, []);
  return (
    <group>
      <points>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[estrellas, 3]} /></bufferGeometry>
        <pointsMaterial color="#cfe0ff" size={1.6} sizeAttenuation={false} />
      </points>
      {[[-15, 9, -12], [-10.5, 6, -9], [10.5, 7.5, -10], [15, 11, -13], [-6, 13, -18], [5, 8, -16], [21, 6, -12], [-21, 7, -12]].map(([x, h, z], n) => (
        <mesh key={x} position={[x, h / 2 - 0.2, z]}>
          <boxGeometry args={[4, h, 3]} />
          <meshBasicMaterial map={ciudad[n % 4]} color="#b9c8e4" />
        </mesh>
      ))}
      {/* vereda y corte del terreno a los costados de la cochera */}
      {[-13.45, 13.65].map((x) => (
        <group key={x}>
          <Caja p={[x, -0.2, -1.5]} d={[12.4, 0.4, 8]} color="#343f55" />
          <Caja p={[x, -2.2, -1.5]} d={[12.4, 3.6, 8]} color="#1b1a22" sombra={false} />
        </group>
      ))}
      <Caja p={[0, -4.3, -1.5]} d={[40, 1.2, 8]} color="#14131a" sombra={false} />
      <Farol x={-8.3} />
      <Farol x={8.5} />
      <Arbol x={-9.8} z={-0.6} />
      <Arbol x={10} z={-1.2} />
    </group>
  );
}

function formaAuto() {
  const s = new THREE.Shape();
  s.moveTo(-1.05, 0.2);
  s.lineTo(-1.05, 0.5);
  s.quadraticCurveTo(-1.02, 0.66, -0.82, 0.66);
  s.lineTo(0.5, 0.66);
  s.quadraticCurveTo(0.98, 0.62, 1.06, 0.45);
  s.lineTo(1.07, 0.24);
  s.quadraticCurveTo(1.06, 0.18, 0.93, 0.18);
  s.absarc(0.65, 0.18, 0.27, 0, Math.PI, false);
  s.lineTo(-0.38, 0.18);
  s.absarc(-0.65, 0.18, 0.27, 0, Math.PI, false);
  s.closePath();
  return s;
}

function formaCabina() {
  const s = new THREE.Shape();
  s.moveTo(-0.8, 0.66);
  s.bezierCurveTo(-0.62, 0.98, -0.48, 1.08, -0.15, 1.08);
  s.bezierCurveTo(0.2, 1.08, 0.3, 0.98, 0.6, 0.66);
  s.closePath();
  return s;
}

const extruir = (depth, bisel) => ({ depth, bevelEnabled: true, bevelSize: bisel, bevelThickness: bisel, bevelSegments: 4, curveSegments: 20 });

const cuadroLlegada = (noche, n) => noche.findIndex((f) => f.autos[n].presente);

function Auto({ n, cuadro, noche }) {
  const grupo = useRef();
  const luzPuerto = useRef();
  const llega = useMemo(() => cuadroLlegada(noche, n), [n, noche]);
  const formas = useMemo(() => [formaAuto(), formaCabina()], []);

  useFrame(() => {
    const i = cuadro.current;
    const p = llega === 0 ? 1 : suave((i - llega) / (FPS * 1.4));
    grupo.current.visible = i >= llega;
    grupo.current.position.z = 0.1 + (1 - p) * 4;
    luzPuerto.current.emissive.set(noche[i].autos[n].kw ? '#3dff9e' : '#334155');
  });

  return (
    <group ref={grupo} position={[XS[n], -3.4, 0.1]} rotation={[0, GIRO, 0]} scale={ESCALA}>
      <mesh position={[0, 0.02, -0.43]} castShadow receiveShadow>
        <extrudeGeometry args={[formas[0], extruir(0.86, 0.07)]} />
        <meshPhysicalMaterial color={PINTURAS[n]} metalness={0.55} roughness={0.28} clearcoat={1} clearcoatRoughness={0.08} />
      </mesh>
      <mesh position={[0, 0.03, -0.36]} castShadow>
        <extrudeGeometry args={[formas[1], extruir(0.72, 0.04)]} />
        <meshStandardMaterial color="#0d1626" metalness={0.9} roughness={0.06} />
      </mesh>
      <mesh position={[-0.15, 1.1, 0]}>
        <boxGeometry args={[0.5, 0.05, 0.74]} />
        <meshPhysicalMaterial color={PINTURAS[n]} metalness={0.55} roughness={0.28} clearcoat={1} />
      </mesh>
      {[-0.65, 0.65].map((x) => [-0.44, 0.44].map((z) => (
        <group key={`${x}${z}`} position={[x, 0.23, z]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh castShadow><cylinderGeometry args={[0.23, 0.23, 0.17, 28]} /><meshStandardMaterial color="#0a0c10" roughness={0.9} /></mesh>
          <mesh><cylinderGeometry args={[0.13, 0.13, 0.19, 20]} /><meshStandardMaterial color="#cfd6e0" metalness={1} roughness={0.25} /></mesh>
          <mesh><cylinderGeometry args={[0.04, 0.04, 0.21, 10]} /><meshStandardMaterial color="#1f2937" metalness={0.8} roughness={0.4} /></mesh>
        </group>
      )))}
      {[-0.27, 0.27].map((z) => (
        <group key={z}>
          <mesh position={[1.12, 0.46, z]}><boxGeometry args={[0.05, 0.09, 0.22]} /><meshStandardMaterial color="#fff" emissive="#fff2c8" emissiveIntensity={2.4} /></mesh>
          <mesh position={[-1.11, 0.5, z]}><boxGeometry args={[0.04, 0.09, 0.24]} /><meshStandardMaterial color="#7a0f0f" emissive="#ff3b30" emissiveIntensity={1.6} /></mesh>
        </group>
      ))}
      <mesh position={[-0.82, 0.52, 0.51]}>
        <sphereGeometry args={[0.055, 12, 10]} />
        <meshStandardMaterial ref={luzPuerto} color="#111827" emissive="#334155" emissiveIntensity={3} />
      </mesh>
    </group>
  );
}

function Cargador({ n, cuadro, noche }) {
  const pulsos = useRef();
  const led = useRef();
  const cable = useRef();
  const llega = useMemo(() => cuadroLlegada(noche, n), [n, noche]);
  const curva = useMemo(() => {
    const x = XS[n];
    const puerto = new THREE.Vector3(-0.82, 0.52, 0.52).multiplyScalar(ESCALA).applyAxisAngle(new THREE.Vector3(0, 1, 0), GIRO).add(new THREE.Vector3(x, -3.4, 0.1));
    return new THREE.CatmullRomCurve3([
      new THREE.Vector3(x - 0.75, -2.3, -2.45),
      new THREE.Vector3(x - 1, -3.05, -1.9),
      new THREE.Vector3(x - 1.12, -3.33, -0.6),
      new THREE.Vector3(x - 1.05, -3.2, 0.3),
      puerto,
    ]);
  }, [n]);

  useFrame(() => {
    const i = cuadro.current;
    const { kw, presente } = noche[i].autos[n];
    // Se enchufa cuando el auto ya terminó de estacionar.
    const enchufado = presente && (llega === 0 || i - llega > FPS * 1.4);
    cable.current.visible = enchufado;
    led.current.emissive.set(kw ? '#3dff9e' : presente ? '#ffb347' : '#3b82f6');
    pulsos.current.children.forEach((m, k) => {
      m.visible = enchufado && kw > 0;
      if (!m.visible) return;
      m.position.copy(curva.getPointAt(((i / FPS) * 0.35 + k / 6) % 1));
      m.scale.setScalar(0.6 + kw / 12);
    });
  });

  return (
    <group>
      <Caja p={[XS[n] - 0.75, -2.05, -2.5]} d={[0.46, 0.66, 0.2]} color="#e5ebf3" rugoso={0.3} metal={0.3} />
      <mesh position={[XS[n] - 0.75, -1.86, -2.38]}>
        <boxGeometry args={[0.28, 0.06, 0.02]} />
        <meshStandardMaterial ref={led} color="#111827" emissive="#3b82f6" emissiveIntensity={3} />
      </mesh>
      <mesh ref={cable} castShadow>
        <tubeGeometry args={[curva, 60, 0.04, 10]} />
        <meshStandardMaterial color="#111827" roughness={0.55} />
      </mesh>
      <group ref={pulsos}>
        {[0, 1, 2, 3, 4, 5].map((k) => (
          <mesh key={k}>
            <sphereGeometry args={[0.065, 10, 8]} />
            <meshStandardMaterial color="#8dffc8" emissive="#3dff9e" emissiveIntensity={3.5} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Ascensor({ cuadro, noche }) {
  const cabina = useRef();
  const contrapeso = useRef();
  const cable = useRef();
  const polea = useRef();
  const marco = useRef();
  useFrame(() => {
    const f = noche[cuadro.current];
    const y = alturaCabina(f.piso);
    cabina.current.position.y = y;
    contrapeso.current.position.y = TECHO - 1.6 - y * 0.7;
    const largo = TECHO + 0.4 - (y + 1.4);
    cable.current.scale.y = largo;
    cable.current.position.y = y + 1.4 + largo / 2;
    polea.current.rotation.z = f.piso * 7;
    marco.current.emissive.set(f.ascensor ? '#ff9a2e' : '#1e293b');
  });
  return (
    <group position={[0, 0, 1.35]}>
      <group ref={cabina}>
        <Caja p={[0, 0.06, 0]} d={[1.9, 0.12, 1]} color="#39445a" metal={0.6} />
        <Caja p={[0, 1.36, 0]} d={[1.9, 0.12, 1]} color="#39445a" metal={0.6} />
        <mesh position={[0, 0.71, -0.42]}><planeGeometry args={[1.8, 1.18]} /><meshBasicMaterial color="#e2b36a" /></mesh>
        <mesh position={[0, 1.28, -0.1]}><boxGeometry args={[1.3, 0.04, 0.3]} /><meshStandardMaterial color="#fff" emissive="#fff1cc" emissiveIntensity={3} /></mesh>
        <pointLight position={[0, 1, 0.2]} intensity={2.5} distance={3} color="#ffd79a" />
        {[[-0.38, 1], [0.3, 0.86]].map(([x, escala]) => (
          <group key={x} position={[x, 0.12, -0.15]} scale={escala}>
            <mesh position={[0, 0.36, 0]} castShadow><capsuleGeometry args={[0.17, 0.38, 6, 14]} /><meshStandardMaterial color="#27364f" roughness={0.8} /></mesh>
            <mesh position={[0, 0.89, 0]} castShadow><sphereGeometry args={[0.14, 16, 14]} /><meshStandardMaterial color="#8a5a3c" roughness={0.7} /></mesh>
          </group>
        ))}
        {[-0.92, 0.92].map((x) => <Caja key={x} p={[x, 0.71, 0.46]} d={[0.06, 1.34, 0.06]} color="#d8dee8" metal={0.9} rugoso={0.2} />)}
        <mesh position={[0, 1.44, 0.5]}>
          <boxGeometry args={[1.94, 0.05, 0.03]} />
          <meshStandardMaterial ref={marco} color="#0f172a" emissive="#1e293b" emissiveIntensity={3} />
        </mesh>
      </group>
      <mesh ref={cable}><cylinderGeometry args={[0.018, 0.018, 1, 6]} /><meshStandardMaterial color="#cbd5e1" metalness={1} roughness={0.3} /></mesh>
      <group ref={contrapeso} position={[0.75, 0, -0.8]}><Caja p={[0, 0, 0]} d={[0.3, 0.9, 0.2]} color="#64748b" metal={0.8} rugoso={0.4} /></group>
      <group ref={polea} position={[0, TECHO + 0.55, 0.42]}>
        <mesh><torusGeometry args={[0.3, 0.06, 10, 32]} /><meshStandardMaterial color="#d8dee8" metalness={1} roughness={0.25} /></mesh>
        {[0, Math.PI / 2].map((a) => <mesh key={a} rotation={[0, 0, a]}><boxGeometry args={[0.56, 0.06, 0.04]} /><meshStandardMaterial color="#d8dee8" metalness={1} roughness={0.25} /></mesh>)}
      </group>
    </group>
  );
}

function Agua({ cuadro, noche }) {
  const nivel = useRef();
  const superficie = useRef();
  const rotor = useRef();
  const gotas = useRef();
  const anillo = useRef();
  const curva = useMemo(() => new THREE.CatmullRomCurve3(CANO.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.05), []);

  useFrame(() => {
    const i = cuadro.current;
    const f = noche[i];
    const alto = 1.62 * f.tanque;
    nivel.current.scale.y = alto;
    nivel.current.position.y = TECHO + 0.45 + alto / 2;
    superficie.current.position.y = TECHO + 0.45 + alto + Math.sin(i / 5) * (f.bomba ? 0.025 : 0.006);
    // El rotor gira solo mientras la bomba está encendida.
    rotor.current.rotation.z = f.bomba ? -i * 0.55 : 0;
    anillo.current.emissive.set(f.bomba ? '#22d3ee' : '#0f172a');
    gotas.current.children.forEach((m, k) => {
      m.visible = f.bomba > 0;
      if (m.visible) m.position.copy(curva.getPointAt((i / FPS / 2.2 + k / 26) % 1));
    });
  });

  return (
    <group>
      {/* tanque */}
      <group position={[4, 0, 0.6]}>
        {[[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]].map(([x, z]) => <Caja key={`${x}${z}`} p={[x, TECHO + 0.3, z]} d={[0.12, 0.3, 0.12]} color="#64748b" metal={0.8} />)}
        <mesh ref={nivel}>
          <cylinderGeometry args={[0.98, 0.98, 1, 40]} />
          <meshStandardMaterial color="#1786d6" emissive="#0b5ea8" emissiveIntensity={0.6} transparent opacity={0.8} roughness={0.15} />
        </mesh>
        <mesh ref={superficie} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.98, 40]} /><meshStandardMaterial color="#7ee7ff" emissive="#38bdf8" emissiveIntensity={0.9} /></mesh>
        <mesh position={[0, TECHO + 1.3, 0]}>
          <cylinderGeometry args={[1.05, 1.05, 1.8, 40, 1, true]} />
          <meshStandardMaterial color="#cfe8ff" transparent opacity={0.16} roughness={0.02} metalness={0.7} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
        {[0.42, 1.3, 2.2].map((y) => (
          <mesh key={y} position={[0, TECHO + y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1.06, 0.04, 8, 48]} /><meshStandardMaterial color="#aab6c9" metalness={1} roughness={0.3} /></mesh>
        ))}
      </group>

      {/* caño */}
      <mesh>
        <tubeGeometry args={[curva, 160, 0.11, 12]} />
        <meshStandardMaterial color="#7fb4e8" transparent opacity={0.45} roughness={0.1} metalness={0.6} depthWrite={false} />
      </mesh>
      <group ref={gotas}>
        {Array.from({ length: 26 }, (_, k) => (
          <mesh key={k}><sphereGeometry args={[0.075, 8, 6]} /><meshStandardMaterial color="#a5f3fc" emissive="#22d3ee" emissiveIntensity={2.6} /></mesh>
        ))}
      </group>

      {/* bomba */}
      <group position={BOMBA}>
        <Caja p={[0, -0.4, -0.15]} d={[1.2, 0.16, 0.9]} color="#475569" metal={0.6} />
        <mesh position={[0, 0, -0.45]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.28, 0.28, 0.6, 24]} /><meshStandardMaterial color="#1d5fa8" metalness={0.7} roughness={0.35} /></mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.45, 0.45, 0.3, 32]} /><meshStandardMaterial color="#2474c9" metalness={0.7} roughness={0.3} /></mesh>
        <mesh position={[0, 0, 0.16]}><torusGeometry args={[0.38, 0.035, 8, 40]} /><meshStandardMaterial ref={anillo} color="#cbd5e1" emissive="#0f172a" emissiveIntensity={2.5} metalness={0.9} /></mesh>
        <group ref={rotor} position={[0, 0, 0.19]}>
          {[0, 1, 2, 3, 4].map((k) => (
            <group key={k} rotation={[0, 0, (k * Math.PI * 2) / 5]}>
              <mesh position={[0.17, 0.04, 0]} rotation={[0, 0, 0.45]}><boxGeometry args={[0.28, 0.09, 0.03]} /><meshStandardMaterial color="#e2e8f0" metalness={1} roughness={0.2} /></mesh>
            </group>
          ))}
          <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.08, 0.08, 0.08, 14]} /><meshStandardMaterial color="#f8fafc" metalness={1} roughness={0.2} /></mesh>
        </group>
      </group>
    </group>
  );
}

// Cámara, luna y amanecer. La cámara recorre un arco suave, como una toma filmada.
function Toma({ cuadro, noche }) {
  const get = useThree((s) => s.get);
  const sol = useRef();
  const luna = useRef();
  const tonos = useMemo(() => ({
    noche: new THREE.Color('#081530'), alba: new THREE.Color('#31518c'), fondo: new THREE.Color(),
    frio: new THREE.Color('#9dbdff'), calido: new THREE.Color('#ffc190'),
  }), []);

  useEffect(() => {
    const { scene, gl, invalidate } = get();
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = env.texture;
    scene.environmentIntensity = 0.28;
    scene.background = tonos.fondo;
    invalidate();
    return () => { scene.environment = null; env.dispose(); pmrem.dispose(); };
  }, [get, tonos]);

  useFrame(({ camera, size }) => {
    const avance = cuadro.current / noche.length;
    const vuelta = avance * Math.PI * 2;
    const azimut = 0.24 * Math.sin(vuelta);
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    const lejos = Math.max(8.9 / tan, 7.9 / (tan * (size.width / size.height))) * (1 - 0.05 * Math.sin(vuelta / 2)) + 1;
    camera.position.set(Math.sin(azimut) * lejos, 4.2 + lejos * 0.13, Math.cos(azimut) * lejos);
    camera.lookAt(0, 4.1, 0);
    const alba = suave((avance - 0.72) / 0.28) * suave((1 - avance) / 0.03);
    tonos.fondo.lerpColors(tonos.noche, tonos.alba, alba);
    sol.current.intensity = 1.5 + alba * 1.6;
    sol.current.color.lerpColors(tonos.frio, tonos.calido, alba);
    luna.current.position.set(-12 + avance * 9, 13.5 + Math.sin(avance * Math.PI) * 2, -14);
  });

  return (
    <>
      <hemisphereLight args={['#5f7fc4', '#1a1420', 0.75]} />
      <directionalLight
        ref={sol} position={[-9, 16, 14]} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004} shadow-normalBias={0.03}
        shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={16} shadow-camera-bottom={-10}
      />
      <mesh ref={luna}><sphereGeometry args={[0.6, 24, 20]} /><meshStandardMaterial color="#e8f0ff" emissive="#dbe7ff" emissiveIntensity={1.6} /></mesh>
    </>
  );
}

// Resplandor de las luces, como lo vería una cámara.
function Lente() {
  const { gl, scene, camera, size, viewport } = useThree();
  const compositor = useMemo(() => {
    const destino = new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType });
    const c = new EffectComposer(gl, destino);
    c.addPass(new RenderPass(scene, camera));
    c.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.45, 0.9));
    c.addPass(new OutputPass());
    return c;
  }, [gl, scene, camera]);
  useEffect(() => {
    compositor.setPixelRatio(viewport.dpr);
    compositor.setSize(size.width, size.height);
  }, [compositor, size, viewport.dpr]);
  useEffect(() => () => compositor.dispose(), [compositor]);
  useFrame(() => compositor.render(), 1);
  return null;
}

const Mundo = memo(function Mundo({ cuadro, noche }) {
  const p = { cuadro, noche };
  return (
    <>
      <Toma {...p} />
      <Entorno />
      <Edificio />
      <Ascensor {...p} />
      <Agua {...p} />
      {XS.map((x, n) => <group key={x}><Cargador n={n} {...p} /><Auto n={n} {...p} /></group>)}
      <Lente />
    </>
  );
});

function Rotulo({ en, clase = '', children }) {
  return (
    <Html position={en} center zIndexRange={[4, 0]} style={{ pointerEvents: 'none' }}>
      <div className={`rotulo3d ${clase}`}>{children}</div>
    </Html>
  );
}

const num = (n) => n.toLocaleString('es-AR', { maximumFractionDigits: 1 });

export default function Escena3D({ cuadro, noche, f, activa, corre }) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ fov: 28, near: 1, far: 140, position: [0, 8, 36] }}
      frameloop={!activa ? 'never' : corre ? 'always' : 'demand'}
      gl={{ antialias: false, powerPreference: 'high-performance' }}
    >
      <Mundo cuadro={cuadro} noche={noche} />
      <Rotulo en={[0, TECHO + 1.55, 1.8]} clase={f.ascensor ? 'ambar' : ''}>Ascensor</Rotulo>
      <Rotulo en={[4, TECHO + 2.75, 0.6]}>Tanque {Math.round(f.tanque * 100)} %</Rotulo>
      <Rotulo en={[6.2, -1.85, 0.8]} clase={f.bomba ? 'cian' : ''}>Bombas</Rotulo>
      {f.autos.map((a, n) => a.presente && (
        <Rotulo key={XS[n]} en={[XS[n], -3.95, 1.2]} clase={a.kw ? 'verde' : ''}>
          {a.kw ? `${num(a.kw)} kW` : a.nivel >= 100 ? 'listo' : 'espera'}
          <small>{Math.floor(a.nivel)} %</small>
        </Rotulo>
      ))}
    </Canvas>
  );
}

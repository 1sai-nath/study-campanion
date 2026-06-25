import React, { useEffect, useRef } from "react";
import * as THREE from "three";

export default function Interactive3DBackground() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // 1. Scene setup with depth fog
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x090d16, 0.015);

    // 2. Camera setup with deep perspective
    const camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    camera.position.z = 38;
    camera.position.y = 12;
    camera.lookAt(0, 0, 0);

    // 3. Renderer with antialiasing and custom pixel ratio limits
    const renderer = new THREE.WebGLRenderer({ alpha: false, antialias: true });
    renderer.setClearColor(0x090d16, 1); // Deep obsidian background
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    containerRef.current.appendChild(renderer.domElement);

    // 4. Create Interactive Particle Grid (Wave Field)
    const countX = 70;
    const countY = 70;
    const numParticles = countX * countY;
    const positions = new Float32Array(numParticles * 3);
    const colors = new Float32Array(numParticles * 3);

    const spacingX = 1.6;
    const spacingY = 1.6;
    const startX = -((countX - 1) * spacingX) / 2;
    const startZ = -((countY - 1) * spacingY) / 2;

    const indigoCol = new THREE.Color(0x6366f1); // Indigo
    const violetCol = new THREE.Color(0x8b5cf6); // Violet
    const cyanCol = new THREE.Color(0x06b6d4);   // Cyan

    let idx = 0;
    for (let x = 0; x < countX; x++) {
      for (let y = 0; y < countY; y++) {
        // Position
        positions[idx * 3] = startX + x * spacingX;
        positions[idx * 3 + 1] = 0; // Animating on render loop
        positions[idx * 3 + 2] = startZ + y * spacingY;

        // Linear interpolation of colors to form a beautiful gradient mesh
        const ratioX = x / countX;
        const ratioY = y / countY;
        const col = indigoCol.clone().lerp(violetCol, ratioX).lerp(cyanCol, ratioY);
        
        colors[idx * 3] = col.r;
        colors[idx * 3 + 1] = col.g;
        colors[idx * 3 + 2] = col.b;

        idx++;
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    // Dynamic generation of circular glowing particle texture (no assets needed)
    const size = 32;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      gradient.addColorStop(0, "rgba(255, 255, 255, 1)");
      gradient.addColorStop(0.2, "rgba(255, 255, 255, 0.7)");
      gradient.addColorStop(0.5, "rgba(255, 255, 255, 0.15)");
      gradient.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, size, size);
    }
    const texture = new THREE.CanvasTexture(canvas);

    const material = new THREE.PointsMaterial({
      size: 0.38,
      map: texture,
      vertexColors: true,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const particleSystem = new THREE.Points(geometry, material);
    scene.add(particleSystem);

    // 5. Floating Wireframe Geodesic Objects for Extra 3D Layer Depth
    const floatingObjects: THREE.Mesh[] = [];
    const floatSpeeds = [0.008, 0.012, 0.015];
    const floatOffsets = [0, Math.PI / 3, (Math.PI * 2) / 3];
    const objectColors = [0x6366f1, 0x8b5cf6, 0xec4899]; // Indigo, Violet, Pink

    for (let i = 0; i < 3; i++) {
      const g = new THREE.IcosahedronGeometry(2.5 - i * 0.4, 1);
      const m = new THREE.MeshBasicMaterial({
        color: objectColors[i],
        wireframe: true,
        transparent: true,
        opacity: 0.06 + (3 - i) * 0.02,
        blending: THREE.AdditiveBlending
      });
      const mesh = new THREE.Mesh(g, m);
      mesh.position.set((i - 1) * 16, 2, (i - 1) * -10);
      scene.add(mesh);
      floatingObjects.push(mesh);
    }

    // 6. Track Interactive Cursor Movement (with easing)
    let mouseX = 0;
    let mouseY = 0;
    let targetMouseX = 0;
    let targetMouseY = 0;

    const handleMouseMove = (event: MouseEvent) => {
      // Scale mouse position between -1 and 1
      targetMouseX = (event.clientX / window.innerWidth) * 2 - 1;
      targetMouseY = -(event.clientY / window.innerHeight) * 2 + 1;
    };

    window.addEventListener("mousemove", handleMouseMove);

    // 7. Render Animation Loop
    const clock = new THREE.Clock();
    let animationId: number;

    const animate = () => {
      animationId = requestAnimationFrame(animate);

      const elapsed = clock.getElapsedTime();

      // Fluid cursor coordinate easing
      mouseX += (targetMouseX - mouseX) * 0.04;
      mouseY += (targetMouseY - mouseY) * 0.04;

      // Parallax effect on camera tracking
      camera.position.x += (mouseX * 14 - camera.position.x) * 0.03;
      camera.position.y += ((mouseY * 8 + 12) - camera.position.y) * 0.03;
      camera.lookAt(0, -3, 0);

      // Animate the interactive wave mesh
      const positionAttr = geometry.getAttribute("position");
      const positionsArray = positionAttr.array as Float32Array;

      let idx = 0;
      for (let x = 0; x < countX; x++) {
        for (let y = 0; y < countY; y++) {
          const index3 = idx * 3;
          const px = positionsArray[index3];
          const pz = positionsArray[index3 + 2];

          // Compute distance of current particle to mouse-mapped 3D point
          const mouseX3D = mouseX * 36;
          const mouseZ3D = -mouseY * 36;
          const distance = Math.sqrt(Math.pow(px - mouseX3D, 2) + Math.pow(pz - mouseZ3D, 2));

          // Base undulating study-wave formula
          let py = Math.sin(px * 0.12 + elapsed * 0.6) * 1.8 +
                   Math.cos(pz * 0.10 + elapsed * 0.5) * 1.5;

          // Push or pull particles close to the mouse cursor dynamically
          if (distance < 16) {
            const influence = (16 - distance) / 16;
            // Introduce a rhythmic ripple distortion near pointer
            py += Math.sin(distance * 0.6 - elapsed * 3.2) * 2.8 * influence;
          }

          positionsArray[index3 + 1] = py;
          idx++;
        }
      }
      positionAttr.needsUpdate = true;

      // Subtle rotation of entire cluster
      particleSystem.rotation.y = elapsed * 0.01;

      // Drift and rotate background floating wireframes
      floatingObjects.forEach((mesh, i) => {
        mesh.rotation.x = elapsed * 0.04 + floatOffsets[i];
        mesh.rotation.y = elapsed * 0.06;

        // Sluggish follow-drift to screen focus
        const targetX = mouseX * 24 + (i - 1) * 14;
        const targetY = mouseY * 10 + Math.sin(elapsed + floatOffsets[i]) * 2.5;
        
        mesh.position.x += (targetX - mesh.position.x) * floatSpeeds[i];
        mesh.position.y += (targetY - mesh.position.y) * floatSpeeds[i];
        mesh.position.z = Math.sin(elapsed * 0.15 + i) * 12;
      });

      renderer.render(scene, camera);
    };

    animate();

    // 8. Handle fluid viewport resizing
    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener("resize", handleResize);

    // 9. Fully release and clean WebGL resources to avoid leaks
    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("resize", handleResize);
      
      if (containerRef.current && renderer.domElement) {
        containerRef.current.removeChild(renderer.domElement);
      }

      geometry.dispose();
      material.dispose();
      texture.dispose();
      floatingObjects.forEach((mesh) => {
        mesh.geometry.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material.dispose();
        }
      });
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
      id="threejs-interactive-canvas-container"
    />
  );
}

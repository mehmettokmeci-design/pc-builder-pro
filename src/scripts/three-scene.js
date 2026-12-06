(() => {
  const VERTICES = new Float32Array([
    // Front, back, left, right, top, bottom. Face normals keep the procedural model shaded without texture files.
    -.5,-.5,.5,  .5,-.5,.5,  .5,.5,.5,  -.5,-.5,.5,  .5,.5,.5,  -.5,.5,.5,
    .5,-.5,-.5, -.5,-.5,-.5, -.5,.5,-.5, .5,-.5,-.5, -.5,.5,-.5, .5,.5,-.5,
    -.5,-.5,-.5, -.5,-.5,.5, -.5,.5,.5, -.5,-.5,-.5, -.5,.5,.5, -.5,.5,-.5,
    .5,-.5,.5, .5,-.5,-.5, .5,.5,-.5, .5,-.5,.5, .5,.5,-.5, .5,.5,.5,
    -.5,.5,.5, .5,.5,.5, .5,.5,-.5, -.5,.5,.5, .5,.5,-.5, -.5,.5,-.5,
    -.5,-.5,-.5, .5,-.5,-.5, .5,-.5,.5, -.5,-.5,-.5, .5,-.5,.5, -.5,-.5,.5
  ]);
  const NORMALS = new Float32Array([
    ...Array(6).fill([0,0,1]).flat(), ...Array(6).fill([0,0,-1]).flat(),
    ...Array(6).fill([-1,0,0]).flat(), ...Array(6).fill([1,0,0]).flat(),
    ...Array(6).fill([0,1,0]).flat(), ...Array(6).fill([0,-1,0]).flat()
  ]);
  const mat4 = {
    multiply(a, b) {
      const out = new Float32Array(16);
      for (let c=0;c<4;c++) for (let r=0;r<4;r++) out[c*4+r] = a[r]*b[c*4] + a[4+r]*b[c*4+1] + a[8+r]*b[c*4+2] + a[12+r]*b[c*4+3];
      return out;
    },
    perspective(fov, aspect, near, far) {
      const f=1/Math.tan(fov/2), nf=1/(near-far), out=new Float32Array(16);
      out[0]=f/aspect; out[5]=f; out[10]=(far+near)*nf; out[11]=-1; out[14]=2*far*near*nf;
      return out;
    },
    translateScale(x,y,z,sx,sy,sz) {
      return new Float32Array([sx,0,0,0, 0,sy,0,0, 0,0,sz,0, x,y,z,1]);
    },
    rotateX(angle) { const c=Math.cos(angle),s=Math.sin(angle); return new Float32Array([1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1]); },
    rotateY(angle) { const c=Math.cos(angle),s=Math.sin(angle); return new Float32Array([c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1]); },
    translate(x,y,z) { return new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1]); }
  };
  function createScene(container) {
    if (!container) return null;
    const canvas=document.createElement("canvas"); canvas.className="three-canvas"; canvas.setAttribute("aria-label","Bilgisayar kasası ve seçili parçaların etkileşimli 3D montajı");
    container.replaceChildren(canvas);
    const gl=canvas.getContext("webgl",{alpha:true,antialias:true});
    if (!gl) { const note=document.createElement("p"); note.textContent="Bu tarayıcı WebGL 3D görünümünü desteklemiyor. 2D maketi kullanabilirsin."; container.replaceChildren(note); return null; }
    const compile=(type,source)=>{const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));return shader;};
    const program=gl.createProgram();
    gl.attachShader(program,compile(gl.VERTEX_SHADER,"attribute vec3 aPosition; attribute vec3 aNormal; uniform mat4 uMvp; uniform vec3 uColor; varying vec3 vColor; void main(){ vec3 light=normalize(vec3(-0.45,0.7,0.8)); float shade=0.58+0.42*max(dot(normalize(aNormal),light),0.0); vColor=uColor*shade; gl_Position=uMvp*vec4(aPosition,1.0); }"));
    gl.attachShader(program,compile(gl.FRAGMENT_SHADER,"precision mediump float; varying vec3 vColor; void main(){ gl_FragColor=vec4(vColor,1.0); }"));
    gl.linkProgram(program); if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const position=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,position);gl.bufferData(gl.ARRAY_BUFFER,VERTICES,gl.STATIC_DRAW);
    const pLoc=gl.getAttribLocation(program,"aPosition");gl.enableVertexAttribArray(pLoc);gl.vertexAttribPointer(pLoc,3,gl.FLOAT,false,0,0);
    const normal=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,normal);gl.bufferData(gl.ARRAY_BUFFER,NORMALS,gl.STATIC_DRAW);
    const nLoc=gl.getAttribLocation(program,"aNormal");gl.enableVertexAttribArray(nLoc);gl.vertexAttribPointer(nLoc,3,gl.FLOAT,false,0,0);
    const mLoc=gl.getUniformLocation(program,"uMvp"),cLoc=gl.getUniformLocation(program,"uColor");
    let yaw=-0.58,pitch=0.12,zoom=1,parts=[],disposed=false,dragging=false,lastX=0,lastY=0;
    const by=Object.create(null);
    function cube(vp,x,y,z,sx,sy,sz,color){gl.uniformMatrix4fv(mLoc,false,mat4.multiply(vp,mat4.translateScale(x,y,z,sx,sy,sz)));gl.uniform3fv(cLoc,color);gl.drawArrays(gl.TRIANGLES,0,36);}
    function draw() {
      if(disposed)return;
      const width=Math.max(container.clientWidth,320),height=Math.max(container.clientHeight,280),dpr=Math.min(window.devicePixelRatio||1,2);
      if(canvas.width!==Math.round(width*dpr)||canvas.height!==Math.round(height*dpr)){canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);gl.viewport(0,0,canvas.width,canvas.height);}
      gl.enable(gl.DEPTH_TEST);gl.clearColor(0.025,0.04,0.05,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.useProgram(program);
      const proj=mat4.perspective(Math.PI/4,canvas.width/canvas.height,.1,40);
      const view=mat4.multiply(mat4.multiply(mat4.translate(0,0,-6.2/zoom),mat4.rotateX(pitch)),mat4.rotateY(yaw));
      const vp=mat4.multiply(proj,view);
      const frameColor=[.18,.23,.25], board=by.motherboard?[.24,.37,.26]:[.25,.29,.3];
      // Chassis rails and open glass side make every mounted part visible.
      [-1,1].forEach(x=>[-.72,.72].forEach(z=>cube(vp,x*1.08,0,z, .11,3.75,.11,frameColor)));
      [-1,1].forEach(y=>[-.72,.72].forEach(z=>cube(vp,0,y*1.82,z,2.25,.11,.11,frameColor)));
      [-1,1].forEach(x=>[-1,1].forEach(y=>cube(vp,x*1.08,y*1.82,0,.11,.11,1.45,frameColor)));
      cube(vp,-.17,.18,-.48,1.48,2.65,.09,board);
      // Motherboard edge and slots.
      cube(vp,-.17,.18,-.41,1.36,2.52,.035,[.31,.38,.32]);
      const cpuColor=by.cpu?[.72,.75,.68]:[.31,.33,.34];
      cube(vp,-.12,.78,-.34,.48,.48,.14,cpuColor);
      cube(vp,-.12,.78,-.255,.36,.36,.035,by.cpu?[.76,.83,.66]:[.39,.4,.4]);
      if(by.cooler){
        if(by.cooler.kind==="liquid"){
          cube(vp,.62,1.05,-.22,.18,1.1,.3,[.22,.29,.31]);
          for(let i=0;i<5;i++)cube(vp,.62,1.05+(i-2)*.19,-.035,.24,.045,.025,[.44,.53,.48]);
          cube(vp,.28,.77,-.18,.45,.45,.2,[.28,.36,.36]);
          cube(vp,.43,.98,-.13,.26,.04,.25,[.61,.78,.44]);
        } else {
          cube(vp,-.12,.8,-.11,.58,.7,.48,[.31,.38,.37]);
          for(let i=0;i<4;i++)cube(vp,-.12,.8,-.38+i*.17,.48,.58,.025,[.52,.61,.52]);
        }
      }
      const ramColor=by.memory?[.62,.75,.42]:[.26,.29,.29];
      for(let i=0;i<4;i++)cube(vp,.42+i*.16,.6,-.32,.075,.92,.1,ramColor);
      for(let i=0;i<4;i++)cube(vp,.42+i*.16,1.08,-.315,.06,.06,.11,by.memory?[.8,.85,.66]:[.33,.34,.34]);
      const gpu=by.gpu;const gpuColor=gpu?[.27,.32,.38]:[.27,.29,.3];
      cube(vp,.05,-.18,-.13,gpu?1.65:1.15,.38,.54,gpuColor);
      cube(vp,.05,-.18,.16,gpu?1.5:.9,.045,.035,gpu?[.61,.78,.43]:[.36,.37,.36]);
      if(gpu){[-.43,.43].forEach(x=>{cube(vp,x,-.18,.44,.32,.32,.04,[.42,.52,.52]);cube(vp,x,-.18,.47,.055,.27,.025,[.18,.24,.25]);cube(vp,x,-.18,.47,.27,.055,.025,[.18,.24,.25]);});}
      // M.2 storage above the GPU, and the PSU below the board.
      cube(vp,-.5,-.8,-.34,by.storage?.storageInterface==="SATA"?.8:.62,.13,.12,by.storage?[.59,.67,.57]:[.27,.29,.29]);
      cube(vp,.42,-1.36,-.48,.9,.48,.55,by.powerSupply?[.35,.39,.4]:[.27,.29,.3]);
      cube(vp,.42,-1.36,-.18,.45,.3,.065,by.powerSupply?[.51,.57,.53]:[.33,.35,.35]);
      raf=requestAnimationFrame(draw);
    }
    const resizeObserver=typeof ResizeObserver==="function"?new ResizeObserver(()=>{}):null;
    resizeObserver?.observe(container);
    canvas.addEventListener("pointerdown",event=>{dragging=true;lastX=event.clientX;lastY=event.clientY;canvas.setPointerCapture(event.pointerId);});
    canvas.addEventListener("pointermove",event=>{if(!dragging)return;yaw+=(event.clientX-lastX)*.009;pitch=Math.max(-.65,Math.min(.65,pitch+(event.clientY-lastY)*.009));lastX=event.clientX;lastY=event.clientY;});
    canvas.addEventListener("pointerup",()=>{dragging=false;});canvas.addEventListener("pointercancel",()=>{dragging=false;});
    canvas.addEventListener("wheel",event=>{event.preventDefault();zoom=Math.max(.72,Math.min(1.5,zoom-event.deltaY*.001));},{passive:false});
    const reset=()=>{yaw=-.58;pitch=.12;zoom=1;};
    function updateScene(nextParts=[]) { parts=nextParts;Object.keys(by).forEach(key=>delete by[key]);parts.forEach(part=>{by[part.category]=part;}); }
    let raf=requestAnimationFrame(draw);
    return { updateScene, reset, disposeScene(){disposed=true;cancelAnimationFrame(raf);resizeObserver?.disconnect();gl.getExtension("WEBGL_lose_context")?.loseContext();canvas.remove();} };
  }
  window.PCThreeScene={createScene};
})();

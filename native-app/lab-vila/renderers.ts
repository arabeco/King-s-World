export type ImageSource = HTMLImageElement | HTMLCanvasElement;
export type Quad = {
  image: ImageSource; x: number; y: number; w: number; h: number;
  region?: readonly [number, number, number, number]; opacity?: number; mirrored?: boolean;
};
export type Renderer = { draw: (quads: Quad[]) => void; name: string; gpu?: string; release?: (image: ImageSource) => void };

export function canvasRenderer(canvas: HTMLCanvasElement): Renderer {
  const ctx = canvas.getContext("2d", { alpha: false })!;
  return { name: "Canvas 2D", draw(quads) {
    ctx.fillStyle = "#263e2d";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (const { image, x, y, w, h, region, opacity, mirrored } of quads) {
      ctx.globalAlpha = opacity ?? 1;
      if(mirrored&&region){
        ctx.save();ctx.translate(x+w,y);ctx.scale(-1,1);ctx.drawImage(image,...region,0,0,w,h);ctx.restore();
      }else if(region)ctx.drawImage(image,...region,x,y,w,h);
      else ctx.drawImage(image,x,y,w,h);
    }
    ctx.globalAlpha = 1;
  }};
}

export function webglRenderer(canvas: HTMLCanvasElement): Renderer {
  const context=canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" });
  if(!context) throw new Error("WebGL indisponível neste aparelho.");
  const gl=context;
  function shader(type: number, source: string) {
    const value=gl.createShader(type)!;
    gl.shaderSource(value,source); gl.compileShader(value);
    if(!gl.getShaderParameter(value,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(value)??"Shader inválido");
    return value;
  }
  const program=gl.createProgram()!;
  const vertex=shader(gl.VERTEX_SHADER,`
    attribute vec2 position; attribute vec2 uv; attribute float alpha;
    uniform vec2 view; varying vec2 tex; varying float opacity;
    void main(){tex=uv;opacity=alpha;gl_Position=vec4(position/view*vec2(2.0,-2.0)+vec2(-1.0,1.0),0.0,1.0);}
  `);
  const fragment=shader(gl.FRAGMENT_SHADER,`
    precision mediump float; uniform sampler2D atlas; varying vec2 tex; varying float opacity;
    void main(){gl_FragColor=texture2D(atlas,tex)*opacity;}
  `);
  gl.attachShader(program,vertex); gl.attachShader(program,fragment); gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program)??"WebGL indisponível");
  gl.deleteShader(vertex); gl.deleteShader(fragment);
  gl.useProgram(program);
  const buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  for(const [name,count,offset] of [["position",2,0],["uv",2,8],["alpha",1,16]] as const) {
    const attribute=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(attribute);
    gl.vertexAttribPointer(attribute,count,gl.FLOAT,false,20,offset);
  }
  const view=gl.getUniformLocation(program,"view");
  const textures=new WeakMap<ImageSource,WebGLTexture>();
  let staging=new Float32Array(0);
  const debug=gl.getExtension("WEBGL_debug_renderer_info");
  const gpu=debug ? String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER));
  gl.clearColor(.15,.24,.18,1);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  function bind(image: ImageSource) {
    const prior=textures.get(image);
    const texture=prior??gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D,texture);
    if(prior) return;
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
    textures.set(image,texture);
  }
  return {name:"WebGL",gpu,release(image) {
    const texture=textures.get(image);
    if(texture){gl.deleteTexture(texture);textures.delete(image);}
  },draw(quads) {
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(view,canvas.width,canvas.height);
    // Consecutive atlas sprites share a single texture and submission while preserving depth order.
    for(let first=0;first<quads.length;) {
      const image=quads[first].image;
      let last=first+1;
      while(last<quads.length && quads[last].image===image)last++;
      const floatCount=(last-first)*30;
      if(staging.length<floatCount)staging=new Float32Array(2**Math.ceil(Math.log2(floatCount)));
      let index=0;
      for(let i=first;i<last;i++) {
        const {x,y,w,h,region,opacity=1,mirrored}=quads[i];
        const [sx,sy,sw,sh]=region??[0,0,image.width,image.height];
        const v=sy/image.height,b=(sy+sh)/image.height;
        const u=(sx+(mirrored?sw:0))/image.width,r=(sx+(mirrored?0:sw))/image.width;
        const right=x+w,bottom=y+h;
        staging[index++]=x;staging[index++]=y;staging[index++]=u;staging[index++]=v;staging[index++]=opacity;
        staging[index++]=right;staging[index++]=y;staging[index++]=r;staging[index++]=v;staging[index++]=opacity;
        staging[index++]=x;staging[index++]=bottom;staging[index++]=u;staging[index++]=b;staging[index++]=opacity;
        staging[index++]=x;staging[index++]=bottom;staging[index++]=u;staging[index++]=b;staging[index++]=opacity;
        staging[index++]=right;staging[index++]=y;staging[index++]=r;staging[index++]=v;staging[index++]=opacity;
        staging[index++]=right;staging[index++]=bottom;staging[index++]=r;staging[index++]=b;staging[index++]=opacity;
      }
      bind(image);gl.bufferData(gl.ARRAY_BUFFER,staging.subarray(0,floatCount),gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.TRIANGLES,0,floatCount/5);
      first=last;
    }
  }};
}

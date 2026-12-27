// Run with Node, Playwright and Microsoft Edge installed (NODE_PATH is also supported).
const {chromium} = require('@playwright/test');
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const directory = path.resolve(__dirname, '../public/assets/ich-photos');

// This function runs once inside the build browser. Readers only need CSS and WebP.
function initializeRenderer() {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', {alpha:false, antialias:false, preserveDrawingBuffer:true});
  if (!gl) throw new Error('WebGL 2 is required to build the thumbnail sheets.');
  const program = gl.createProgram();
  function attach(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  attach(gl.VERTEX_SHADER, `#version 300 es
    out vec2 uv;
    void main(){
      vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
      uv=vec2(p.x,1.0-p.y);
      gl_Position=vec4(2.0*p-1.0,0.0,1.0);
    }`);
  attach(gl.FRAGMENT_SHADER, `#version 300 es
    precision highp float;
    uniform sampler2D photo;
    uniform vec2 crop;
    in vec2 uv;
    out vec4 color;
    void main(){color=texture(photo,(uv-0.5)*crop+0.5);}`);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  const crop = gl.getUniformLocation(program,'crop');
  window.makeSheet = async ({images,columns,rows,tile}) => {
    canvas.width=columns*tile;
    canvas.height=rows*tile;
    gl.useProgram(program);
    gl.clear(gl.COLOR_BUFFER_BIT);
    for (const [index,uri] of images.entries()) {
      const image=new Image();
      image.src=uri;
      await image.decode();
      const texture=gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.uniform2f(crop,Math.min(1,image.height/image.width),Math.min(1,image.width/image.height));
      gl.viewport((index%columns)*tile,(rows-1-Math.floor(index/columns))*tile,tile,tile);
      gl.drawArrays(gl.TRIANGLES,0,3);
      gl.deleteTexture(texture);
    }
    if(gl.isContextLost() || gl.getError()!==gl.NO_ERROR) throw new Error('Thumbnail rendering failed');
    return canvas.toDataURL('image/webp',0.75).split(',')[1];
  };
}

async function main(){
  const manifest=JSON.parse(await fs.readFile(path.join(directory,'photos.json'),'utf8'));
  const covers=Object.fromEntries(Object.entries(manifest).filter(([,photos])=>photos.length).map(([id,photos])=>[id,photos[0]]));
  await fs.writeFile(path.resolve(directory,'../../library/ich/world-covers.json'),JSON.stringify(covers)+'\n');
  const target=path.join(directory,'galleries');
  await fs.mkdir(target,{recursive:true});
  const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']});
  try {
    const page=await browser.newPage();
    await page.evaluate(initializeRenderer);
    for(const [id,photos] of Object.entries(manifest)){
      if(process.argv.length>2 && !process.argv.slice(2).includes(id))continue;
      const columns=Math.min(8,photos.length), rows=Math.ceil(photos.length/columns);
      const images=[];
      for(const {id:photo} of photos){
        const bytes=await fs.readFile(path.join(directory,'images',photo+'.webp'));
        images.push('data:image/webp;base64,'+bytes.toString('base64'));
      }
      const encoded=await page.evaluate(opts=>window.makeSheet(opts),{images,columns,rows,tile:96});
      const sheet=Buffer.from(encoded,'base64');
      if(sheet.toString('ascii',8,12)!=='WEBP')throw new Error('Invalid sheet '+id);
      const name=id+'-'+crypto.createHash('sha256').update(sheet).digest('hex').slice(0,12)+'.webp';
      await fs.writeFile(path.join(target,name),sheet);
      const file=path.join(target,id+'.json');
      await fs.writeFile(file+'.tmp',JSON.stringify({columns,rows,sheet:name,photos}));
      await fs.rename(file+'.tmp',file);
    }
  } finally { await browser.close(); }
}
main().catch(error=>{console.error(error);process.exitCode=1;});

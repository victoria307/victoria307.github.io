import * as T from 'three'

// Orthographic depth pairs cancel a smooth slope while retaining creases.
// Distances are in scene units, so the court detail keeps its small shadows.
export function stonePass(renderer: T.WebGLRenderer) {
  // Allocate once at a supported sample count. No history, blur or lower
  // resolution override during movement.
  const buffer = new T.WebGLRenderTarget(2, 2, {
    depthTexture: new T.DepthTexture(2, 2),
    samples: Math.min(4, renderer.capabilities.maxSamples),
  })
  const post = new T.Scene()
  const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const mat = new T.ShaderMaterial({
    uniforms: {
      rgb: { value: buffer.texture },
      depth: { value: buffer.depthTexture },
      extent: { value: new T.Vector2() },
    },
    vertexShader: `
      varying vec2 v;
      void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
    varying vec2 v;
    uniform sampler2D rgb,depth;
    uniform vec2 extent;
    float slope(vec2 uv,float center,float r){
      float dz=(center-texture2D(depth,uv).r)*49.9;
      return (dz/sqrt(r*r+dz*dz))*(1.-smoothstep(.16,.77,abs(dz)));
    }
    void main(){
      vec4 col=texture2D(rgb,v);
      if(col.a<.001){gl_FragColor=vec4(0.);return;}
      float center=texture2D(depth,v).r;
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
      float a=grain*3.14159;
      vec2 delta=vec2(cos(a),sin(a));
      float ao=0.;
      for(int i=0;i<14;i++){
        float r=.019+.252*pow((float(i)+grain)/14.,2.);
        vec2 stepUV=delta*r/extent;
        ao+=max(0.,slope(v+stepUV,center,r)+slope(v-stepUV,center,r)-.025);
        delta=mat2(.362,-.932,.932,.362)*delta;
      }
      vec3 color=col.rgb/col.a*exp(-ao*.085);
      // Preserve the black point on polished stone.
      color+=(.01+(grain-.5)*.014)*smoothstep(.008,.15,color.g);
      gl_FragColor=vec4(color,col.a);
      #include <colorspace_fragment>
      gl_FragColor.rgb*=col.a;
    }`,
  })
  const plane = new T.PlaneGeometry(2, 2)
  post.add(new T.Mesh(plane, mat))
  return {
    draw(scene: T.Scene, camera: T.OrthographicCamera, span: number) {
      const { width: w, height: h } = renderer.domElement
      buffer.setSize(w, h)
      mat.uniforms.extent.value.set((span * w) / h, span)
      renderer.setRenderTarget(buffer)
      renderer.render(scene, camera)
      renderer.setRenderTarget(null)
      renderer.render(post, flat)
    },
    dispose() {
      buffer.dispose()
      mat.dispose()
      plane.dispose()
    },
  }
}

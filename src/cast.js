// A 2D canvas at the engine's internal resolution, drawn in "h units"
// (1 = screen height, y down), uploaded each frame and laid over the picture.
export function createCast(E) {
  const gl = E.gl;
  const cv = document.createElement('canvas');
  const ctx = cv.getContext('2d');
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const prog = E.glx.program(`uniform sampler2D uTex; void main(){ o = texture(uTex, uv); }`);

  function begin() {
    if (cv.width !== E.w || cv.height !== E.h) { cv.width = E.w; cv.height = E.h; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, E.w, E.h);
    ctx.setTransform(E.h, 0, 0, E.h, 0, 0);
    return ctx;
  }

  function end(dst) {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    E.glx.draw(prog, { uTex: tex }, dst);
    gl.disable(gl.BLEND);
  }

  return { begin, end };
}

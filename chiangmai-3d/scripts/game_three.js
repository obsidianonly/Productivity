// ส่วนของ three.js r187 (MIT) ที่เกมใช้ ใช้ทำไฟล์ game/lib/three.min.js:
//   npm install three@0.187.0 esbuild
//   npx esbuild scripts/game_three.js --bundle --format=esm --minify --target=es2022 --legal-comments=inline --outfile=game/lib/three.min.js
export {
  AdditiveBlending, AlwaysDepth, AlwaysStencilFunc, BackSide, Box3, BufferAttribute, BufferGeometry, Camera,
  CanvasTexture, ClampToEdgeWrapping, Color, ColorManagement, CustomBlending, DataArrayTexture, DataTexture,
  DepthFormat, DepthTexture, DoubleSide, DstColorFactor, DynamicDrawUsage, EqualDepth, EqualStencilFunc, Euler,
  FloatType, FrontSide, Frustum, GLSL3, Group, HalfFloatType, IncrementStencilOp, InstancedBufferAttribute,
  InstancedBufferGeometry, KeepStencilOp, LessCompare, LessDepth, LessEqualCompare, LessEqualDepth,
  LineSegments, LinearFilter, LinearMipmapLinearFilter, LinearMipmapNearestFilter, LinearSRGBColorSpace,
  MathUtils, Matrix3, Matrix4, Mesh, MirroredRepeatWrapping, NearestFilter, NoBlending, NoColorSpace,
  NoToneMapping, NormalBlending, NotEqualStencilFunc, Object3D, OneFactor, OneMinusSrcAlphaFactor,
  OrthographicCamera, PerspectiveCamera, Plane, Points, Quaternion, REVISION, RGBAFormat, RGFormat,
  RawShaderMaterial, RedFormat, RepeatWrapping, ReplaceStencilOp, SRGBColorSpace, Scene, ShaderMaterial,
  ShapeUtils, Sphere, SrcAlphaFactor, SrcColorFactor, StaticDrawUsage, Texture, UnsignedByteType,
  UnsignedIntType, UnsignedShortType, Vector2, Vector3, Vector4, WebGLRenderTarget, WebGLRenderer, ZeroFactor
} from 'three';

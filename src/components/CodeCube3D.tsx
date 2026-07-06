/**
 * 3D 代码立方体 Loading 组件
 *
 * 视觉构成：
 *  - 中心立方体：6 面显示代码符号（</>  {}  ()  []  //  ==），持续 rotateX+rotateY
 *  - 内圈轨道：3 个 cyan 粒子，水平面旋转，4s 一周
 *  - 外圈轨道：5 个粒子，倾斜 30° 旋转，6s 反向
 *  - 地面阴影：椭圆模糊，随立方体节奏脉动
 *
 * 纯 CSS 3D（transform + perspective），零新依赖。
 * keyframes 定义在 src/index.css。
 */
export function CodeCube3D() {
  // 立方体 6 面的代码符号 + 3D 变换位置（half = 40px）
  const FACES: { symbol: string; transform: string; delay: string }[] = [
    { symbol: "</>", transform: "translateZ(40px)",                       delay: "0s"    }, // front
    { symbol: "{}",  transform: "rotateY(180deg) translateZ(40px)",       delay: "0.3s"  }, // back
    { symbol: "()",  transform: "rotateY(90deg) translateZ(40px)",        delay: "0.6s"  }, // right
    { symbol: "[]",  transform: "rotateY(-90deg) translateZ(40px)",       delay: "0.9s"  }, // left
    { symbol: "//",  transform: "rotateX(90deg) translateZ(40px)",        delay: "1.2s"  }, // top
    { symbol: "==",  transform: "rotateX(-90deg) translateZ(40px)",       delay: "1.5s"  }, // bottom
  ];

  // 内圈粒子角度（3 个，均匀分布）
  const INNER_PARTICLES = [0, 120, 240];
  // 外圈粒子角度（5 个，均匀分布）
  const OUTER_PARTICLES = [0, 72, 144, 216, 288];

  return (
    <div
      className="relative"
      style={{
        perspective: "1000px",
        width: "180px",
        height: "180px",
      }}
    >
      {/* 立方体 + 轨道容器（共享 3D 空间） */}
      <div
        className="absolute inset-0 flex items-center justify-center"
        style={{ transformStyle: "preserve-3d" }}
      >
        {/* 中心立方体 */}
        <div
          className="cube-rotate-3d relative"
          style={{
            width: "80px",
            height: "80px",
            transformStyle: "preserve-3d",
          }}
        >
          {FACES.map((face, i) => (
            <div
              key={i}
              className="face-glow-3d absolute inset-0 flex items-center justify-center rounded-md border border-cyan-400/50 bg-gradient-to-br from-cyan-500/20 to-cyan-900/30 backdrop-blur-sm"
              style={{
                transform: face.transform,
                animationDelay: face.delay,
              }}
            >
              <span className="font-mono text-lg font-bold text-cyan-200 select-none">
                {face.symbol}
              </span>
            </div>
          ))}
        </div>

        {/* 内圈轨道：3 粒子，水平面旋转，半径 60px */}
        <div
          className="orbit-y-4 absolute"
          style={{ transformStyle: "preserve-3d", width: "0", height: "0" }}
        >
          {INNER_PARTICLES.map((deg, i) => (
            <div
              key={i}
              className="absolute rounded-full bg-cyan-300"
              style={{
                width: "6px",
                height: "6px",
                transform: `rotateY(${deg}deg) translateZ(60px)`,
                boxShadow: "0 0 10px rgba(6, 182, 212, 0.9), 0 0 4px rgba(6, 182, 212, 1)",
              }}
            />
          ))}
        </div>

        {/* 外圈轨道：5 粒子，倾斜 30° 反向旋转，半径 85px */}
        <div
          className="orbit-y-6-reverse absolute"
          style={{ transformStyle: "preserve-3d", width: "0", height: "0" }}
        >
          {OUTER_PARTICLES.map((deg, i) => (
            <div
              key={i}
              className="absolute rounded-full bg-purple-300/80"
              style={{
                width: "4px",
                height: "4px",
                transform: `rotateY(${deg}deg) translateZ(85px)`,
                boxShadow: "0 0 8px rgba(168, 85, 247, 0.7), 0 0 3px rgba(168, 85, 247, 0.9)",
              }}
            />
          ))}
        </div>
      </div>

      {/* 地面阴影：椭圆模糊，跟随立方体脉动 */}
      <div
        className="shadow-pulse-3d absolute left-1/2 bg-cyan-500/30 rounded-full blur-md pointer-events-none"
        style={{
          bottom: "8px",
          width: "70px",
          height: "10px",
        }}
      />
    </div>
  );
}

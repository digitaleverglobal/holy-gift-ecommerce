import React from "react";

const LoadingComponent = ({ size = 70, color = "#ffa600", className = "" }) => {
  const loaderStyle = {
    width: `${size}px`,
    height: `${size}px`,
    background: color,
    borderRadius: "50px",
    WebkitMask: `radial-gradient(circle 31px at 50% calc(100% + 13px), #000 95%, transparent) top 4px left 50%,
      radial-gradient(circle 31px, #000 95%, transparent) center,
      radial-gradient(circle 31px at 50% -13px, #000 95%, transparent) bottom 4px left 50%,
      linear-gradient(#000 0 0)`,
    WebkitMaskComposite: "xor",
    maskComposite: "exclude",
    WebkitMaskRepeat: "no-repeat",
    animation: "loaderAnimation 1.5s infinite",
  };

  return (
    <>
      <style>
        {`
          @keyframes loaderAnimation {
            0% {
              -webkit-mask-size: 0 18px, 0 18px, 0 18px, auto;
              mask-size: 0 18px, 0 18px, 0 18px, auto;
            }
            16.67% {
              -webkit-mask-size: 100% 18px, 0 18px, 0 18px, auto;
              mask-size: 100% 18px, 0 18px, 0 18px, auto;
            }
            33.33% {
              -webkit-mask-size: 100% 18px, 100% 18px, 0 18px, auto;
              mask-size: 100% 18px, 100% 18px, 0 18px, auto;
            }
            50% {
              -webkit-mask-size: 100% 18px, 100% 18px, 100% 18px, auto;
              mask-size: 100% 18px, 100% 18px, 100% 18px, auto;
            }
            66.67% {
              -webkit-mask-size: 0 18px, 100% 18px, 100% 18px, auto;
              mask-size: 0 18px, 100% 18px, 100% 18px, auto;
            }
            83.33% {
              -webkit-mask-size: 0 18px, 0 18px, 100% 18px, auto;
              mask-size: 0 18px, 0 18px, 100% 18px, auto;
            }
            100% {
              -webkit-mask-size: 0 18px, 0 18px, 0 18px, auto;
              mask-size: 0 18px, 0 18px, 0 18px, auto;
            }
          }
        `}
      </style>
      <div
        className={`custom-loader ${className}`}
        style={loaderStyle}
        role="status"
        aria-label="Loading"
      />
    </>
  );
};

export default LoadingComponent;

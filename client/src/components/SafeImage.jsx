import React, { useState } from "react";

const SafeImage = ({
  src,
  alt,
  fallback = "/images/wedding-mandap.webp",
  className = "w-full h-full object-cover",
  eager = false,
  badge = "",
}) => {
  const [imgSrc, setImgSrc] = useState(src || fallback);

  return (
    <div className="relative w-full h-full overflow-hidden bg-stone-200">
      <img
        src={imgSrc}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        onError={() => {
          if (imgSrc !== fallback) setImgSrc(fallback);
        }}
        className={className}
      />
      {badge && (
        <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/65 text-white text-[10px] font-medium backdrop-blur-xs">
          {badge}
        </span>
      )}
    </div>
  );
};

export default SafeImage;

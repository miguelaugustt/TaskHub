import React from "react";

interface BrandMarkProps {
  style?: React.CSSProperties;
}

const BrandMark: React.FC<BrandMarkProps> = ({ style }) => (
  <span className="cv-brand-mark" style={style} aria-hidden="true">
    <img src="/taskhub-mark.svg" alt="" width="100%" height="100%" />
  </span>
);

export default BrandMark;

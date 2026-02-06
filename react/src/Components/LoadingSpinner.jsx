// src/Components/LoadingSpinner.jsx
import React from "react";

const LoadingSpinner = ({ size = "48px", color = "#FFFFFF", className = "" }) => {
  return (
    <div className={`flex items-center justify-center ${className}`}>
      <span
        className="loader"
        style={{
          width: size,
          height: size,
          border: `5px solid ${color}`,
          borderColor: `${color} transparent transparent transparent`,
        }}
      />
    </div>
  );
};

export default LoadingSpinner;
import React from "react";

/**
 * Reusable call button component
 */
const CallButton = ({ onClick, label, icon, style = {}, disabled = false }) => {
  const defaultStyle = {
    padding: "12px 24px",
    marginRight: "10px",
    backgroundColor: style.backgroundColor || "#4CAF50",
    color: "white",
    border: "none",
    borderRadius: "4px",
    cursor: disabled ? "not-allowed" : "pointer",
    fontSize: "16px",
    opacity: disabled ? 0.6 : 1,
    ...style
  };

  return (
    <button onClick={onClick} style={defaultStyle} disabled={disabled}>
      {icon && <span>{icon} </span>}
      {label}
    </button>
  );
};

export default CallButton;


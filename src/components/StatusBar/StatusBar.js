import React from "react";

/**
 * Status bar component to display current call status
 */
const StatusBar = ({ status }) => {
  return (
    <p style={{ color: "#666", fontSize: "14px" }}>{status}</p>
  );
};

export default StatusBar;

